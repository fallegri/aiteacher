"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const ROLES = [
  { value: "docente", label: "Docente", necesitaCodigo: false },
  { value: "estudiante", label: "Estudiante", necesitaCodigo: true },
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
      const body: Record<string, string> = {
        correo,
        nombre,
        contrasena,
        rol,
      };
      if (rol === "estudiante" && codigoInscripcion) {
        body.codigo_inscripcion = codigoInscripcion;
      }
      if (institucionId) {
        body.institucion_id = institucionId;
      }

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

  if (exito) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
            <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Revisa tu correo</h1>
          <p className="mt-2 text-slate-600">
            Enviamos un enlace de verificación a{" "}
            <span className="font-medium">{correo}</span>. El enlace expira en 30
            minutos.
          </p>
          <p className="mt-4 text-sm text-slate-500">
            Después de verificar, tu cuenta queda pendiente de aprobación por{" "}
            {rol === "docente" ? "el admin de tu institución" : "el docente de la materia"}.
          </p>
          <Link href="/login" className="mt-6 inline-block text-sm font-medium text-slate-900 underline">
            Volver a iniciar sesión
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-md">
        <h1 className="mb-2 text-2xl font-bold text-slate-900">Crear cuenta</h1>
        <p className="mb-6 text-sm text-slate-600">
          Regístrate como docente o estudiante.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <fieldset>
            <legend className="block text-sm font-medium text-slate-700">Rol</legend>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {ROLES.map((r) => (
                <label
                  key={r.value}
                  className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    rol === r.value
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="rol"
                    value={r.value}
                    checked={rol === r.value}
                    onChange={() => setRol(r.value)}
                    className="sr-only"
                  />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="nombre" className="block text-sm font-medium text-slate-700">
              Nombre completo
            </label>
            <input
              id="nombre"
              type="text"
              required
              minLength={2}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="correo" className="block text-sm font-medium text-slate-700">
              Correo
            </label>
            <input
              id="correo"
              type="email"
              required
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="contrasena" className="block text-sm font-medium text-slate-700">
              Contraseña (mínimo 12 caracteres)
            </label>
            <input
              id="contrasena"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          {rol === "estudiante" && (
            <div>
              <label htmlFor="codigo" className="block text-sm font-medium text-slate-700">
                Código de inscripción de la materia
              </label>
              <input
                id="codigo"
                type="text"
                required
                placeholder="Ej. A3B9C2"
                value={codigoInscripcion}
                onChange={(e) => setCodigoInscripcion(e.target.value.toUpperCase())}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 uppercase tracking-wider text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
              <p className="mt-1 text-xs text-slate-500">
                Te lo da el docente de la materia.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="institucion" className="block text-sm font-medium text-slate-700">
              ID de institución (opcional)
            </label>
            <input
              id="institucion"
              type="text"
              placeholder="UUID — opcional en registro"
              value={institucionId}
              onChange={(e) => setInstitucionId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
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
            {loading ? "Registrando…" : "Registrarse"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="font-medium text-slate-900 underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
