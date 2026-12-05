"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const ROLES = [
  { value: "docente", label: "Docente" },
  { value: "estudiante", label: "Estudiante" },
] as const;

export default function RegistroPage() {
  const router = useRouter();
  const [rol, setRol] = useState<"docente" | "estudiante">("estudiante");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [codigoInscripcion, setCodigoInscripcion] = useState("");
  const [institucionId, setInstitucionId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const body: Record<string, string> = { correo, nombre, contrasena, rol };
      if (rol === "estudiante" && codigoInscripcion) body.codigo_inscripcion = codigoInscripcion;
      if (institucionId) body.institucion_id = institucionId;
      const res = await fetch("/api/auth/registro", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        setExito(true);
      } else {
        setError(data?.error?.mensaje ?? "No se pudo registrar.");
      }
    } catch {
      setError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  /* ── Éxito ── */
  if (exito) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl shadow-black/40">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/20 ring-1 ring-emerald-500/30">
            <svg className="h-6 w-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-lg font-bold text-white">Revisa tu correo</h1>
          <p className="mt-2 text-sm text-slate-400">
            Enviamos un enlace de verificación a{" "}
            <span className="font-medium text-slate-200">{correo}</span>.
            Expira en 30 minutos.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Tu cuenta quedará pendiente de aprobación por{" "}
            {rol === "docente" ? "el admin de tu institución" : "el docente de la materia"}.
          </p>
          <Link href="/login" className="mt-6 inline-block text-sm font-medium text-indigo-400 hover:text-indigo-300 transition">
            Volver al login →
          </Link>
        </div>
      </main>
    );
  }

  /* ── Formulario ── */
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl shadow-black/40">

        {/* Header */}
        <div className="mb-7">
          <h1 className="text-xl font-bold text-white">Crear cuenta</h1>
          <p className="mt-1 text-sm text-slate-400">Regístrate como docente o estudiante.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">

          {/* Selector de rol */}
          <fieldset>
            <legend className="mb-2 block text-sm font-medium text-slate-300">Rol</legend>
            <div className="grid grid-cols-2 gap-3">
              {ROLES.map((r) => (
                <label
                  key={r.value}
                  className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                    rol === r.value
                      ? "border-indigo-500 bg-indigo-600/20 text-indigo-300 ring-1 ring-indigo-500/40"
                      : "border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-300"
                  }`}
                >
                  <input type="radio" name="rol" value={r.value}
                    checked={rol === r.value} onChange={() => setRol(r.value)} className="sr-only" />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>

          {/* Nombre */}
          <div>
            <label htmlFor="nombre" className="mb-1.5 block text-sm font-medium text-slate-300">Nombre completo</label>
            <input id="nombre" type="text" required minLength={2} value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="block w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
          </div>

          {/* Correo */}
          <div>
            <label htmlFor="correo" className="mb-1.5 block text-sm font-medium text-slate-300">Correo</label>
            <input id="correo" type="email" required autoComplete="email"
              placeholder="usuario@institucion.edu" value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="block w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
          </div>

          {/* Contraseña */}
          <div>
            <label htmlFor="contrasena" className="mb-1.5 block text-sm font-medium text-slate-300">
              Contraseña <span className="text-slate-500">(mín. 12 caracteres)</span>
            </label>
            <input id="contrasena" type="password" required minLength={12} autoComplete="new-password"
              placeholder="••••••••••••" value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              className="block w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
          </div>

          {/* Código de inscripción (solo estudiante) */}
          {rol === "estudiante" && (
            <div>
              <label htmlFor="codigo" className="mb-1.5 block text-sm font-medium text-slate-300">
                Código de inscripción
              </label>
              <input id="codigo" type="text" required placeholder="Ej. A3B9C2"
                value={codigoInscripcion}
                onChange={(e) => setCodigoInscripcion(e.target.value.toUpperCase())}
                className="block w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 font-mono text-sm uppercase tracking-widest text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
              <p className="mt-1 text-xs text-slate-500">Lo entrega el docente de la materia.</p>
            </div>
          )}

          {/* ID institución opcional */}
          <div>
            <label htmlFor="institucion" className="mb-1.5 block text-sm font-medium text-slate-300">
              ID de institución <span className="text-slate-500">(opcional)</span>
            </label>
            <input id="institucion" type="text" placeholder="UUID"
              value={institucionId} onChange={(e) => setInstitucionId(e.target.value)}
              className="block w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 font-mono text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
          </div>

          {/* Error */}
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-800/50 bg-red-950/50 p-3">
              <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className="text-sm text-red-300">{error}</p>
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={loading}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-900/40 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Registrando…
              </span>
            ) : "Registrarse"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="font-medium text-indigo-400 hover:text-indigo-300 transition">
            Inicia sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
