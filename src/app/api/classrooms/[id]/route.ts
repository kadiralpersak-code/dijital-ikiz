import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { isValidUuid, notFoundResponse, unauthorizedResponse } from "@/lib/apiHelpers";
import { classroomSchema } from "@/lib/validation";
import { resolveClassroomLocation, toClassroomData } from "@/lib/classroomModel";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

  const { id } = await context.params;
  if (!isValidUuid(id)) return notFoundResponse("Kayıt bulunamadı.");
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
  if (!session) return unauthorizedResponse();

  const { id } = await context.params;
  if (!isValidUuid(id)) return notFoundResponse("Kayıt bulunamadı.");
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

    const classroom = await prisma.classroom.update({
      where: { id: existing.id },
      data: {
        ...toClassroomData(parsed.data),
        ...(await resolveClassroomLocation(parsed.data, existing)),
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
  if (!session) return unauthorizedResponse();

  const { id } = await context.params;
  if (!isValidUuid(id)) return notFoundResponse("Kayıt bulunamadı.");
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
