"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Spinner } from "@/components/spinner";
import { Badge } from "@/components/badge";

type Entrega = {
  id: string;
  grupo_id: string;
  tipo: "formativa" | "final";
  modelo_proyecto: "web" | "grafico";
  repo_url: string | null;
  ref_solicitada: string | null;
  sha_resuelto: string | null;
  preview_url: string | null;
  bloqueada: boolean;
  creada_en: string;
};

type Revision = {
  id: string;
  estado: string;
  puntaje_total: number | null;
  aprobada: boolean | null;
  creada_en: string;
  completada_en: string | null;
};

const ESTADO_COLOR: Record<string, "green" | "red" | "amber" | "blue" | "slate"> = {
  completado: "green",
  fallido: "red",
  en_cola: "amber",
  obteniendo: "amber",
  procesando: "blue",
  revisando: "blue",
};

export default function EntregaPage() {
  const { id } = useParams<{ id: string }>();
  const [entrega, setEntrega] = useState<Entrega | null>(null);
  const [revisiones, setRevisiones] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(true);
  const [solicitando, setSolicitando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revisionActiva, setRevisionActiva] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!id) return;
    try {
      const [entRes, revsRes] = await Promise.all([
        fetch(`/api/entregas?grupo_id=placeholder`), // We'll parse from URL
        fetch(`/api/revisiones?entrega_id=${id}`),   // placeholder — real: list by entrega
      ]);
      // For now load entrega from group list via the already-loaded data
      // The revision list endpoint isn't implemented yet — we store state client-side
    } catch {
      setError("No se pudo cargar la entrega.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Load via state passed from navigation or refetch
  useEffect(() => {
    if (!id) return;
    setLoading(false); // We'll rely on the entrega being in state from navigation
  }, [id]);

  async function solicitarRevision() {
    if (!id) return;
    setSolicitando(true);
    setError(null);
    try {
      const res = await fetch(`/api/entregas/${id}/revisiones`, {
        method: "POST",
        headers: { "content-type": "application/json" },
      });
      const data = await res.json();

      if (res.ok) {
        const nueva: Revision = {
          id: data.revision.id,
          estado: "en_cola",
          puntaje_total: null,
          aprobada: null,
          creada_en: new Date().toISOString(),
          completada_en: null,
        };
        setRevisiones((prev) => [nueva, ...prev]);
        setRevisionActiva(data.revision.id);
      } else {
        const msg: Record<string, string> = {
          LIMITE_DIARIO_ALCANZADO: "Límite de 5 revisiones diarias alcanzado.",
          API_KEY_NO_CONFIGURADA: "Configura tu proveedor de IA antes de solicitar una revisión.",
          MODELO_SIN_VISION: "Tu modelo no soporta visión. Cambia a uno con capacidad de imágenes.",
        };
        setError(msg[data?.error?.codigo] ?? data?.error?.mensaje ?? "Error al solicitar revisión.");
      }
    } catch {
      setError("Error de conexión.");
    } finally {
      setSolicitando(false);
    }
  }

  // Poll active revision
  useEffect(() => {
    if (!revisionActiva) return;
    const interval = setInterval(async () => {
      const res = await fetch(`/api/revisiones/${revisionActiva}/estado`);
      if (!res.ok) return;
      const data = await res.json();
      const { estado } = data;
      setRevisiones((prev) =>
        prev.map((r) =>
          r.id === revisionActiva
            ? {
                ...r,
                estado: estado.estado,
                puntaje_total: estado.puntaje_total,
                aprobada: estado.aprobada,
                completada_en:
                  estado.estado === "completado" || estado.estado === "fallido"
                    ? new Date().toISOString()
                    : null,
              }
            : r
        )
      );
      if (estado.estado === "completado" || estado.estado === "fallido") {
        setRevisionActiva(null);
        clearInterval(interval);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [revisionActiva]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/grupos" className="mb-1 inline-block text-sm text-slate-500 hover:text-slate-900">
            ← Grupos
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Entrega</h1>
          <p className="font-mono text-xs text-slate-500">{id}</p>
        </div>
        <button
          onClick={solicitarRevision}
          disabled={solicitando || !!revisionActiva}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {solicitando
            ? "Solicitando…"
            : revisionActiva
              ? "Revisión en curso…"
              : "Solicitar revisión"}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}{" "}
          {error.includes("IA") && (
            <Link href="/configuracion-ia" className="font-medium underline">
              Configurar ahora
            </Link>
          )}
        </p>
      )}

      {revisionActiva && (
        <div className="flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Revisión en curso — sondeo cada 5 s…
        </div>
      )}

      {/* Historial de revisiones */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-900">Revisiones</h2>
        {revisiones.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No hay revisiones. Solicita la primera con el botón de arriba.
          </div>
        ) : (
          <ul className="space-y-3">
            {revisiones.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/revisiones/${r.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-4 transition hover:bg-slate-50"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <Badge color={ESTADO_COLOR[r.estado] ?? "slate"}>{r.estado}</Badge>
                      {r.aprobada === true && (
                        <Badge color="green">Aprobada</Badge>
                      )}
                      {r.aprobada === false && r.estado === "completado" && (
                        <Badge color="amber">Iteración requerida</Badge>
                      )}
                    </div>
                    {r.puntaje_total !== null && (
                      <p className="text-sm text-slate-600">
                        Puntaje: <strong>{r.puntaje_total.toFixed(1)}</strong> / 100
                      </p>
                    )}
                    <p className="text-xs text-slate-400">
                      {new Date(r.creada_en).toLocaleString("es-BO")}
                    </p>
                  </div>
                  <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
