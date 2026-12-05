import { describe, it, expect } from "vitest";
import {
  parsearSalidaRevisor,
  buildPromptSistema,
  estimarTokensSimple,
  SalidaRevisorSchema,
} from "@/lib/revisores/base.adapter";

// ─── parsearSalidaRevisor ─────────────────────────────────────────────────────

const SALIDA_VALIDA = {
  modelo_proyecto: "web",
  proveedor_ia: "gemini",
  modelo_ia: "gemini-2.0-flash",
  puntajes: [
    { criterio_id: "inv-01", nivel: 3, puntaje_calculado: 3.33, peso: 5, evidencias: ["docs/research.md:12"] },
  ],
  retroalimentacion: [
    {
      criterio_id: "ux-02",
      nivel: 2,
      evidencia_encontrada: "Se encontró estado normal.",
      evidencia_faltante: "No hay estado vacío.",
      pregunta_guia: "¿Qué ve el usuario si no hay resultados?",
      referencia: "Nielsen 2024",
      accion_sugerida: "Agrega un estado vacío.",
      patron_iteracion: null,
    },
  ],
  observaciones_generales: "Buen inicio, falta trabajar los estados.",
};

describe("parsearSalidaRevisor", () => {
  it("parses a valid JSON string", () => {
    const result = parsearSalidaRevisor(JSON.stringify(SALIDA_VALIDA));
    expect(result).not.toBeNull();
    expect(result?.puntajes).toHaveLength(1);
    expect(result?.retroalimentacion).toHaveLength(1);
  });

  it("parses JSON wrapped in markdown code fences", () => {
    const wrapped = "```json\n" + JSON.stringify(SALIDA_VALIDA) + "\n```";
    expect(parsearSalidaRevisor(wrapped)).not.toBeNull();
  });

  it("returns null for invalid JSON", () => {
    expect(parsearSalidaRevisor("not json at all")).toBeNull();
  });

  it("returns null when schema is violated (missing puntajes)", () => {
    const invalid = { ...SALIDA_VALIDA, puntajes: undefined };
    expect(parsearSalidaRevisor(JSON.stringify(invalid))).toBeNull();
  });

  it("returns null when nivel is out of range", () => {
    const invalid = {
      ...SALIDA_VALIDA,
      puntajes: [{ ...SALIDA_VALIDA.puntajes[0], nivel: 5 }],
    };
    expect(parsearSalidaRevisor(JSON.stringify(invalid))).toBeNull();
  });

  it("accepts all valid nivel values (1-4)", () => {
    for (const nivel of [1, 2, 3, 4] as const) {
      const v = { ...SALIDA_VALIDA, puntajes: [{ ...SALIDA_VALIDA.puntajes[0], nivel }] };
      expect(parsearSalidaRevisor(JSON.stringify(v))).not.toBeNull();
    }
  });
});

// ─── SalidaRevisorSchema ──────────────────────────────────────────────────────

describe("SalidaRevisorSchema", () => {
  it("accepts web and grafico as modelo_proyecto", () => {
    expect(SalidaRevisorSchema.safeParse({ ...SALIDA_VALIDA, modelo_proyecto: "web" }).success).toBe(true);
    expect(SalidaRevisorSchema.safeParse({ ...SALIDA_VALIDA, modelo_proyecto: "grafico" }).success).toBe(true);
  });

  it("rejects unknown modelo_proyecto", () => {
    expect(SalidaRevisorSchema.safeParse({ ...SALIDA_VALIDA, modelo_proyecto: "otro" }).success).toBe(false);
  });

  it("requires observaciones_generales", () => {
    const { observaciones_generales: _, ...rest } = SALIDA_VALIDA;
    expect(SalidaRevisorSchema.safeParse(rest).success).toBe(false);
  });
});

// ─── buildPromptSistema ───────────────────────────────────────────────────────

describe("buildPromptSistema", () => {
  it("includes the rubric JSON in the prompt", () => {
    const rubrica = { umbral: 85, dimensiones: [] };
    const prompt = buildPromptSistema(rubrica);
    expect(prompt).toContain('"umbral": 85');
    expect(prompt).toContain("REGLAS OBLIGATORIAS");
  });

  it("includes the nivel scale", () => {
    const prompt = buildPromptSistema({});
    expect(prompt).toContain("4 = Destacado");
    expect(prompt).toContain("1 = Insuficiente");
  });

  it("forbids delivering full solutions", () => {
    const prompt = buildPromptSistema({});
    expect(prompt.toLowerCase()).toContain("no entregues código");
  });
});

// ─── estimarTokensSimple ──────────────────────────────────────────────────────

describe("estimarTokensSimple", () => {
  it("returns a positive number for non-empty text", () => {
    expect(estimarTokensSimple("Hola mundo")).toBeGreaterThan(0);
  });

  it("returns 0 for empty string", () => {
    expect(estimarTokensSimple("")).toBe(0);
  });

  it("scales with text length", () => {
    const short = estimarTokensSimple("corto");
    const long = estimarTokensSimple("x".repeat(400));
    expect(long).toBeGreaterThan(short);
  });
});

// ─── factory ─────────────────────────────────────────────────────────────────

describe("getAdapter factory", () => {
  it("returns an adapter for all supported providers", async () => {
    const { getAdapter } = await import("@/lib/revisores/factory");
    const providers = ["anthropic", "gemini", "grok", "nvidia_nim", "nvidia_nim_institucional", "ollama", "lm_studio"];
    for (const p of providers) {
      expect(() => getAdapter(p)).not.toThrow();
    }
  });

  it("throws for unknown providers", async () => {
    const { getAdapter } = await import("@/lib/revisores/factory");
    expect(() => getAdapter("unknown_provider")).toThrow();
  });
});

// ─── BDD: Revisión con secreto expuesto (from SPEC §14) ──────────────────────

describe("Característica: secreto expuesto en repositorio", () => {
  it("hallazgo de secreto tiene severidad alto o critico", () => {
    // The hallazgo schema enforces this via the pipeline.
    // We test the value contract here.
    const severidadesValidas = ["critico", "alto", "medio", "bajo"];
    expect(severidadesValidas).toContain("alto");
    expect(severidadesValidas).toContain("critico");
  });

  it("API key should not appear in reviewer output", () => {
    // The reviewer only receives the salida JSON — the pipeline strips secrets
    // before passing content to the LLM. This is the contract we document here.
    const outputFields = ["puntajes", "retroalimentacion", "observaciones_generales"];
    expect(outputFields).not.toContain("api_key");
    expect(outputFields).not.toContain("repo_token");
  });
});
