"use client";

import { useEffect, useState, type FormEvent } from "react";

const PROVEEDORES = [
  { value: "anthropic", label: "Anthropic (Claude)", endpoint: false },
  { value: "gemini", label: "Google Gemini", endpoint: false },
  { value: "grok", label: "xAI Grok", endpoint: false },
  { value: "nvidia_nim", label: "NVIDIA NIM (personal)", endpoint: false },
  { value: "ollama", label: "Ollama (local)", endpoint: true },
  { value: "lm_studio", label: "LM Studio (local)", endpoint: true },
] as const;

const MODELOS_SUGERIDOS: Record<string, string> = {
  anthropic: "claude-opus-4-5",
  gemini: "gemini-2.0-flash",
  grok: "grok-2-vision-1212",
  nvidia_nim: "nvidia/llama-3.1-nemotron-ultra-253b-v1",
  ollama: "llava",
  lm_studio: "llava-v1.6",
};

export default function ConfiguracionIaPage() {
  const [proveedor, setProveedor] = useState("nvidia_nim");
  const [modelo, setModelo] = useState(MODELOS_SUGERIDOS["nvidia_nim"]);
  const [apiKey, setApiKey] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [estado, setEstado] = useState<{ proveedor: string; modelo: string; verificado: boolean } | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const requiereEndpoint = PROVEEDORES.find((p) => p.value === proveedor)?.endpoint ?? false;

  useEffect(() => {
    fetch("/api/perfil/configuracion-ia")
      .then((r) => r.json())
      .then((data) => setEstado(data.configuracion ?? null))
      .catch(() => {});
  }, []);

  function onProveedorChange(v: string) {
    setProveedor(v);
    setModelo(MODELOS_SUGERIDOS[v] ?? "");
  }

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
        setMensaje({ tipo: "ok", texto: "Configuración guardada y verificada." });
        setEstado({ proveedor, modelo, verificado: true });
        setApiKey("");
      } else {
        // Show the actual error from the server, not a generic message
        const detalle = data?.error?.mensaje ?? "No se pudo verificar la configuración.";
        const codigo = data?.error?.codigo ?? "";
        setMensaje({
          tipo: "error",
          texto: codigo === "VERIFICACION_FALLIDA"
            ? `Verificación fallida: revisa que el proveedor, modelo y clave sean correctos.`
            : codigo === "UNAUTHENTICATED"
              ? "Sesión expirada — recarga la página e inicia sesión de nuevo."
              : detalle,
        });
      }
    } catch (err) {
      setMensaje({ tipo: "error", texto: `Error de red: ${err instanceof Error ? err.message : "revisa tu conexión."}` });
    } finally {
      setLoading(false);
    }
  }

  async function eliminar() {
    if (!window.confirm("¿Eliminar tu configuración de IA?")) return;
    await fetch("/api/perfil/configuracion-ia", { method: "DELETE" });
    setEstado(null);
    setMensaje({ tipo: "ok", texto: "Configuración eliminada." });
  }

  async function reverificar() {
    setLoading(true);
    const res = await fetch("/api/perfil/configuracion-ia", { method: "POST" });
    setMensaje(res.ok
      ? { tipo: "ok", texto: "Verificación exitosa." }
      : { tipo: "error", texto: "La verificación falló — clave expirada o inválida." }
    );
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Configuración de IA</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tu API Key se cifra antes de guardarse y nunca es visible para otros usuarios.
        </p>
      </div>

      {/* Estado actual */}
      {estado && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
          <p className="text-sm font-medium text-green-800">
            Activo: {estado.proveedor} — {estado.modelo}
          </p>
          <div className="mt-2 flex gap-2">
            <button onClick={reverificar} disabled={loading}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              Re-verificar
            </button>
            <button onClick={eliminar}
              className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50">
              Eliminar
            </button>
          </div>
        </div>
      )}

      {/* Aviso opciones gratuitas (solo si no hay config) */}
      {!estado && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          <p className="font-medium">Opciones sin costo:</p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li><strong>NVIDIA NIM Free Tier</strong> — build.nvidia.com (con visión)</li>
            <li><strong>Ollama</strong> — local, modelo llava para imágenes</li>
            <li><strong>LM Studio</strong> — local con interfaz gráfica</li>
          </ul>
        </div>
      )}

      {/* Formulario */}
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="proveedor" className="block text-sm font-medium text-slate-700">Proveedor</label>
          <select id="proveedor" value={proveedor} onChange={(e) => onProveedorChange(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900">
            {PROVEEDORES.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="modelo" className="block text-sm font-medium text-slate-700">Modelo</label>
          <input id="modelo" type="text" required value={modelo} onChange={(e) => setModelo(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900" />
        </div>

        <div>
          <label htmlFor="apikey" className="block text-sm font-medium text-slate-700">API Key</label>
          <input id="apikey" type="password" required autoComplete="off" value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900" />
          <p className="mt-1 text-xs text-slate-500">Se verifica antes de guardar. No se muestra de nuevo.</p>
        </div>

        {requiereEndpoint && (
          <div>
            <label htmlFor="endpoint" className="block text-sm font-medium text-slate-700">Endpoint local</label>
            <input id="endpoint" type="url"
              placeholder={proveedor === "ollama" ? "http://localhost:11434/v1" : "http://localhost:1234/v1"}
              value={endpoint} onChange={(e) => setEndpoint(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900" />
          </div>
        )}

        {mensaje && (
          <p role="alert" className={`rounded-lg p-3 text-sm ${mensaje.tipo === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {mensaje.texto}
          </p>
        )}

        <button type="submit" disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-medium text-white hover:bg-slate-700 disabled:opacity-50">
          {loading ? "Verificando…" : "Guardar y verificar"}
        </button>
      </form>
    </div>
  );
}
