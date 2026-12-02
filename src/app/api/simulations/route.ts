import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { simulationRequestSchema } from "@/lib/validation";
import { runWhatIfComparison } from "@/lib/energyEngine";
import {
  consumeSimulationQuota,
  getUserSimulationQuota,
  QUOTA_EXCEEDED_MESSAGE,
  QuotaExceededError,
} from "@/lib/quota";
import type { DigitalDevice } from "@/lib/constants";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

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
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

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

    const { classroomId, outdoorTempC, targetIndoorTempC, whatIf } = parsed.data;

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

    const devices = Array.isArray(classroom.digitalDevices)
      ? (classroom.digitalDevices as unknown as DigitalDevice[])
      : [];

    // 4. Deterministik fizik motoru ile hesapla
    const comparison = runWhatIfComparison(
      {
        areaM2: classroom.areaM2,
        ceilingHeightM: classroom.ceilingHeightM,
        windowCount: classroom.windowCount,
        singleWindowAreaM2: classroom.singleWindowAreaM2,
        windowType: classroom.windowType,
        heatingStyle: classroom.heatingStyle,
        lampCount: classroom.lampCount,
        lampType: classroom.lampType,
        lampDailyHours: classroom.lampDailyHours,
        digitalDevices: devices,
        actualMonthlyEnergyKwh: classroom.actualMonthlyEnergyKwh,
      },
      { outdoorTempC, targetIndoorTempC },
      whatIf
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
          actualVsEstimatedDiffKwh: activeResult.actualVsEstimatedDiffKwh,
          scenarioLabel: comparison.scenarioLabel,
          scenarioMetadata: {
            whatIf,
            comparison,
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
