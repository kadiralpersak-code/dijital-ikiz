import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { unauthorizedResponse } from "@/lib/apiHelpers";
import { SAMPLE_CLASSROOM_DATA } from "@/lib/constants";
import { resolveClassroomLocation, toClassroomData } from "@/lib/classroomModel";

export async function POST() {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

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
        ...(await resolveClassroomLocation(SAMPLE_CLASSROOM_DATA)),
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
