import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { classroomSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const classroom = await prisma.classroom.findFirst({
    where: { id, userId: session.userId },
  });

  if (!classroom) {
    return NextResponse.json(
      { error: "Sınıf bulunamadı veya erişim yetkiniz yok." },
      { status: 404 }
    );
  }

  return NextResponse.json({ classroom });
}

export async function PUT(request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.classroom.findFirst({
    where: { id, userId: session.userId },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Güncellenecek sınıf bulunamadı." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const parsed = classroomSchema.safeParse(body);

    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "Sınıf bilgilerini kontrol edin.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const data = parsed.data;
    const classroom = await prisma.classroom.update({
      where: { id: existing.id },
      data: {
        name: data.name,
        areaM2: data.areaM2,
        ceilingHeightM: data.ceilingHeightM,
        windowCount: data.windowCount,
        singleWindowAreaM2: data.singleWindowAreaM2,
        windowType: data.windowType,
        heatingStyle: data.heatingStyle,
        lampCount: data.lampCount,
        lampType: data.lampType,
        lampDailyHours: data.lampDailyHours,
        digitalDevices: data.digitalDevices as unknown as Prisma.InputJsonValue,
        actualMonthlyEnergyKwh: data.actualMonthlyEnergyKwh,
      },
    });

    return NextResponse.json({ classroom });
  } catch (error) {
    console.error("Sınıf güncelleme hatası:", error);
    return NextResponse.json(
      { error: "Sınıf güncellenirken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.classroom.findFirst({
    where: { id, userId: session.userId },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Silinecek sınıf bulunamadı." },
      { status: 404 }
    );
  }

  await prisma.classroom.delete({ where: { id: existing.id } });
  return NextResponse.json({ message: "Sınıf başarıyla silindi." });
}
