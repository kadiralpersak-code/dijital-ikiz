import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

interface RouteContext {
  params: Promise<{ id: string; billId: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id, billId } = await context.params;
  const result = await prisma.energyBill.deleteMany({
    where: { id: billId, classroomId: id, userId: session.userId },
  });

  if (result.count === 0) {
    return NextResponse.json(
      { error: "Silinecek fatura bulunamadı." },
      { status: 404 }
    );
  }
  return NextResponse.json({ message: "Fatura silindi." });
}
