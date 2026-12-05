"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/badge";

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

  useEffect(() => {
    Promise.all([
      fetch("/api/aprobaciones/pendientes").then((r) => r.json()),
      fetch("/api/perfil/configuracion-ia").then((r) => r.json()),
    ]).then(([pend, cfg]) => {
      setPendientes(pend.pendientes ?? []);
      setConfigIa(cfg.configuracion ?? null);
    }).catch(() => {});
  }, []);

  async function aprobarRechazar(membresiaId: string, accion: "aprobar" | "rechazar") {
    let motivo: string | undefined;
    if (accion === "rechazar") {
      const r = window.prompt("Motivo del rechazo (obligatorio):");
      if (!r) return;
      motivo = r;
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
      alert(data?.error?.mensaje ?? "No se pudo procesar.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Panel</h1>
        <p className="text-sm text-slate-600">Bienvenido a AITeacher.</p>
      </div>

      {/* Config IA */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 font-semibold text-slate-900">Configuración de IA</h2>
        {configIa ? (
          <div className="flex flex-wrap items-center gap-3">
            <Badge color="green">Activa</Badge>
            <span className="text-sm text-slate-600">
              {configIa.proveedor} — {configIa.modelo}
            </span>
            <Link href="/configuracion-ia" className="text-sm text-slate-900 underline">
              Cambiar
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-slate-600">
              Sin proveedor configurado. Sin él no podrás solicitar revisiones.
            </p>
            <Link
              href="/configuracion-ia"
              className="inline-flex w-fit rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
            >
              Configurar ahora
            </Link>
          </div>
        )}
      </section>

      {/* Accesos rápidos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { href: "/grupos", label: "Ver grupos", desc: "Proyectos y equipos" },
          { href: "/entregas/nueva", label: "Nueva entrega", desc: "Registra un repositorio" },
          { href: "/configuracion-ia", label: "Config. IA", desc: "API Key y modelo" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <p className="font-semibold text-slate-900">{item.label}</p>
            <p className="mt-1 text-sm text-slate-500">{item.desc}</p>
          </Link>
        ))}
      </div>

      {/* Aprobaciones */}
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
          <p className="text-sm text-slate-500">Sin solicitudes pendientes.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {pendientes.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-slate-900">{p.nombre}</p>
                  <p className="text-sm text-slate-500">{p.correo} · <Badge color="slate">{p.rol}</Badge></p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => aprobarRechazar(p.id, "aprobar")}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                  >
                    Aprobar
                  </button>
                  <button
                    onClick={() => aprobarRechazar(p.id, "rechazar")}
                    className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                  >
                    Rechazar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
