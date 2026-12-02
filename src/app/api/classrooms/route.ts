import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { classroomSchema } from "@/lib/validation";
import { toClassroomData } from "@/lib/classroomModel";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

  const classrooms = await prisma.classroom.findMany({
    where: { userId: session.userId },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { simulations: true },
      },
    },
  });

  return NextResponse.json({ classrooms });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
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

    const classroom = await prisma.classroom.create({
      data: { userId: session.userId, ...toClassroomData(parsed.data) },
    });

    return NextResponse.json({ classroom }, { status: 201 });
  } catch (error) {
    console.error("Sınıf oluşturma hatası:", error);
    return NextResponse.json(
      { error: "Sınıf kaydedilirken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
