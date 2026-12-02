import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { isValidUuid, notFoundResponse, unauthorizedResponse } from "@/lib/apiHelpers";
import { energyBillSchema } from "@/lib/validation";
import { computeActualTotalKwh } from "@/lib/classroomModel";
import { HEATING_STYLE_LABELS } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function findOwnedClassroom(id: string, userId: string) {
  return prisma.classroom.findFirst({
    where: { id, userId },
    select: { id: true, heatingStyle: true },
  });
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

  const { id } = await context.params;
  if (!isValidUuid(id)) return notFoundResponse("Kayıt bulunamadı.");
  const classroom = await findOwnedClassroom(id, session.userId);
  if (!classroom) {
    return NextResponse.json(
      { error: "Sınıf bulunamadı veya erişim yetkiniz yok." },
      { status: 404 }
    );
  }

  const bills = await prisma.energyBill.findMany({
    where: { classroomId: classroom.id },
    orderBy: [{ year: "asc" }, { month: "asc" }],
  });
  return NextResponse.json({ bills });
}

/** Aynı ay için tekrar gönderilirse mevcut fatura güncellenir. */
export async function POST(request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

  const { id } = await context.params;
  if (!isValidUuid(id)) return notFoundResponse("Kayıt bulunamadı.");
  const classroom = await findOwnedClassroom(id, session.userId);
  if (!classroom) {
    return NextResponse.json(
      { error: "Sınıf bulunamadı veya erişim yetkiniz yok." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const parsed = energyBillSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "Fatura bilgilerini kontrol edin.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { year, month, electricKwh } = parsed.data;
    const fuelAmount = HEATING_STYLE_LABELS[classroom.heatingStyle].fuel
      ? parsed.data.fuelAmount
      : 0;
    const totalKwh = computeActualTotalKwh(
      classroom.heatingStyle,
      electricKwh,
      fuelAmount
    );

    const bill = await prisma.energyBill.upsert({
      where: {
        classroomId_year_month: { classroomId: classroom.id, year, month },
      },
      create: {
        userId: session.userId,
        classroomId: classroom.id,
        year,
        month,
        electricKwh,
        fuelAmount,
        totalKwh,
      },
      update: { electricKwh, fuelAmount, totalKwh },
    });

    return NextResponse.json({ bill }, { status: 201 });
  } catch (error) {
    console.error("Fatura kaydetme hatası:", error);
    return NextResponse.json(
      { error: "Fatura kaydedilirken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
