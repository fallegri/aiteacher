import type {
  RevisorSemantico, SalidaRevisor, ContextoEntrega,
  ConfiguracionIA, CapacidadesModelo,
} from "@/lib/revisor.types";
import {
  buildPromptSistema, buildUserMessage,
  parsearSalidaRevisor, estimarTokensSimple,
} from "./base.adapter";

const ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

export class AnthropicAdapter implements RevisorSemantico {
  async verificarConectividad(config: ConfiguracionIA): Promise<CapacidadesModelo> {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "x-api-key": config.api_key,
        "anthropic-version": ANTHROPIC_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: config.modelo,
        max_tokens: 10,
        messages: [{ role: "user", content: "ping" }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic connectivity check failed: ${res.status}`);
    // Claude 3+ models all support vision
    const vision = config.modelo.includes("claude-3") || config.modelo.includes("claude-opus") || config.modelo.includes("claude-sonnet") || config.modelo.includes("claude-haiku");
    return { texto: true, vision, contexto_largo: true };
  }

  async revisar(
    prompt_sistema: string,
    contexto: ContextoEntrega,
    rubrica_json: object,
    ejemplos_ancla: object[],
    config: ConfiguracionIA
  ): Promise<SalidaRevisor> {
    const systemPrompt = prompt_sistema || buildPromptSistema(rubrica_json);
    const userMsg = buildUserMessage(contexto, rubrica_json);

    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "x-api-key": config.api_key,
        "anthropic-version": ANTHROPIC_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: config.modelo,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: "user", content: userMsg }],
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Anthropic API error ${res.status}: ${err.slice(0, 200)}`);
    }

    const data = await res.json() as { content: Array<{ text: string }> };
    const raw = data.content?.[0]?.text ?? "";
    const salida = parsearSalidaRevisor(raw);
    if (!salida) throw new Error("SCHEMA_VALIDATION_FAILED");
    return salida;
  }

  estimarTokens(prompt: string): number {
    return estimarTokensSimple(prompt);
  }
}
