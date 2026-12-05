import type {
  RevisorSemantico, SalidaRevisor, ContextoEntrega,
  ConfiguracionIA, CapacidadesModelo,
} from "@/lib/revisor.types";
import {
  buildPromptSistema, buildUserMessage,
  parsearSalidaRevisor, estimarTokensSimple,
} from "./base.adapter";

function endpoint(model: string, apiKey: string, action = "generateContent") {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:${action}?key=${apiKey}`;
}

export class GeminiAdapter implements RevisorSemantico {
  async verificarConectividad(config: ConfiguracionIA): Promise<CapacidadesModelo> {
    const res = await fetch(endpoint(config.modelo, config.api_key), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: "ping" }] }] }),
    });
    if (!res.ok) throw new Error(`Gemini connectivity check failed: ${res.status}`);
    const vision = config.modelo.includes("flash") || config.modelo.includes("pro") || config.modelo.includes("ultra");
    return { texto: true, vision, contexto_largo: true };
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

    const res = await fetch(endpoint(config.modelo, config.api_key), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userMsg }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 4096 },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini API error ${res.status}: ${err.slice(0, 200)}`);
    }

    const data = await res.json() as {
      candidates: Array<{ content: { parts: Array<{ text: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const salida = parsearSalidaRevisor(raw);
    if (!salida) throw new Error("SCHEMA_VALIDATION_FAILED");
    return salida;
  }

  estimarTokens(prompt: string): number {
    return estimarTokensSimple(prompt);
  }
}
