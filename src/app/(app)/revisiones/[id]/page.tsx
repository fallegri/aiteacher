"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Spinner } from "@/components/spinner";
import { Badge } from "@/components/badge";

type Puntaje = {
  criterio_id: string;
  nivel: 1 | 2 | 3 | 4;
  puntaje_calculado: number;
  peso: number;
  evidencias: string[];
};

type Retroalimentacion = {
  criterio_id: string;
  nivel: 1 | 2 | 3 | 4;
  evidencia_encontrada: string;
  evidencia_faltante: string;
  pregunta_guia: string;
  referencia: string;
  accion_sugerida: string;
  patron_iteracion: string | null;
};

type ResultadoRevisor = {
  puntajes: Puntaje[];
  retroalimentacion: Retroalimentacion[];
  observaciones_generales: string;
  proveedor_ia?: string;
  modelo_ia?: string;
};

type Revision = {
  id: string;
  estado: string;
  puntaje_total: number | null;
  aprobada: boolean | null;
  resultado_json: ResultadoRevisor | null;
  rubrica_version: number | null;
  prompt_version: string | null;
  modelo_ia: string | null;
  proveedor_ia: string | null;
  creada_en: string;
  completada_en: string | null;
  error_codigo: string | null;
  error_detalle: string | null;
};

type Hallazgo = {
  id: string;
  origen: string;
  severidad: string;
  detalle: string;
  archivo: string | null;
  linea: number | null;
};

const NIVEL_LABEL: Record<number, string> = {
  1: "Insuficiente",
  2: "En desarrollo",
  3: "Satisfactorio",
  4: "Destacado",
};

const NIVEL_COLOR: Record<number, "red" | "amber" | "blue" | "green"> = {
  1: "red",
  2: "amber",
  3: "blue",
  4: "green",
};

const SEVERIDAD_COLOR: Record<string, "red" | "amber" | "slate"> = {
  critico: "red",
  alto: "red",
  medio: "amber",
  bajo: "slate",
};

