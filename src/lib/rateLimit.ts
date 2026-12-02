import { prisma } from "./prisma";

export const AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 dakika
export const LOGIN_MAX_FAILURES_PER_EMAIL = 5;
export const LOGIN_MAX_FAILURES_PER_IP = 20;
export const REGISTER_WINDOW_MS = 60 * 60 * 1000; // 1 saat
export const REGISTER_MAX_PER_IP = 5;
const ATTEMPT_RETENTION_MS = 24 * 60 * 60 * 1000;

export type AuthAttemptKind = "LOGIN" | "REGISTER";

export const LOGIN_RATE_LIMIT_MESSAGE =
  "Çok fazla başarısız giriş denemesi yapıldı. Lütfen 15 dakika sonra tekrar deneyin.";
export const REGISTER_RATE_LIMIT_MESSAGE =
  "Bu ağdan kısa sürede çok fazla kayıt yapıldı. Lütfen bir saat sonra tekrar deneyin.";

/** Vercel'in eklediği x-forwarded-for başlığından istemci IP'sini okur. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "bilinmiyor";
}

export async function recordAuthAttempt(
  kind: AuthAttemptKind,
  identifier: string,
  ip: string,
  success: boolean
): Promise<void> {
  const now = Date.now();
  await prisma.$transaction([
    prisma.authAttempt.create({ data: { kind, identifier, ip, success } }),
    // Eski kayıtları temizle; tablo küçük kalsın
    prisma.authAttempt.deleteMany({
      where: { createdAt: { lt: new Date(now - ATTEMPT_RETENTION_MS) } },
    }),
  ]);
}

/**
 * Son 15 dakikada (ve son başarılı girişten sonra) bu e-posta için 5, bu IP için
 * 20 başarısız deneme varsa girişi engeller.
 */
export async function isLoginRateLimited(email: string, ip: string): Promise<boolean> {
  const windowStart = new Date(Date.now() - AUTH_WINDOW_MS);

  const lastSuccess = await prisma.authAttempt.findFirst({
    where: { kind: "LOGIN", identifier: email, success: true, createdAt: { gte: windowStart } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  const emailSince = lastSuccess?.createdAt ?? windowStart;

  const [emailFailures, ipFailures] = await Promise.all([
    prisma.authAttempt.count({
      where: { kind: "LOGIN", identifier: email, success: false, createdAt: { gt: emailSince } },
    }),
    prisma.authAttempt.count({
      where: { kind: "LOGIN", ip, success: false, createdAt: { gte: windowStart } },
    }),
  ]);

  return (
    emailFailures >= LOGIN_MAX_FAILURES_PER_EMAIL || ipFailures >= LOGIN_MAX_FAILURES_PER_IP
  );
}

/** Aynı IP'den son bir saatte 5'ten fazla hesap açılmasını engeller. */
export async function isRegisterRateLimited(ip: string): Promise<boolean> {
  const count = await prisma.authAttempt.count({
    where: {
      kind: "REGISTER",
      ip,
      success: true,
      createdAt: { gte: new Date(Date.now() - REGISTER_WINDOW_MS) },
    },
  });
  return count >= REGISTER_MAX_PER_IP;
}
