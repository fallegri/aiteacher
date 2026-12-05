import { describe, it, expect, beforeAll } from "vitest";
import { encrypt, decrypt } from "@/lib/crypto";

beforeAll(() => {
  process.env.ENCRYPTION_KEY =
    "0000000000000000000000000000000000000000000000000000000000000000";
});

describe("crypto — encrypt / decrypt", () => {
  it("roundtrips a plain string", () => {
    const original = "sk-ant-api-test-key-12345";
    const encrypted = encrypt(original);
    expect(encrypted).not.toBe(original);
    expect(decrypt(encrypted)).toBe(original);
  });

  it("produces different ciphertexts for the same plaintext", () => {
    const a = encrypt("same");
    const b = encrypt("same");
    expect(a).not.toBe(b); // different IVs
  });

  it("throws if ENCRYPTION_KEY is wrong length", () => {
    const original = process.env.ENCRYPTION_KEY;
    process.env.ENCRYPTION_KEY = "tooshort";
    expect(() => encrypt("test")).toThrow("ENCRYPTION_KEY");
    process.env.ENCRYPTION_KEY = original;
  });

  it("throws if ciphertext is tampered", () => {
    const enc = encrypt("secret");
    const tampered = enc.slice(0, -4) + "XXXX";
    expect(() => decrypt(tampered)).toThrow();
  });
});
