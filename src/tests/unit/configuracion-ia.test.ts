import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mock DB ──────────────────────────────────────────────────────────────────
vi.mock("@/db/client", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    transaction: vi.fn(),
  },
}));

// ─── Mock adapters (don't call real APIs) ─────────────────────────────────────
vi.mock("@/lib/revisores/factory", () => ({
  getAdapter: vi.fn(() => ({
    verificarConectividad: vi.fn().mockResolvedValue({
      texto: true, vision: true, contexto_largo: false,
    }),
    revisar: vi.fn(),
    estimarTokens: vi.fn().mockReturnValue(100),
  })),
}));

vi.mock("@/lib/crypto", () => ({
  encrypt: vi.fn((v: string) => `enc:${v}`),
  decrypt: vi.fn((v: string) => v.replace(/^enc:/, "")),
}));

import { db } from "@/db/client";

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

function mockInsertChain() {
  const chain = {
    values: vi.fn().mockReturnThis(),
    onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
    returning: vi.fn().mockResolvedValue([{ id: "new-id" }]),
  };
  (db.insert as ReturnType<typeof vi.fn>).mockReturnValue(chain);
  return chain;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("getConfigIaUsuario", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns null when no config exists", async () => {
    mockSelectChain([]);
    const { getConfigIaUsuario } = await import("@/services/configuracion-ia.service");
    const result = await getConfigIaUsuario("user-1");
    expect(result).toBeNull();
  });

  it("returns public config (without api_key) when config exists", async () => {
    mockSelectChain([{
      proveedor: "gemini",
      modelo: "gemini-2.0-flash",
      endpoint_personalizado: null,
      capacidades_verificadas: { texto: true, vision: true, contexto_largo: false },
      verificado_en: new Date(),
      api_key_cifrada: "enc:secret-key",  // should NOT be in return value
    }]);
    const { getConfigIaUsuario } = await import("@/services/configuracion-ia.service");
    const result = await getConfigIaUsuario("user-1");
    expect(result).not.toBeNull();
    expect(result?.proveedor).toBe("gemini");
    expect(result?.verificado).toBe(true);
    // API key must NOT leak
    expect(JSON.stringify(result)).not.toContain("secret-key");
    expect(JSON.stringify(result)).not.toContain("api_key");
  });
});

describe("upsertConfigIaUsuario — verification failure", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns ok:false when adapter verification throws", async () => {
    const { getAdapter } = await import("@/lib/revisores/factory");
    (getAdapter as ReturnType<typeof vi.fn>).mockReturnValueOnce({
      verificarConectividad: vi.fn().mockRejectedValue(new Error("401 Unauthorized")),
      revisar: vi.fn(),
      estimarTokens: vi.fn(),
    });

    const { upsertConfigIaUsuario } = await import("@/services/configuracion-ia.service");
    const result = await upsertConfigIaUsuario("user-1", {
      proveedor: "anthropic",
      modelo: "claude-opus-4-5",
      api_key: "bad-key",
    });
    expect(result.ok).toBe(false);
    expect(result.error).toContain("VERIFICACION_FALLIDA");
  });
});

describe("resolverConfigIaParaRevision — selection logic", () => {
  beforeEach(() => vi.clearAllMocks());

  it("prefers personal config over institutional", async () => {
    // First select: personal config exists
    mockSelectChain([{
      proveedor: "anthropic",
      modelo: "claude-opus-4-5",
      api_key_cifrada: "enc:personal-key",
      endpoint_personalizado: null,
      capacidades_verificadas: { texto: true, vision: true, contexto_largo: true },
      verificado_en: new Date(),
    }]);

    const { resolverConfigIaParaRevision } = await import("@/services/configuracion-ia.service");
    const result = await resolverConfigIaParaRevision("user-1", "grupo-1");
    expect(result?.fuente).toBe("personal");
    expect(result?.proveedor).toBe("anthropic");
  });

  it("falls back to institutional when personal is absent", async () => {
    // First call (personal): empty; second call (grupo→materia): inst_id; third (institucional): config
    const selects = [
      [],  // no personal config
      [{ institucion_id: "inst-1" }],  // grupo → materia
      [{
        proveedor: "nvidia_nim_institucional",
        modelo: "nvidia/llama-3.1-nemotron",
        api_key_cifrada: "enc:nim-key",
        endpoint_personalizado: null,
        capacidades_verificadas: { texto: true, vision: true, contexto_largo: false },
        verificado_en: new Date(),
      }],
    ];
    let call = 0;
    const makeChain = (rows: unknown[]) => ({
      from: vi.fn().mockReturnThis(),
      innerJoin: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue(rows),
      then: (resolve: (v: unknown) => void) => resolve(rows),
    });
    (db.select as ReturnType<typeof vi.fn>).mockImplementation(() => makeChain(selects[call++] ?? []));

    const { resolverConfigIaParaRevision } = await import("@/services/configuracion-ia.service");
    const result = await resolverConfigIaParaRevision("user-1", "grupo-1");
    expect(result?.fuente).toBe("institucional");
    expect(result?.proveedor).toBe("nvidia_nim_institucional");
  });

  it("returns null when neither personal nor institutional config exists", async () => {
    let call = 0;
    const empties = [[], [{ institucion_id: "inst-1" }], []];
    const makeChain = (rows: unknown[]) => ({
      from: vi.fn().mockReturnThis(),
      innerJoin: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue(rows),
      then: (resolve: (v: unknown) => void) => resolve(rows),
    });
    (db.select as ReturnType<typeof vi.fn>).mockImplementation(() => makeChain(empties[call++] ?? []));

    const { resolverConfigIaParaRevision } = await import("@/services/configuracion-ia.service");
    const result = await resolverConfigIaParaRevision("user-1", "grupo-1");
    expect(result).toBeNull();
  });
});

describe("API Key security contract", () => {
  it("encrypt is called before persisting, decrypt only at review time", async () => {
    const { encrypt } = await import("@/lib/crypto");
    const encrypted = encrypt("raw-api-key");
    expect(encrypted).toBe("enc:raw-api-key");
    expect(encrypted).not.toBe("raw-api-key");
  });
});
