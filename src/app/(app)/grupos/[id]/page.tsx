"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Spinner } from "@/components/spinner";
import { Badge } from "@/components/badge";

// instant is not needed — Suspense wrapper in layout handles prerender boundary

type Miembro = {
  membresia_id: string;
  usuario_id: string;
  rol: string;
  estado: string;
  unido_en: string;
};

type Entrega = {
  id: string;
  tipo: "formativa" | "final";
  modelo_proyecto: "web" | "grafico";
  repo_url: string | null;
  preview_url: string | null;
  bloqueada: boolean;
  creada_en: string;
};

type Grupo = {
  id: string;
  nombre: string;
  tipo: string;
  cliente_nombre: string | null;
  brief_academico: string | null;
};

export default function GrupoDetallePage() {
  const { id } = useParams<{ id: string }>();
  const [grupo, setGrupo] = useState<Grupo | null>(null);
  const [miembros, setMiembros] = useState<Miembro[]>([]);
  const [entregas, setEntregas] = useState<Entrega[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/grupos/${id}/miembros`).then((r) => r.json()),
      fetch(`/api/entregas?grupo_id=${id}`).then((r) => r.json()),
    ])
      .then(([mem, ent]) => {
        setMiembros(mem.miembros ?? []);
        setEntregas(ent.entregas ?? []);
      })
      .catch(() => setError("No se pudo cargar el grupo."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/grupos" className="mb-1 inline-block text-sm text-slate-500 hover:text-slate-900">
            ← Grupos
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            Grupo {id?.slice(0, 8)}…
          </h1>
        </div>
        <Link
          href={`/entregas/nueva?grupo_id=${id}`}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
        >
          + Nueva entrega
        </Link>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Miembros */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-900">
          Miembros ({miembros.length})
        </h2>
        {miembros.length === 0 ? (
          <p className="text-sm text-slate-500">Sin miembros registrados.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {miembros.map((m) => (
              <li key={m.membresia_id} className="flex items-center justify-between py-2.5">
                <span className="text-sm text-slate-700 font-mono">
                  {m.usuario_id.slice(0, 8)}…
                </span>
                <div className="flex gap-2">
                  <Badge color="blue">{m.rol}</Badge>
                  <Badge color={m.estado === "activo" ? "green" : "amber"}>
                    {m.estado}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Entregas */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-900">
          Entregas ({entregas.length})
        </h2>
        {entregas.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No hay entregas registradas.{" "}
            <Link href={`/entregas/nueva?grupo_id=${id}`} className="font-medium text-slate-900 underline">
              Registra la primera
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {entregas.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/entregas/${e.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-4 transition hover:bg-slate-50"
                >
                  <div>
                    <div className="flex gap-2">
                      <Badge color={e.tipo === "final" ? "amber" : "blue"}>
                        {e.tipo}
                      </Badge>
                      <Badge color="slate">{e.modelo_proyecto}</Badge>
                      {e.bloqueada && <Badge color="red">bloqueada</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(e.creada_en).toLocaleDateString("es-BO", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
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
