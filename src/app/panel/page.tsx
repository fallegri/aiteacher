"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type AprobacionPendiente = {
  id: string;
  nombre: string;
  correo: string;
  rol: string;
  creada_en: string;
};

type ConfigIa = {
  proveedor: string;
  modelo: string;
  verificado: boolean;
} | null;

export default function PanelPage() {
  const router = useRouter();
  const [pendientes, setPendientes] = useState<AprobacionPendiente[]>([]);
  const [configIa, setConfigIa] = useState<ConfigIa>(null);
  const [usuario, setUsuario] = useState<{ nombre: string } | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function cargar() {
      try {
        // Verificar sesión — si falla, al login
        const loginRes = await fetch("/api/auth/login", { method: "POST" });
        if (loginRes.status === 401) {
          router.push("/login");
          return;
        }

        const [pendRes, cfgRes] = await Promise.all([
          fetch("/api/aprobaciones/pendientes"),
          fetch("/api/perfil/configuracion-ia"),
        ]);

        if (pendRes.ok) {
          const data = await pendRes.json();
          setPendientes(data.pendientes ?? []);
        }

        if (cfgRes.ok) {
          const data = await cfgRes.json();
          setConfigIa(data.configuracion);
        }
      } catch {
        setError("No se pudo cargar el panel.");
      } finally {
        setLoading(false);
      }
    }
    cargar();
  }, [router]);

  async function aprobarRechazar(
    membresiaId: string,
    accion: "aprobar" | "rechazar"
  ) {
    let motivo: string | undefined;
    if (accion === "rechazar") {
      const respuesta = window.prompt("Motivo del rechazo (obligatorio):");
      if (!respuesta) return;
      motivo = respuesta;
    }

    const res = await fetch(`/api/aprobaciones/${membresiaId}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(accion === "rechazar" ? { accion, motivo } : { accion }),
    });

    if (res.ok) {
      setPendientes((prev) => prev.filter((p) => p.id !== membresiaId));
    } else {
      const data = await res.json().catch(() => null);
      alert(data?.error?.mensaje ?? "No se pudo procesar la aprobación.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-slate-500">Cargando panel…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl p-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Panel</h1>
          <p className="text-sm text-slate-600">
            AITeacher — Sistema de revisión formativa
          </p>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
        >
          Cerrar sesión
        </button>
      </header>

      {error && (
        <p role="alert" className="mb-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Estado de la configuración IA */}
      <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-2 font-semibold text-slate-900">
          Configuración de IA
        </h2>
        {configIa ? (
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
              Activa
            </span>
            <p className="text-sm text-slate-600">
              {configIa.proveedor} — {configIa.modelo}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-slate-600">
              No tienes un proveedor de IA configurado. Sin una clave propia o
              el respaldo institucional, no podrás solicitar revisiones.
            </p>
            <a
              href="/configuracion-ia"
              className="inline-flex w-fit rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
            >
              Configurar proveedor de IA
            </a>
          </div>
        )}
      </section>

      {/* Bandeja de aprobaciones */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-900">
          Aprobaciones pendientes
          {pendientes.length > 0 && (
            <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
              {pendientes.length}
            </span>
          )}
        </h2>

        {pendientes.length === 0 ? (
          <p className="text-sm text-slate-500">
            No hay solicitudes pendientes para tu rol.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {pendientes.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-slate-900">{p.nombre}</p>
                  <p className="text-sm text-slate-500">
                    {p.correo} · rol: {p.rol}
                  </p>
                  <p className="text-xs text-slate-400">
                    Solicitado el{" "}
                    {new Date(p.creada_en).toLocaleDateString("es-BO")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => aprobarRechazar(p.id, "aprobar")}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-700"
                  >
                    Aprobar
                  </button>
                  <button
                    onClick={() => aprobarRechazar(p.id, "rechazar")}
                    className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
                  >
                    Rechazar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
