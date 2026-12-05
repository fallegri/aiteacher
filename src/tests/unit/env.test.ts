import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { z } from "zod";

// We test the schema directly to avoid side effects from module-level validation
const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(16),
  NEXTAUTH_URL: z.string().url(),
  ENCRYPTION_KEY: z.string().length(64),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const validEnv = {
  DATABASE_URL: "postgresql://user:pass@host/db",
  NEXTAUTH_SECRET: "a-secret-that-is-long-enough",
  NEXTAUTH_URL: "http://localhost:3000",
  ENCRYPTION_KEY: "0".repeat(64),
  NODE_ENV: "test" as const,
};

describe("env schema validation", () => {
  it("accepts a valid environment", () => {
    const result = envSchema.safeParse(validEnv);
    expect(result.success).toBe(true);
  });

  it("rejects a short NEXTAUTH_SECRET", () => {
    const result = envSchema.safeParse({ ...validEnv, NEXTAUTH_SECRET: "short" });
    expect(result.success).toBe(false);
  });

  it("rejects an ENCRYPTION_KEY that is not 64 chars", () => {
    const result = envSchema.safeParse({ ...validEnv, ENCRYPTION_KEY: "abc" });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid DATABASE_URL", () => {
    const result = envSchema.safeParse({ ...validEnv, DATABASE_URL: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("defaults NODE_ENV to development when missing", () => {
    const { NODE_ENV: _, ...rest } = validEnv;
    const result = envSchema.safeParse(rest);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.NODE_ENV).toBe("development");
  });
});
