import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "../safeRedirect";
import { isValidUuid } from "../apiHelpers";
import { getClientIp } from "../rateLimit";
import { hashPassword, verifyPassword } from "../auth";

describe("güvenlik yardımcıları", () => {
  it("giriş sonrası yalnızca site içi yollara yönlendirir", () => {
    expect(safeRedirectPath("/simulasyon")).toBe("/simulasyon");
    expect(safeRedirectPath("/siniflar/abc?x=1")).toBe("/siniflar/abc?x=1");
    expect(safeRedirectPath(null)).toBe("/panel");
    expect(safeRedirectPath("https://kotu.site")).toBe("/panel");
    expect(safeRedirectPath("//kotu.site")).toBe("/panel");
    expect(safeRedirectPath("/\\kotu.site")).toBe("/panel");
  });

  it("UUID biçimini doğrular", () => {
    expect(isValidUuid("6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b")).toBe(true);
    expect(isValidUuid("abc")).toBe(false);
    expect(isValidUuid("6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b' OR 1=1")).toBe(false);
  });

  it("istemci IP'sini x-forwarded-for başlığının ilk değerinden okur", () => {
    const req = new Request("http://localhost", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    });
    expect(getClientIp(req)).toBe("203.0.113.7");
    expect(getClientIp(new Request("http://localhost"))).toBe("bilinmiyor");
  });

  it("şifre doğrulaması doğru şifreyi kabul eder, kullanıcı yoksa reddeder", async () => {
    const hash = await hashPassword("gizli-sifre-123");
    expect(await verifyPassword("gizli-sifre-123", hash)).toBe(true);
    expect(await verifyPassword("yanlis-sifre", hash)).toBe(false);
    expect(await verifyPassword("gizli-sifre-123", null)).toBe(false);
  }, 20000);
});
