import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/db/client", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    transaction: vi.fn(),
  },
}));

import { db } from "@/db/client";
import { esMiembro, esJefe } from "@/services/grupo.service";

function mockSelectChain(rows: unknown[]) {
  const chain = {
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(rows),
    then: (resolve: (v: unknown) => void) => resolve(rows),
  };
  (db.select as ReturnType<typeof vi.fn>).mockReturnValue(chain);
  return chain;
}

describe("esMiembro", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns false when user has no active memberships", async () => {
    mockSelectChain([]);
    expect(await esMiembro("user-1", "grupo-1")).toBe(false);
  });

  it("returns false when active membership is not in the group", async () => {
    // First call: returns memberships; second call: no group_miembro record
    const chain = {
      from: vi.fn().mockReturnThis(),
      innerJoin: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn()
        .mockResolvedValueOnce([{ id: "mem-1" }]) // memberships
        .mockResolvedValueOnce([]),                // no group relation
      then: (resolve: (v: unknown) => void) => resolve([{ id: "mem-1" }]),
    };
    (db.select as ReturnType<typeof vi.fn>).mockReturnValue(chain);
    expect(await esMiembro("user-1", "grupo-1")).toBe(false);
  });
});

describe("esJefe", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns false when group has no jefe assigned", async () => {
    mockSelectChain([{ jefe_membresia_id: null }]);
    expect(await esJefe("user-1", "grupo-1")).toBe(false);
  });

  it("returns false when group not found", async () => {
    mockSelectChain([]);
    expect(await esJefe("user-1", "grupo-1")).toBe(false);
  });
});
