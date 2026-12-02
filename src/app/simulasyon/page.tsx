import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserSimulationQuota } from "@/lib/quota";
import { getModelParameters } from "@/lib/referenceStore";
import {
  SimulationWorkspace,
  type SimulationHistoryItem,
} from "@/components/SimulationWorkspace";
import {
  ENGINE_MODEL_VERSION,
  type WhatIfComparisonResult,
} from "@/lib/energyEngine";

interface PageProps {
  searchParams: Promise<{ sinif?: string }>;
}

export default async function SimulasyonPage({ searchParams }: PageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/giris");
  }

  const { sinif } = await searchParams;
  const modelParams = await getModelParameters();

  const [classrooms, quota, rawSimulations] = await Promise.all([
    prisma.classroom.findMany({
      where: { userId: session.userId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        areaM2: true,
        windowType: true,
        lampType: true,
        climateRegion: true,
        heatingStyle: true,
        latitude: true,
        actualMonthlyEnergyKwh: true,
      },
    }),
    getUserSimulationQuota(session.userId),
    prisma.simulation.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      include: {
        classroom: { select: { name: true } },
      },
      take: 30,
    }),
  ]);

  const initialClassroomId =
    (sinif && classrooms.some((c) => c.id === sinif) ? sinif : classrooms[0]?.id) ??
    "";

  const initialHistory: SimulationHistoryItem[] = rawSimulations.map((sim) => {
    const meta = sim.scenarioMetadata as {
      comparison?: WhatIfComparisonResult;
    } | null;

    return {
      id: sim.id,
      classroomId: sim.classroomId,
      classroomName: sim.classroom.name,
      outdoorTempC: sim.outdoorTempC,
      targetIndoorTempC: sim.targetIndoorTempC,
      conductionHeatLossW: sim.conductionHeatLossW,
      ventilationHeatLossW: sim.ventilationHeatLossW,
      internalHeatGainW: sim.internalHeatGainW,
      estimatedMonthlyHeatingKwh: sim.estimatedMonthlyHeatingKwh,
      estimatedMonthlyElectricKwh: sim.estimatedMonthlyElectricKwh,
      actualVsEstimatedDiffKwh: sim.actualVsEstimatedDiffKwh,
      scenarioLabel: sim.scenarioLabel,
      createdAt: sim.createdAt.toISOString(),
      // Eski model sürümüyle kaydedilen sonuçların yapısı farklıdır; ayrıntı gösterilmez
      comparison:
        meta?.comparison?.modelVersion === ENGINE_MODEL_VERSION
          ? meta.comparison
          : null,
    };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold text-navy">
          Enerji ve Isı Kaybı Simülasyonu
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Dış hava sıcaklığını ve &ldquo;Ne Olurdu?&rdquo; (What-If) dönüşümlerini
          seçerek sınıfınızın ısı kaybı dağılımını ve tasarruf potansiyelini inceleyin.
        </p>
      </div>

      <div className="mt-6">
        <SimulationWorkspace
          referencePrices={{
            electricityTlPerKwh: modelParams.prices.electricityTlPerKwh,
            fuelTlPerUnit: modelParams.prices.fuelTlPerUnit,
            asOf: modelParams.oldestUpdatedAt.toISOString(),
            hasStale: modelParams.hasStale,
            hasUnverified: modelParams.hasUnverified,
          }}
          classrooms={classrooms.map(({ latitude, ...c }) => ({
            ...c,
            hasLocation: latitude !== null,
          }))}
          initialClassroomId={initialClassroomId}
          initialQuota={quota}
          initialHistory={initialHistory}
        />
      </div>
    </div>
  );
}
