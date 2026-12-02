import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import {
  getClientIp,
  isLoginRateLimited,
  LOGIN_RATE_LIMIT_MESSAGE,
  recordAuthAttempt,
} from "@/lib/rateLimit";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Lütfen geçerli bir e-posta adresi girin."),
  password: z
    .string()
    .min(1, "Lütfen şifrenizi girin.")
    .max(100, "Şifre en fazla 100 karakter olabilir."),
});

const INVALID_CREDENTIALS = "E-posta adresi veya şifre hatalı.";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "Girdiğiniz bilgileri kontrol edin.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const ip = getClientIp(request);

    // Kaba kuvvet koruması: 15 dakikada e-posta başına 5, IP başına 20 hatalı deneme
    if (await isLoginRateLimited(email, ip)) {
      return NextResponse.json(
        { error: LOGIN_RATE_LIMIT_MESSAGE },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    // Kullanıcı yoksa da bcrypt çalışır; yanıt süresi e-postanın varlığını ele vermez
    const valid = await verifyPassword(password, user?.passwordHash ?? null);
    await recordAuthAttempt("LOGIN", email, ip, Boolean(user && valid));

    if (!user || !valid) {
      return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      tokenVersion: user.tokenVersion,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Giriş hatası:", error);
    return NextResponse.json(
      { error: "Giriş işlemi sırasında bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
