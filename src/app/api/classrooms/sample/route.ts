import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { SAMPLE_CLASSROOM_DATA } from "@/lib/constants";

export async function POST() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

  try {
    const existingCount = await prisma.classroom.count({
      where: {
        userId: session.userId,
        name: { startsWith: SAMPLE_CLASSROOM_DATA.name },
      },
    });

    const uniqueName =
      existingCount === 0
        ? SAMPLE_CLASSROOM_DATA.name
        : `${SAMPLE_CLASSROOM_DATA.name} (${existingCount + 1})`;

    const classroom = await prisma.classroom.create({
      data: {
        userId: session.userId,
        name: uniqueName,
        areaM2: SAMPLE_CLASSROOM_DATA.areaM2,
        ceilingHeightM: SAMPLE_CLASSROOM_DATA.ceilingHeightM,
        windowCount: SAMPLE_CLASSROOM_DATA.windowCount,
        singleWindowAreaM2: SAMPLE_CLASSROOM_DATA.singleWindowAreaM2,
        windowType: SAMPLE_CLASSROOM_DATA.windowType,
        heatingStyle: SAMPLE_CLASSROOM_DATA.heatingStyle,
        lampCount: SAMPLE_CLASSROOM_DATA.lampCount,
        lampType: SAMPLE_CLASSROOM_DATA.lampType,
        lampDailyHours: SAMPLE_CLASSROOM_DATA.lampDailyHours,
        digitalDevices:
          SAMPLE_CLASSROOM_DATA.digitalDevices as unknown as Prisma.InputJsonValue,
        actualMonthlyEnergyKwh: SAMPLE_CLASSROOM_DATA.actualMonthlyEnergyKwh,
      },
    });

    return NextResponse.json({ classroom }, { status: 201 });
  } catch (error) {
    console.error("Örnek sınıf oluşturma hatası:", error);
    return NextResponse.json(
      { error: "Örnek sınıf oluşturulurken bir hata oluştu." },
      { status: 500 }
    );
  }
}
