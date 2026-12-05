"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const PROVEEDORES = [
  { value: "anthropic", label: "Anthropic (Claude)", endpoint: false },
  { value: "gemini", label: "Google Gemini", endpoint: false },
  { value: "grok", label: "xAI Grok", endpoint: false },
  { value: "nvidia_nim", label: "NVIDIA NIM (cuenta personal)", endpoint: false },
  { value: "ollama", label: "Ollama (local)", endpoint: true },
  { value: "lm_studio", label: "LM Studio (local)", endpoint: true },
] as const;

export default function ConfiguracionIaPage() {
  const router = useRouter();
  const [proveedor, setProveedor] = useState("nvidia_nim");
  const [modelo, setModelo] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [estado, setEstado] = useState<
    { proveedor: string; modelo: string; verificado: boolean } | null
  >(null);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const requiereEndpoint = PROVEEDORES.find((p) => p.value === proveedor)?.endpoint;

  useEffect(() => {
    fetch("/api/perfil/configuracion-ia")
      .then((r) => r.json())
      .then((data) => setEstado(data.configuracion))
      .catch(() => {});
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMensaje(null);
    setLoading(true);

    try {
      const body: Record<string, string> = { proveedor, modelo, api_key: apiKey };
      if (endpoint) body.endpoint_personalizado = endpoint;

      const res = await fetch("/api/perfil/configuracion-ia", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        setMensaje({
          tipo: "ok",
          texto: "Configuración guardada y verificada correctamente.",
        });
        setEstado({ proveedor, modelo, verificado: true });
        setApiKey("");
      } else {
        setMensaje({
          tipo: "error",
          texto: data?.error?.mensaje ?? "No se pudo verificar la configuración.",
        });
      }
    } catch {
      setMensaje({ tipo: "error", texto: "Error de conexión." });
    } finally {
      setLoading(false);
    }
  }

  async function eliminar() {
    if (!window.confirm("¿Eliminar tu configuración de IA?")) return;
    const res = await fetch("/api/perfil/configuracion-ia", { method: "DELETE" });
    if (res.ok) {
      setEstado(null);
      setMensaje({ tipo: "ok", texto: "Configuración eliminada." });
    }
  }

  async function reverificar() {
    setLoading(true);
    const res = await fetch("/api/perfil/configuracion-ia", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setMensaje({ tipo: "ok", texto: "Verificación exitosa." });
    } else {
      setMensaje({
        tipo: "error",
        texto: "La verificación falló — la clave puede haber expirado.",
      });
    }
    setLoading(false);
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl p-8">
      <h1 className="mb-2 text-2xl font-bold text-slate-900">
        Configuración de IA
      </h1>
      <p className="mb-6 text-sm text-slate-600">
        Tu API Key se cifra antes de guardarse y nunca es visible para otros
        usuarios. Las revisiones que solicites consumen de tu clave.
      </p>

      {estado && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-slate-900">
            Configuración actual: {estado.proveedor} — {estado.modelo}
          </p>
          <div className="mt-2 flex gap-2">
            <button
              onClick={reverificar}
              disabled={loading}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Re-verificar
            </button>
            <button
              onClick={eliminar}
              className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              Eliminar
            </button>
          </div>
        </div>
      )}

      {!estado && (
        <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          <p className="font-medium">Opciones gratuitas disponibles:</p>
          <ul className="mt-2 list-disc pl-5">
            <li>
              <strong>NVIDIA NIM Free Tier</strong> — claves gratuitas en
              build.nvidia.com, varios modelos con visión
            </li>
            <li>
              <strong>Ollama</strong> — modelos locales sin costo
              (ollama.com)
            </li>
            <li>
              <strong>LM Studio</strong> — alternativa local con interfaz
              gráfica
            </li>
          </ul>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="proveedor" className="block text-sm font-medium text-slate-700">
            Proveedor
          </label>
          <select
            id="proveedor"
            value={proveedor}
            onChange={(e) => setProveedor(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
          >
            {PROVEEDORES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="modelo" className="block text-sm font-medium text-slate-700">
            Modelo
          </label>
          <input
            id="modelo"
            type="text"
            required
            placeholder={
              proveedor === "anthropic"
                ? "claude-opus-4-5"
                : proveedor === "gemini"
                  ? "gemini-2.0-flash"
                  : proveedor === "ollama"
                    ? "llava"
                    : "nvidia/llama-3.1-nemotron-ultra-253b-v1"
            }
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="apikey" className="block text-sm font-medium text-slate-700">
            API Key
          </label>
          <input
            id="apikey"
            type="password"
            required
            autoComplete="off"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            Se verifica contra el proveedor antes de guardarse. Nunca se muestra
            de nuevo.
          </p>
        </div>

        {requiereEndpoint && (
          <div>
            <label htmlFor="endpoint" className="block text-sm font-medium text-slate-700">
              Endpoint local
            </label>
            <input
              id="endpoint"
              type="url"
              placeholder={
                proveedor === "ollama"
                  ? "http://localhost:11434/v1"
                  : "http://localhost:1234/v1"
              }
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        )}

        {mensaje && (
          <p
            role="alert"
            className={`rounded-lg p-3 text-sm ${
              mensaje.tipo === "ok"
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {mensaje.texto}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Verificando…" : "Guardar y verificar"}
        </button>
      </form>

      <a
        href="/panel"
        className="mt-6 inline-block text-sm font-medium text-slate-900 underline"
      >
        ← Volver al panel
      </a>
    </main>
  );
}
