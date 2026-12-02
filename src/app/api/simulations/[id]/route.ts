import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

interface RouteContext {
  params: Promise<{ id: string }>;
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
  const existing = await prisma.simulation.findFirst({
    where: { id, userId: session.userId },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Silinecek simülasyon bulunamadı." },
      { status: 404 }
    );
  }

  // NOT: usage_logs tablosuna dokunulmaz — kota hakkı iade edilmez.
  await prisma.simulation.delete({ where: { id: existing.id } });

  return NextResponse.json({
    message: "Simülasyon kaydı silindi (günlük kullanım kotası değişmedi).",
  });
}
