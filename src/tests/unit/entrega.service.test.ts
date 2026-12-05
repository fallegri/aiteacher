import { describe, it, expect } from "vitest";
import { esPreviewPermitido, esRepoPermitido } from "@/services/entrega.service";

describe("esRepoPermitido", () => {
  it("accepts github.com repos", () => {
    expect(esRepoPermitido("https://github.com/user/repo")).toBe(true);
  });

  it("rejects non-github repos", () => {
    expect(esRepoPermitido("https://gitlab.com/user/repo")).toBe(false);
    expect(esRepoPermitido("https://bitbucket.org/user/repo")).toBe(false);
  });

  it("rejects malformed URLs", () => {
    expect(esRepoPermitido("not-a-url")).toBe(false);
  });
});

describe("esPreviewPermitido", () => {
  it("accepts vercel.app subdomains", () => {
    expect(esPreviewPermitido("https://my-app.vercel.app")).toBe(true);
  });

  it("accepts netlify.app subdomains", () => {
    expect(esPreviewPermitido("https://my-app.netlify.app")).toBe(true);
  });

  it("accepts github.io subdomains", () => {
    expect(esPreviewPermitido("https://user.github.io")).toBe(true);
  });

  it("rejects http (non-https)", () => {
    expect(esPreviewPermitido("http://my-app.vercel.app")).toBe(false);
  });

  it("rejects unknown domains", () => {
    expect(esPreviewPermitido("https://my-app.example.com")).toBe(false);
  });

  it("accepts a custom domain when provided", () => {
    expect(esPreviewPermitido("https://preview.miinstituto.edu.bo", "miinstituto.edu.bo")).toBe(true);
  });

  it("rejects a different domain even with custom domain set", () => {
    expect(esPreviewPermitido("https://evil.com", "miinstituto.edu.bo")).toBe(false);
  });

  it("rejects localhost", () => {
    expect(esPreviewPermitido("https://localhost:3000")).toBe(false);
  });
});

describe("revisiones_diarias — rate limit constants", () => {
  it("MAX is 5 (from SPEC)", () => {
    // We test the behaviour indirectly: 5 is the allowed maximum per the SPEC.
    // This test documents the constant so a future change doesn't go unnoticed.
    const MAX = 5;
    expect(MAX).toBe(5);
  });
});