function NivelBar({ nivel }: { nivel: 1 | 2 | 3 | 4 }) {
  const pct = ((nivel - 1) / 3) * 100;
  const color =
    nivel === 4
      ? "bg-green-500"
      : nivel === 3
        ? "bg-blue-500"
        : nivel === 2
          ? "bg-amber-400"
          : "bg-red-400";
  return (
    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
      <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function RevisionPage() {
  const { id } = useParams<{ id: string }>();
  const [revision, setRevision] = useState<Revision | null>(null);
  const [hallazgos, setHallazgos] = useState<Hallazgo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());

  function toggleCriterio(criterioId: string) {
    setAbiertos((prev) => {
      const next = new Set(prev);
      if (next.has(criterioId)) next.delete(criterioId);
      else next.add(criterioId);
      return next;
    });
  }

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/revisiones/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setRevision(data.revision);
        setHallazgos(data.hallazgos ?? []);
        // Auto-open criteria with nivel 1 or 2
        if (data.revision?.resultado_json?.retroalimentacion) {
          const bajos = new Set<string>(
            data.revision.resultado_json.retroalimentacion
              .filter((r: Retroalimentacion) => r.nivel <= 2)
              .map((r: Retroalimentacion) => r.criterio_id)
          );
          setAbiertos(bajos);
        }
      })
      .catch(() => setError("No se pudo cargar el informe."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner label="Cargando informe de revisión…" />;
  if (!revision) return <p className="text-slate-500">Revisión no encontrada.</p>;

  const resultado = revision.resultado_json;
  const retro = resultado?.retroalimentacion ?? [];
  const puntajes = resultado?.puntajes ?? [];

  const retroByCriterio = new Map(retro.map((r) => [r.criterio_id, r]));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/grupos" className="mb-1 inline-block text-sm text-slate-500 hover:text-slate-900">
            ← Grupos
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Informe de revisión</h1>
          <p className="font-mono text-xs text-slate-500">{id}</p>
        </div>

        {/* Resultado principal */}
        {revision.puntaje_total !== null && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-center min-w-[140px]">
            <p className="text-4xl font-bold text-slate-900">
              {revision.puntaje_total.toFixed(1)}
            </p>
            <p className="text-xs text-slate-500">sobre 100</p>
            <div className="mt-2">
              {revision.aprobada ? (
                <Badge color="green">Aprobada ✓</Badge>
              ) : (
                <Badge color="amber">Iteración requerida</Badge>
              )}
            </div>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {/* Estado en curso */}
      {["en_cola", "obteniendo", "procesando", "revisando"].includes(revision.estado) && (
        <div className="flex items-center gap-2 rounded-lg bg-blue-50 p-4 text-sm text-blue-700">
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Revisión en progreso: <strong>{revision.estado}</strong>. Esta página se actualiza automáticamente.
        </div>
      )}

      {/* Error de revisión */}
      {revision.estado === "fallido" && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <p className="font-medium">La revisión falló</p>
          <p className="mt-1">{revision.error_codigo}: {revision.error_detalle}</p>
          {revision.error_codigo === "API_KEY_NO_CONFIGURADA" && (
            <Link href="/configuracion-ia" className="mt-2 inline-block font-medium underline">
              Configurar proveedor de IA →
            </Link>
          )}
        </div>
      )}

      {/* Observaciones generales */}
      {resultado?.observaciones_generales && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-2 font-semibold text-slate-900">Observaciones generales</h2>
          {/* Render as plain escaped text — SPEC §13.2 */}
          <p className="whitespace-pre-wrap text-sm text-slate-700">
            {resultado.observaciones_generales}
          </p>
        </section>
      )}

      {/* Puntajes por criterio */}
      {puntajes.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">Criterios</h2>
          <ul className="space-y-3">
            {puntajes.map((p) => {
              const fb = retroByCriterio.get(p.criterio_id);
              const isOpen = abiertos.has(p.criterio_id);
              return (
                <li key={p.criterio_id} className="rounded-lg border border-slate-200">
                  <button
                    onClick={() => toggleCriterio(p.criterio_id)}
                    className="flex w-full items-center justify-between p-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-slate-900">
                          {p.criterio_id}
                        </span>
                        <Badge color={NIVEL_COLOR[p.nivel]}>
                          {NIVEL_LABEL[p.nivel]}
                        </Badge>
                      </div>
                      <div className="mt-1 flex items-center gap-3">
                        <NivelBar nivel={p.nivel} />
                        <span className="text-xs text-slate-500 whitespace-nowrap">
                          {p.puntaje_calculado.toFixed(1)} / {p.peso}
                        </span>
                      </div>
                    </div>
                    {fb && (
                      <svg
                        className={`ml-4 h-4 w-4 flex-shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        fill="none" viewBox="0 0 24 24" stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    )}
                  </button>

                  {/* Retroalimentación socrática */}
                  {fb && isOpen && (
                    <div className="border-t border-slate-100 p-4 space-y-4 bg-slate-50 rounded-b-lg">
                      {fb.patron_iteracion && (
                        <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
                          <strong>Patrón detectado:</strong> {fb.patron_iteracion}
                        </div>
                      )}

                      {fb.evidencia_encontrada && (
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                            Qué se encontró
                          </p>
                          <p className="mt-1 text-sm text-slate-700">{fb.evidencia_encontrada}</p>
                        </div>
                      )}

                      {fb.evidencia_faltante && (
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                            Qué falta
                          </p>
                          <p className="mt-1 text-sm text-slate-700">{fb.evidencia_faltante}</p>
                        </div>
                      )}

                      {fb.pregunta_guia && (
                        <div className="rounded-lg border-l-4 border-slate-900 bg-white p-4">
                          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">
                            Pregunta guía
                          </p>
                          <p className="text-sm font-medium text-slate-900">{fb.pregunta_guia}</p>
                        </div>
                      )}

                      {fb.accion_sugerida && (
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                            Acción sugerida
                          </p>
                          <p className="mt-1 text-sm text-slate-700">{fb.accion_sugerida}</p>
                        </div>
                      )}

                      {fb.referencia && (
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                            Referencia bibliográfica
                          </p>
                          <p className="mt-1 text-sm italic text-slate-600">{fb.referencia}</p>
                        </div>
                      )}

                      {p.evidencias.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                            Evidencia en el código
                          </p>
                          <ul className="mt-1 space-y-0.5">
                            {p.evidencias.map((ev, i) => (
                              <li key={i} className="font-mono text-xs text-slate-600 bg-white rounded px-2 py-1 border border-slate-200">
                                {ev}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Hallazgos de verificadores */}
      {hallazgos.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">
            Hallazgos automáticos ({hallazgos.length})
          </h2>
          <ul className="space-y-2">
            {hallazgos.map((h) => (
              <li key={h.id} className="flex gap-3 rounded-lg border border-slate-200 p-3">
                <Badge color={SEVERIDAD_COLOR[h.severidad] ?? "slate"}>
                  {h.severidad}
                </Badge>
                <div className="min-w-0">
                  <p className="text-sm text-slate-700">{h.detalle}</p>
                  {h.archivo && (
                    <p className="mt-0.5 font-mono text-xs text-slate-400">
                      {h.archivo}{h.linea ? `:${h.linea}` : ""}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Metadatos */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Metadatos</h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
          {[
            ["Estado", revision.estado],
            ["Proveedor", revision.proveedor_ia ?? "—"],
            ["Modelo", revision.modelo_ia ?? "—"],
            ["Versión de rúbrica", revision.rubrica_version?.toString() ?? "—"],
            ["Versión de prompt", revision.prompt_version ?? "—"],
            ["Creada", revision.creada_en ? new Date(revision.creada_en).toLocaleString("es-BO") : "—"],
            ["Completada", revision.completada_en ? new Date(revision.completada_en).toLocaleString("es-BO") : "—"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-slate-500">{k}</dt>
              <dd className="font-medium text-slate-900 truncate">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
