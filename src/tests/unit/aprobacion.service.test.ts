import { describe, it, expect } from "vitest";
import type { Membresia } from "@/db/schema/membresias";

function buildMembresia(overrides: Partial<Membresia> = {}): Membresia {
  return {
    id: "mem-1",
    usuario_id: "user-1",
    institucion_id: "inst-1",
    rol: "estudiante",
    materia_id: "mat-1",
    estado: "pendiente_aprobacion",
    aprobada_por: null,
    motivo_rechazo: null,
    solicitudes_count: 1,
    fecha_aprobacion: null,
    creada_en: new Date(),
    actualizada_en: new Date(),
    ...overrides,
  };
}

describe("aprobacion — membership shape", () => {
  it("pending membership has estado pendiente_aprobacion", () => {
    const m = buildMembresia();
    expect(m.estado).toBe("pendiente_aprobacion");
  });

  it("rejected membership has motivo_rechazo", () => {
    const m = buildMembresia({ estado: "rechazado", motivo_rechazo: "Datos incorrectos" });
    expect(m.motivo_rechazo).toBeTruthy();
  });

  it("solicitudes_count defaults to 1", () => {
    const m = buildMembresia();
    expect(m.solicitudes_count).toBe(1);
  });
});
