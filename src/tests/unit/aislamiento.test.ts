/**
 * Aislamiento entre instituciones — pruebas de lógica pura.
 *
 * These tests verify the authorization logic without hitting a real database.
 * They mock the DB calls and assert that the service layer enforces
 * institution scope correctly.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { hasRoleInInstitucion } from "@/lib/session";
import { materiaPertenece } from "@/services/institucion.service";

// ─── Mock drizzle db ─────────────────────────────────────────────────────────

vi.mock("@/db/client", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    transaction: vi.fn(),
  },
}));

import { db } from "@/db/client";

// Helper: makes db.select().from().where().limit() return a fixed value
function mockSelect(rows: unknown[]) {
  const chain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(rows),
    innerJoin: vi.fn().mockReturnThis(),
    // Drizzle's select query is itself a thenable (Promise-like)
    // when no .limit() is called — we need to make the chain awaitable too
    then: (resolve: (v: unknown) => void) => resolve(rows),
  };
  (db.select as ReturnType<typeof vi.fn>).mockReturnValue(chain);
  return chain;
}

// ─── hasRoleInInstitucion ────────────────────────────────────────────────────

describe("hasRoleInInstitucion", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns true when user has the role in the institution", async () => {
    mockSelect([
      { rol: "admin", institucion_id: "inst-A", materia_id: null },
    ]);
    expect(await hasRoleInInstitucion("user-1", "admin", "inst-A")).toBe(true);
  });

  it("returns false when user has the role but in a different institution", async () => {
    mockSelect([
      { rol: "admin", institucion_id: "inst-B", materia_id: null },
    ]);
    expect(await hasRoleInInstitucion("user-1", "admin", "inst-A")).toBe(false);
  });

  it("returns true for super_admin regardless of institution_id", async () => {
    mockSelect([
      { rol: "super_admin", institucion_id: null, materia_id: null },
    ]);
    expect(await hasRoleInInstitucion("user-1", "super_admin")).toBe(true);
  });

  it("returns false when user has no active memberships", async () => {
    mockSelect([]);
    expect(await hasRoleInInstitucion("user-1", "admin", "inst-A")).toBe(false);
  });

  it("does not leak: role in inst-A does not grant access to inst-B", async () => {
    mockSelect([
      { rol: "admin", institucion_id: "inst-A", materia_id: null },
    ]);
    const accessB = await hasRoleInInstitucion("user-1", "admin", "inst-B");
    expect(accessB).toBe(false);
  });
});

// ─── materiaPertenece ────────────────────────────────────────────────────────

describe("materiaPertenece", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns true when materia belongs to the institution", async () => {
    mockSelect([{ id: "mat-1", institucion_id: "inst-A" }]);
    expect(await materiaPertenece("mat-1", "inst-A")).toBe(true);
  });

  it("returns false when materia belongs to a different institution", async () => {
    mockSelect([]); // getMateria returns null
    expect(await materiaPertenece("mat-1", "inst-B")).toBe(false);
  });

  it("returns false for a non-existent materia", async () => {
    mockSelect([]);
    expect(await materiaPertenece("mat-xyz", "inst-A")).toBe(false);
  });
});
