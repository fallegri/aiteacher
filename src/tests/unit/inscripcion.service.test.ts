import { describe, it, expect } from "vitest";
import { generateCodigoInscripcion } from "@/services/inscripcion.service";

describe("inscripcion — generateCodigoInscripcion", () => {
  it("produces a 6-char uppercase hex string", () => {
    const code = generateCodigoInscripcion();
    expect(code).toMatch(/^[0-9A-F]{6}$/);
  });

  it("produces different codes on successive calls", () => {
    const codes = new Set(Array.from({ length: 20 }, generateCodigoInscripcion));
    expect(codes.size).toBeGreaterThan(15);
  });
});
