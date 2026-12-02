import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { unauthorizedResponse } from "@/lib/apiHelpers";
import { simulationRequestSchema } from "@/lib/validation";
import { runWhatIfComparison } from "@/lib/energyEngine";
import { getModelParameters } from "@/lib/referenceStore";
import {
  consumeSimulationQuota,
  getUserSimulationQuota,
  QUOTA_EXCEEDED_MESSAGE,
  QuotaExceededError,
} from "@/lib/quota";
import { toClassroomSnapshot, toPhysicsInput } from "@/lib/classroomModel";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

  const [simulations, quota] = await Promise.all([
    prisma.simulation.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      include: {
        classroom: {
          select: { id: true, name: true },
        },
      },
      take: 30,
    }),
    getUserSimulationQuota(session.userId),
  ]);

  return NextResponse.json({ simulations, quota });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

  try {
    // 1. Sunucu tarafında kota kontrolü (usage_logs son 24 saat)
    const currentQuota = await getUserSimulationQuota(session.userId);
    if (currentQuota.isExceeded) {
      return NextResponse.json(
        {
          error: QUOTA_EXCEEDED_MESSAGE,
          quota: currentQuota,
        },
        { status: 429 }
      );
    }

    // 2. İstek gövdesini doğrula
    const body = await request.json();
    const parsed = simulationRequestSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "Simülasyon parametrelerini kontrol edin.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { classroomId, outdoorTempC, targetIndoorTempC, whatIf, prices } =
      parsed.data;

    // 3. Sınıf sahipliğini doğrula
    const classroom = await prisma.classroom.findFirst({
      where: { id: classroomId, userId: session.userId },
    });

    if (!classroom) {
      return NextResponse.json(
        { error: "Seçilen sınıf bulunamadı veya erişim yetkiniz yok." },
        { status: 404 }
      );
    }

    // 4. Deterministik fizik motoru ile hesapla
    const params = await getModelParameters();
    const comparison = runWhatIfComparison(
      toPhysicsInput(classroom, params),
      { outdoorTempC, targetIndoorTempC },
      whatIf,
      prices ?? {
        electricityTlPerKwh: params.prices.electricityTlPerKwh,
        fuelTlPerUnit: params.prices.fuelTlPerUnit[classroom.heatingStyle],
      },
      params.investment
    );

    const activeResult = comparison.hasWhatIf
      ? comparison.improved
      : comparison.baseline;

    // 5. Kota hakkını kilitli olarak tüket, ardından simülasyonu kaydet (atomik)
    const simulation = await prisma.$transaction(async (tx) => {
      await consumeSimulationQuota(tx, session.userId);

      const created = await tx.simulation.create({
        data: {
          userId: session.userId,
          classroomId: classroom.id,
          outdoorTempC,
          targetIndoorTempC,
          conductionHeatLossW: activeResult.conductionHeatLossW,
          ventilationHeatLossW: activeResult.ventilationHeatLossW,
          internalHeatGainW: activeResult.internalHeatGainW,
          estimatedMonthlyHeatingKwh: activeResult.estimatedMonthlyHeatingKwh,
          estimatedMonthlyElectricKwh: activeResult.estimatedMonthlyElectricKwh,
          // Gerçek fatura her zaman mevcut durum modeliyle kıyaslanır
          actualVsEstimatedDiffKwh: comparison.baseline.actualVsEstimatedDiffKwh,
          scenarioLabel: comparison.scenarioLabel,
          scenarioMetadata: {
            whatIf,
            comparison,
            classroomSnapshot: toClassroomSnapshot(classroom),
          } as unknown as Prisma.InputJsonValue,
        },
        include: {
          classroom: {
            select: { id: true, name: true },
          },
        },
      });

      return created;
    });

    const updatedQuota = await getUserSimulationQuota(session.userId);

    return NextResponse.json(
      {
        simulation,
        comparison,
        quota: updatedQuota,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      return NextResponse.json(
        { error: QUOTA_EXCEEDED_MESSAGE, quota: error.quota },
        { status: 429 }
      );
    }
    console.error("Simülasyon çalıştırma hatası:", error);
    return NextResponse.json(
      { error: "Simülasyon çalıştırılırken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
