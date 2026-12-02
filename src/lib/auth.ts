import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { cache } from "react";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "ekosinif_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 gün

export interface SessionPayload {
  userId: string;
  email: string;
  fullName: string;
  /** Kullanıcının tokenVersion değeri; çıkışta artırılır */
  tokenVersion: number;
}

/**
 * Kullanıcı bulunamadığında da bcrypt karşılaştırması yapmak için sahte hash.
 * Böylece yanıt süresinden e-posta adresinin kayıtlı olup olmadığı anlaşılamaz.
 */
const DUMMY_PASSWORD_HASH =
  "$2b$12$KP5s4mBeIubfzyowUF2oH.RiX04JYZAVTWq3BBS69GLL9peF3vCcS";

function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET ortam değişkeni tanımlı değil veya en az 32 karakter uzunluğunda olmalıdır."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 12);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string | null
): Promise<boolean> {
  const matches = await bcrypt.compare(
    plainPassword,
    passwordHash ?? DUMMY_PASSWORD_HASH
  );
  return passwordHash !== null && matches;
}

export async function createSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({
    email: payload.email,
    fullName: payload.fullName,
    ver: payload.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getAuthSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.fullName !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.sub,
      email: payload.email,
      fullName: payload.fullName,
      // Bu özellikten önce verilen çerezlerde "ver" yoktur; 0 kabul edilir
      tokenVersion: typeof payload.ver === "number" ? payload.ver : 0,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Çerezdeki oturumu doğrular ve veritabanıyla karşılaştırır: kullanıcı silinmişse
 * veya çıkış yapılarak tokenVersion artırılmışsa oturum geçersizdir.
 * Aynı istek içinde tekrar çağrıldığında sonuç önbellekten gelir.
 */
export const getCurrentSession = cache(
  async (): Promise<SessionPayload | null> => {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { email: true, fullName: true, tokenVersion: true },
    });
    if (!user || user.tokenVersion !== payload.tokenVersion) return null;

    return {
      userId: payload.userId,
      email: user.email,
      fullName: user.fullName,
      tokenVersion: user.tokenVersion,
    };
  }
);

/** Kullanıcının tüm cihazlardaki oturumlarını geçersiz kılar. */
export async function revokeAllSessions(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
}
