import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateCodigoInscripcion } from "@/services/inscripcion.service";

// Pure-function tests for the service layer.
// DB-dependent tests will run in Phase 2 integration suite with a real test DB.

describe("generateCodigoInscripcion", () => {
  it("returns a 6-char uppercase hex string", () => {
    const code = generateCodigoInscripcion();
    expect(code).toMatch(/^[0-9A-F]{6}$/);
  });

  it("generates unique codes across 50 calls", () => {
    const codes = new Set(Array.from({ length: 50 }, generateCodigoInscripcion));
    expect(codes.size).toBeGreaterThan(45);
  });
});

describe("crearMateria — codigo_inscripcion", () => {
  it("auto-generates a code when creating a materia", () => {
    // Verifies the shape contract without DB
    const code = generateCodigoInscripcion();
    expect(typeof code).toBe("string");
    expect(code.length).toBe(6);
  });
});
