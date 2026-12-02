import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Flame } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { isValidUuid } from "@/lib/apiHelpers";
import { prisma } from "@/lib/prisma";
import { ClassroomForm } from "@/components/ClassroomForm";
import { parseDigitalDevices, toPhysicsInput } from "@/lib/classroomModel";
import { BillHistory, type BillRow } from "@/components/BillHistory";
import {
  DEFAULT_TARGET_INDOOR_TEMP_C,
  HEATING_STYLE_LABELS,
} from "@/lib/constants";
import { estimateCalendarMonthKwh } from "@/lib/energyEngine";
import { getModelParameters } from "@/lib/referenceStore";
import { fetchMonthlyMeanTemperatures, monthKey } from "@/lib/weather";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SinifDuzenlePage({ params }: PageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/giris");
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }
  const classroom = await prisma.classroom.findFirst({
    where: { id, userId: session.userId },
  });

  if (!classroom) {
    notFound();
  }

  const devices = parseDigitalDevices(classroom.digitalDevices);
  const modelParams = await getModelParameters();
  const physics = toPhysicsInput(classroom, modelParams);
  const rawBills = await prisma.energyBill.findMany({
    where: { classroomId: classroom.id },
    orderBy: [{ year: "asc" }, { month: "asc" }],
  });

  // Sınıfın konumu varsa her faturanın ayı için ölçülmüş ortalama sıcaklık alınır
  // (tek istek). Servis yanıt vermezse bölgenin uzun yıllar ortalamasına dönülür.
  let measuredMeans = new Map<string, number>();
  let weatherFailed = false;
  if (classroom.latitude !== null && classroom.longitude !== null && rawBills.length > 0) {
    const first = rawBills[0];
    const last = rawBills[rawBills.length - 1];
    try {
      measuredMeans = await fetchMonthlyMeanTemperatures(
        { latitude: classroom.latitude, longitude: classroom.longitude },
        { year: first.year, month: first.month },
        { year: last.year, month: last.month }
      );
    } catch {
      weatherFailed = true;
    }
  }

  const bills: BillRow[] = rawBills.map((b) => {
    const measured = measuredMeans.get(monthKey(b.year, b.month));
    return {
      id: b.id,
      year: b.year,
      month: b.month,
      electricKwh: b.electricKwh,
      fuelAmount: b.fuelAmount,
      totalKwh: b.totalKwh,
      outdoorTempC: measured ?? null,
      modelKwh: estimateCalendarMonthKwh(
        physics,
        b.month,
        DEFAULT_TARGET_INDOOR_TEMP_C,
        measured
      ),
    };
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/panel"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy"
        >
          <ArrowLeft className="h-4 w-4" />
          Panele Dön
        </Link>

        <Link
          href={`/simulasyon?sinif=${classroom.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-eco px-3.5 py-2 text-xs font-semibold text-white hover:bg-eco-dark"
        >
          <Flame className="h-4 w-4" />
          Bu Sınıfla Simülasyon Başlat
        </Link>
      </div>

      <div className="mt-4">
        <h1 className="text-2xl font-bold text-navy">
          Sınıfı Düzenle: {classroom.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Dijital ikiz parametrelerini güncelleyebilir veya sınıfı silebilirsiniz.
        </p>
      </div>

      <div className="mt-6">
        <ClassroomForm
          mode="edit"
          devicePresets={modelParams.devicePresets}
          initialData={{
            id: classroom.id,
            name: classroom.name,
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
            studentCount: classroom.studentCount,
            heatingHoursPerDay: classroom.heatingHoursPerDay,
            floorPosition: classroom.floorPosition,
            wallInsulation: classroom.wallInsulation,
            facadeOrientation: classroom.facadeOrientation,
            climateRegion: classroom.climateRegion,
            province: classroom.province ?? "",
            district: classroom.district ?? "",
            actualMonthlyElectricKwh: classroom.actualMonthlyElectricKwh,
            actualMonthlyFuelAmount: classroom.actualMonthlyFuelAmount,
            actualMonthlyEnergyKwh: classroom.actualMonthlyEnergyKwh,
          }}
        />
      </div>

      <div className="mt-6">
        <BillHistory
          classroomId={classroom.id}
          fuel={HEATING_STYLE_LABELS[classroom.heatingStyle].fuel}
          bills={bills}
          hasLocation={classroom.latitude !== null}
          weatherFailed={weatherFailed}
        />
      </div>
    </div>
  );
}
