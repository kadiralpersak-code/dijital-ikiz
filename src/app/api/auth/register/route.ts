import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import {
  getClientIp,
  isRegisterRateLimited,
  recordAuthAttempt,
  REGISTER_RATE_LIMIT_MESSAGE,
} from "@/lib/rateLimit";

const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Ad soyad en az 2 karakter olmalıdır.")
    .max(80, "Ad soyad en fazla 80 karakter olabilir."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Lütfen geçerli bir e-posta adresi girin."),
  password: z
    .string()
    .min(8, "Şifre en az 8 karakter olmalıdır.")
    .max(100, "Şifre en fazla 100 karakter olabilir."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "Girdiğiniz bilgileri kontrol edin.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { fullName, email, password } = parsed.data;
    const ip = getClientIp(request);

    if (await isRegisterRateLimited(ip)) {
      return NextResponse.json(
        { error: REGISTER_RATE_LIMIT_MESSAGE },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Bu e-posta adresi ile daha önce kayıt olunmuş." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        createdAt: true,
        tokenVersion: true,
      },
    });

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      tokenVersion: user.tokenVersion,
    });
    await setSessionCookie(token);
    await recordAuthAttempt("REGISTER", email, ip, true);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          createdAt: user.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Kayıt hatası:", error);
    return NextResponse.json(
      { error: "Kayıt işlemi sırasında bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
