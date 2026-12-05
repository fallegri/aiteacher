import { describe, it, expect } from "vitest";
import {
  validarPesos, validarCuestionario, validarRubrica,
  rubricaContenidoSchema,
} from "@/services/rubrica.service";
import type { RubricaContenido } from "@/services/rubrica.service";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

function buildRubricaValida(): RubricaContenido {
  return {
    umbral: 85,
    modelo: "web",
    dimensiones: [
      {
        id: "investigacion",
        nombre: "Investigación con cliente real",
        peso: 20,
        tipo: "semantica",
        criterios: [
          { id: "inv-01", descripcion: "Entrevistas", peso: 10 },
          { id: "inv-02", descripcion: "Distinción buyer/user", peso: 10 },
        ],
      },
      {
        id: "implementacion",
        nombre: "Implementación front end",
        peso: 80,
        tipo: "mixta",
        criterios: [
          { id: "imp-01", descripcion: "Linter", peso: 40 },
          { id: "imp-02", descripcion: "Estructura", peso: 40 },
        ],
      },
    ],
  };
}

function buildRubricaGraficaValida(): RubricaContenido {
  return {
    umbral: 85,
    modelo: "grafico",
    dimensiones: [
      {
        id: "identidad",
        nombre: "Sistema de identidad",
        peso: 100,
        tipo: "visual",
        criterios: [
          { id: "id-01", descripcion: "Logotipo", peso: 60 },
          { id: "id-02", descripcion: "Paleta", peso: 40 },
        ],
      },
    ],
    cuestionario: [
      { id: "p01", enunciado: "¿Qué valores guiaron las decisiones formales del logotipo?", criterio_vinculado: "id-01", palabras_minimas: 50, palabras_maximas: 300 },
      { id: "p02", enunciado: "¿Qué sistema tipográfico compone la identidad y por qué?", criterio_vinculado: "id-01", palabras_minimas: 50, palabras_maximas: 300 },
      { id: "p03", enunciado: "¿Qué restricciones de uso estableciste en la normativa?", criterio_vinculado: "id-02", palabras_minimas: 50, palabras_maximas: 300 },
    ],
  };
}

// ─── validarPesos ─────────────────────────────────────────────────────────────

describe("validarPesos", () => {
  it("accepts a rubric where dimensions sum 100 and criteria match", () => {
    const result = validarPesos(buildRubricaValida());
    expect(result.ok).toBe(true);
  });

  it("rejects when dimensions don't sum 100", () => {
    const r = buildRubricaValida();
    r.dimensiones[0].peso = 30; // now 30 + 80 = 110
    const result = validarPesos(r);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errores[0]).toContain("110");
  });

  it("rejects when criteria within a dimension don't match the dimension weight", () => {
    const r = buildRubricaValida();
    r.dimensiones[0].criterios[0].peso = 5; // now 5 + 10 = 15 ≠ 20
    const result = validarPesos(r);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errores.some((e) => e.includes("Investigación"))).toBe(true);
    }
  });

  it("accepts a single-dimension rubric of 100", () => {
    const r = buildRubricaGraficaValida();
    const result = validarPesos(r);
    expect(result.ok).toBe(true);
  });
});

// ─── validarCuestionario ──────────────────────────────────────────────────────

describe("validarCuestionario", () => {
  it("accepts a valid grafico rubric with 3 linked questions", () => {
    const result = validarCuestionario(buildRubricaGraficaValida());
    expect(result.ok).toBe(true);
  });

  it("skips questionnaire validation for web rubrics", () => {
    const result = validarCuestionario(buildRubricaValida());
    expect(result.ok).toBe(true);
  });

  it("rejects grafico rubric with fewer than 3 questions", () => {
    const r = buildRubricaGraficaValida();
    r.cuestionario = r.cuestionario!.slice(0, 2);
    const result = validarCuestionario(r);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errores[0]).toContain("al menos 3");
  });

  it("rejects grafico rubric with more than 10 questions", () => {
    const r = buildRubricaGraficaValida();
    r.cuestionario = Array.from({ length: 11 }, (_, i) => ({
      ...r.cuestionario![0],
      id: `p${String(i).padStart(2, "0")}`,
    }));
    const result = validarCuestionario(r);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errores[0]).toContain("Máximo 10");
  });

  it("rejects a question linked to a non-existent criterion", () => {
    const r = buildRubricaGraficaValida();
    r.cuestionario![0].criterio_vinculado = "no-existe";
    const result = validarCuestionario(r);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errores.some((e) => e.includes("no-existe"))).toBe(true);
    }
  });

  it("rejects palabras_maximas <= palabras_minimas", () => {
    const r = buildRubricaGraficaValida();
    r.cuestionario![0].palabras_minimas = 300;
    r.cuestionario![0].palabras_maximas = 50;
    const result = validarCuestionario(r);
    expect(result.ok).toBe(false);
  });

  it("enforces palabras_minimas >= 20 at schema level", () => {
    const r = buildRubricaGraficaValida();
    r.cuestionario![0].palabras_minimas = 10;
    const parsed = rubricaContenidoSchema.safeParse(r);
    expect(parsed.success).toBe(false);
  });
});

// ─── validarRubrica (composición) ──────────────────────────────────────────────

describe("validarRubrica", () => {
  it("runs both validations when weights pass but questionnaire fails", () => {
    const r = buildRubricaGraficaValida();
    r.cuestionario = r.cuestionario!.slice(0, 1); // < 3 questions
    const result = validarRubrica(r);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errores[0]).toContain("al menos 3");
  });

  it("short-circuits on weight errors (questionnaire not evaluated)", () => {
    const r = buildRubricaGraficaValida();
    r.dimensiones[0].criterios[0].peso = 50; // 50 + 40 = 90 ≠ 100
    const result = validarRubrica(r);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errores[0]).toContain("90");
  });
});

// ─── Schema Zod ───────────────────────────────────────────────────────────────

describe("rubricaContenidoSchema", () => {
  it("defaults umbral to 85 when absent", () => {
    const r = buildRubricaValida() as Record<string, unknown>;
    delete r.umbral;
    const parsed = rubricaContenidoSchema.safeParse(r);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.umbral).toBe(85);
  });

  it("requires at least one dimension", () => {
    const r = buildRubricaValida() as Record<string, unknown>;
    r.dimensiones = [];
    expect(rubricaContenidoSchema.safeParse(r).success).toBe(false);
  });

  it("accepts only valid tipo values", () => {
    const r = buildRubricaValida();
    (r.dimensiones[0] as unknown as { tipo: string }).tipo = "otro";
    const parsed = rubricaContenidoSchema.safeParse(r);
    expect(parsed.success).toBe(false);
  });
});
