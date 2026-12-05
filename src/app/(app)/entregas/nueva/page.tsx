"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function NuevaEntregaPage() {
  const router = useRouter();
  const params = useSearchParams();
  const grupoId = params.get("grupo_id") ?? "";

  const [tipo, setTipo] = useState<"formativa" | "final">("formativa");
  const [repoUrl, setRepoUrl] = useState("");
  const [refSolicitada, setRefSolicitada] = useState("main");
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/entregas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          grupo_id: grupoId,
          tipo,
          modelo_proyecto: "web",
          repo_url: repoUrl,
          ref_solicitada: refSolicitada || "main",
          preview_url: previewUrl,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        router.push(`/entregas/${data.entrega.id}`);
      } else {
        const msg: Record<string, string> = {
          REPO_NO_PERMITIDO: "El repositorio debe ser de GitHub (github.com).",
          PREVIEW_NO_PERMITIDO:
            "El preview debe ser HTTPS y estar en vercel.app, netlify.app o github.io.",
          LIMITE_DIARIO_ALCANZADO:
            "Alcanzaste el límite de 5 revisiones formativas por día.",
          SOLO_JEFE:
            "Solo el jefe de grupo puede registrar la entrega final.",
        };
        setError(msg[data?.error?.codigo] ?? data?.error?.mensaje ?? "Error al registrar.");
      }
    } catch {
      setError("Error de conexión.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <Link
        href={grupoId ? `/grupos/${grupoId}` : "/grupos"}
        className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-900"
      >
        ← Volver al grupo
      </Link>

      <h1 className="mb-6 text-2xl font-bold text-slate-900">Nueva entrega web</h1>

      <form onSubmit={onSubmit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* Tipo */}
        <fieldset>
          <legend className="block text-sm font-medium text-slate-700">Tipo de entrega</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {(["formativa", "final"] as const).map((t) => (
              <label
                key={t}
                className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  tipo === t
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="tipo"
                  value={t}
                  checked={tipo === t}
                  onChange={() => setTipo(t)}
                  className="sr-only"
                />
                {t === "formativa" ? "Revisión formativa" : "Entrega final"}
              </label>
            ))}
          </div>
          {tipo === "formativa" && (
            <p className="mt-1.5 text-xs text-slate-500">
              Sin límite de número — máximo 5 por día por grupo.
            </p>
          )}
          {tipo === "final" && (
            <p className="mt-1.5 text-xs text-amber-600">
              Solo el jefe de grupo puede registrar la entrega final. Queda bloqueada al crear.
            </p>
          )}
        </fieldset>

        {/* Repositorio */}
        <div>
          <label htmlFor="repo" className="block text-sm font-medium text-slate-700">
            URL del repositorio GitHub
          </label>
          <input
            id="repo"
            type="url"
            required
            placeholder="https://github.com/usuario/proyecto"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        {/* Referencia */}
        <div>
          <label htmlFor="ref" className="block text-sm font-medium text-slate-700">
            Branch / tag / commit
          </label>
          <input
            id="ref"
            type="text"
            placeholder="main"
            value={refSolicitada}
            onChange={(e) => setRefSolicitada(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            El sistema resuelve la referencia a un SHA de commit para fijar el snapshot.
          </p>
        </div>

        {/* Preview */}
        <div>
          <label htmlFor="preview" className="block text-sm font-medium text-slate-700">
            URL del preview desplegado
          </label>
          <input
            id="preview"
            type="url"
            required
            placeholder="https://mi-proyecto.vercel.app"
            value={previewUrl}
            onChange={(e) => setPreviewUrl(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            Debe ser HTTPS. Dominios aceptados: vercel.app, netlify.app, github.io, o el dominio configurado por tu docente.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Registrando…" : "Registrar entrega"}
        </button>
      </form>
    </div>
  );
}
