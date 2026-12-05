/**
 * Returns the correct adapter for a given provider ID.
 * The adapter is selected at runtime from the user's configuration.
 */
import type { RevisorSemantico } from "@/lib/revisor.types";
import { AnthropicAdapter } from "./anthropic.adapter";
import { GeminiAdapter } from "./gemini.adapter";
import { OpenAICompatAdapter } from "./openai-compat.adapter";

export function getAdapter(proveedorId: string): RevisorSemantico {
  switch (proveedorId) {
    case "anthropic":
      return new AnthropicAdapter();
    case "gemini":
      return new GeminiAdapter();
    case "grok":
    case "nvidia_nim":
    case "nvidia_nim_institucional":
    case "ollama":
    case "lm_studio":
      return new OpenAICompatAdapter(proveedorId);
    default:
      throw new Error(`Proveedor de IA no soportado: ${proveedorId}`);
  }
}
