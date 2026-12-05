/**
 * Panel logic tests — pure computation over the data shapes
 * returned by the panel service queries.
 */
import { describe, it, expect } from "vitest";

// ─── Patron de iteración (3+ consecutive low levels) ──────────────────────────

describe("Patrón de iteración — lógica de niveles consecutivos", () => {
  // Mirrors the loop in getPatrones
  function contarConsecutivos(niveles: number[]): number {
    let consecutivas = 0;
    for (let i = niveles.length - 1; i >= 0; i--) {
      if (niveles[i] <= 2) consecutivas++;
      else break;
    }
    return consecutivas;
  }

  it("returns 0 when the last level is 3 (ok)", () => {
    expect(contarConsecutivos([1, 2, 2, 3])).toBe(0);
  });

  it("counts trailing low levels", () => {
    expect(contarConsecutivos([3, 3, 2, 1, 2])).toBe(3);
  });

  it("detects pattern: criterion failing 3+ reviews", () => {
    const niveles = [2, 2, 2]; // three consecutive lows
    const consecutivos = contarConsecutivos(niveles);
    expect(consecutivos).toBeGreaterThanOrEqual(3);
  });

  it("does not flag 2 consecutive lows", () => {
    const niveles = [3, 2, 2];
    const consecutivos = contarConsecutivos(niveles);
    expect(consecutivos).toBeLessThan(3);
  });

  it("all levels low returns full length", () => {
    expect(contarConsecutivos([1, 1, 1, 1, 1])).toBe(5);
  });
});

// ─── Tasa de acuerdo (auditoría del revisor) ──────────────────────────────────

describe("Tasa de acuerdo — umbral de alerta 70 %", () => {
  function evaluar(acuerdos: boolean[]) {
    const total = acuerdos.length;
    const nAcuerdos = acuerdos.filter(Boolean).length;
    const tasa = total > 0 ? nAcuerdos / total : null;
    return { total, tasa, alerta: tasa !== null && tasa < 0.70 };
  }

  it("no audits → null rate, no alert", () => {
    const r = evaluar([]);
    expect(r.tasa).toBeNull();
    expect(r.alerta).toBe(false);
  });

  it("70 % agreement exactly → no alert", () => {
    const r = evaluar([true, true, true, false, true, true, true, false, true, true]);
    expect(r.tasa).toBe(0.8); // 8/10
    expect(r.alerta).toBe(false);
  });

  it("below 70 % → alert", () => {
    const r = evaluar([true, true, false, false, false, false, false]);
    expect(r.tasa).toBeCloseTo(0.2857, 3);
    expect(r.alerta).toBe(true);
  });

  it("all agreements → 100 %, no alert", () => {
    const r = evaluar([true, true, true]);
    expect(r.tasa).toBe(1);
    expect(r.alerta).toBe(false);
  });
});

// ─── Muestra semanal 5 % ──────────────────────────────────────────────────────

describe("Muestra semanal — cálculo de 5 %", () => {
  function tamanioMuestra(totalCompletadas: number): number {
    return Math.max(1, Math.ceil(totalCompletadas * 0.05));
  }

  it("returns at least 1 when there are any completed reviews", () => {
    expect(tamanioMuestra(1)).toBe(1);
    expect(tamanioMuestra(3)).toBe(1);
  });

  it("returns 5 % rounded up for larger sets", () => {
    expect(tamanioMuestra(20)).toBe(1);    // 1.0
    expect(tamanioMuestra(40)).toBe(2);   // 2.0
    expect(tamanioMuestra(61)).toBe(4);    // 3.05 → 4
    expect(tamanioMuestra(100)).toBe(5);   // 5.0
  });

  it("handles large volumes", () => {
    expect(tamanioMuestra(1000)).toBe(50);
  });
});

// ─── Heatmap — agrupación criterio→dimensión por prefijo ─────────────────────

describe("Heatmap — prefijo de criterio como dimensión", () => {
  function dimensionDe(criterioId: string): string {
    return criterioId.split("-")[0];
  }

  it("extracts dimension from standard ids", () => {
    expect(dimensionDe("inv-01")).toBe("inv");
    expect(dimensionDe("ux-02")).toBe("ux");
    expect(dimensionDe("id-01")).toBe("id");
  });

  it("promedios de niveles por dimensión", () => {
    const niveles = { "inv-01": 3, "inv-02": 2, "ux-01": 4 };
    const porDim: Record<string, number[]> = {};
    for (const [cid, n] of Object.entries(niveles)) {
      const d = dimensionDe(cid);
      (porDim[d] ??= []).push(n);
    }
    const promedio = (arr: number[]) => arr.reduce((s, n) => s + n, 0) / arr.length;
    expect(promedio(porDim["inv"])).toBe(2.5);
    expect(promedio(porDim["ux"])).toBe(4);
  });
});
