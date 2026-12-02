import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { SAMPLE_CLASSROOM_DATA } from "@/lib/constants";
import { toClassroomData } from "@/lib/classroomModel";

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
        ...toClassroomData({ ...SAMPLE_CLASSROOM_DATA, name: uniqueName }),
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
