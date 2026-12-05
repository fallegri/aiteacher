import { describe, it, expect } from "vitest";
import { hashToken, generateToken, hashPassword, verifyPassword } from "@/services/auth.service";

describe("auth.service — pure functions", () => {
  it("hashToken produces consistent output", () => {
    const t = "abc123";
    expect(hashToken(t)).toBe(hashToken(t));
  });

  it("hashToken output differs from input", () => {
    const t = generateToken();
    expect(hashToken(t)).not.toBe(t);
  });

  it("generateToken produces 64-char hex", () => {
    const t = generateToken();
    expect(t).toMatch(/^[0-9a-f]{64}$/);
  });

  it("hashPassword rejects passwords shorter than 12 chars", async () => {
    await expect(hashPassword("short")).rejects.toThrow("PASSWORD_TOO_SHORT");
  });

  it("hashPassword and verifyPassword roundtrip", async () => {
    const hash = await hashPassword("aValidPassword123!");
    expect(await verifyPassword("aValidPassword123!", hash)).toBe(true);
    expect(await verifyPassword("wrongPassword123!", hash)).toBe(false);
  });
});
