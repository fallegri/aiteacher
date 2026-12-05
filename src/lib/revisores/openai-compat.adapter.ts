/**
 * OpenAI-compatible adapter — covers:
 *   - xAI Grok   (https://api.x.ai/v1)
 *   - NVIDIA NIM (https://integrate.api.nvidia.com/v1)
 *   - Ollama     (http://localhost:11434/v1)
 *   - LM Studio  (http://localhost:1234/v1)
 *
 * All expose the same /v1/chat/completions interface.
 */
import type {
  RevisorSemantico, SalidaRevisor, ContextoEntrega,
  ConfiguracionIA, CapacidadesModelo,
} from "@/lib/revisor.types";
import {
  buildPromptSistema, buildUserMessage,
  parsearSalidaRevisor, estimarTokensSimple,
} from "./base.adapter";

const PROVIDER_ENDPOINTS: Record<string, string> = {
  grok: "https://api.x.ai/v1",
  nvidia_nim: "https://integrate.api.nvidia.com/v1",
  nvidia_nim_institucional: "https://integrate.api.nvidia.com/v1",
  ollama: "http://localhost:11434/v1",
  lm_studio: "http://localhost:1234/v1",
};

export class OpenAICompatAdapter implements RevisorSemantico {
  constructor(private proveedorId: string) {}

  private baseUrl(config: ConfiguracionIA): string {
    return config.endpoint ?? PROVIDER_ENDPOINTS[this.proveedorId] ?? PROVIDER_ENDPOINTS["nvidia_nim"];
  }

  async verificarConectividad(config: ConfiguracionIA): Promise<CapacidadesModelo> {
    const url = `${this.baseUrl(config)}/chat/completions`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "authorization": `Bearer ${config.api_key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: config.modelo,
        max_tokens: 10,
        messages: [{ role: "user", content: "ping" }],
      }),
    });
    if (!res.ok) throw new Error(`${this.proveedorId} connectivity check failed: ${res.status}`);

    // Vision capability heuristics per provider
    const m = config.modelo.toLowerCase();
    const vision =
      m.includes("vision") ||
      m.includes("llava") ||
      m.includes("moondream") ||
      m.includes("vlm") ||
      m.includes("nvclip") ||
      (this.proveedorId === "grok" && m.includes("grok-2"));

    return { texto: true, vision, contexto_largo: m.includes("128k") || m.includes("32k") };
  }

  async revisar(
    prompt_sistema: string,
    contexto: ContextoEntrega,
    rubrica_json: object,
    _ejemplos_ancla: object[],
    config: ConfiguracionIA
  ): Promise<SalidaRevisor> {
    const systemPrompt = prompt_sistema || buildPromptSistema(rubrica_json);
    const userMsg = buildUserMessage(contexto, rubrica_json);
    const url = `${this.baseUrl(config)}/chat/completions`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "authorization": `Bearer ${config.api_key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: config.modelo,
        temperature: 0.2,
        max_tokens: 4096,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMsg },
        ],
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`${this.proveedorId} API error ${res.status}: ${err.slice(0, 200)}`);
    }

    const data = await res.json() as {
      choices: Array<{ message: { content: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content ?? "";
    const salida = parsearSalidaRevisor(raw);
    if (!salida) throw new Error("SCHEMA_VALIDATION_FAILED");
    return salida;
  }

  estimarTokens(prompt: string): number {
    return estimarTokensSimple(prompt);
  }
}
