"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Spinner } from "@/components/spinner";
import { Badge } from "@/components/badge";

type Grupo = {
  id: string;
  nombre: string;
  tipo: "mixto" | "propio";
  cliente_nombre: string | null;
  materia_id: string;
};

type Materia = {
  id: string;
  nombre: string;
  modelo: "web" | "grafico";
  institucion_id: string;
};

export default function GruposPage() {
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [materiaId, setMateriaId] = useState<string>("");
  const [instId, setInstId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // On first load fetch instituciones to get one inst_id from user context
  useEffect(() => {
    // We fetch the user's first institution via aprobaciones (a lightweight proxy)
    fetch("/api/instituciones")
      .then((r) => r.json())
      .then((data) => {
        const list: { id: string; nombre: string }[] = data.instituciones ?? [];
        if (list.length > 0) {
          setInstId(list[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!instId) return;
    fetch(`/api/materias?institucion_id=${instId}`)
      .then((r) => r.json())
      .then((data) => {
        const list: Materia[] = data.materias ?? [];
        setMaterias(list);
        if (list.length > 0) setMateriaId(list[0].id);
      })
      .catch(() => setError("No se pudieron cargar las materias."));
  }, [instId]);

  useEffect(() => {
    if (!materiaId) return;
    setLoading(true);
    fetch(`/api/grupos?materia_id=${materiaId}`)
      .then((r) => r.json())
      .then((data) => setGrupos(data.grupos ?? []))
      .catch(() => setError("No se pudieron cargar los grupos."))
      .finally(() => setLoading(false));
  }, [materiaId]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Grupos</h1>
          <p className="text-sm text-slate-600">Selecciona una materia para ver sus grupos.</p>
        </div>

        {materias.length > 0 && (
          <select
            value={materiaId}
            onChange={(e) => setMateriaId(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            {materias.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre} ({m.modelo})
              </option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <Spinner />
      ) : grupos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
          <p className="text-sm">No hay grupos en esta materia.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {grupos.map((g) => (
            <li key={g.id}>
              <Link
                href={`/grupos/${g.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <div>
                  <p className="font-semibold text-slate-900">{g.nombre}</p>
                  {g.cliente_nombre && (
                    <p className="mt-0.5 text-sm text-slate-500">
                      Cliente: {g.cliente_nombre}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge color={g.tipo === "mixto" ? "blue" : "slate"}>
                    {g.tipo}
                  </Badge>
                  <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
