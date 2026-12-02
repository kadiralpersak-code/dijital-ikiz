import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Flame } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClassroomForm } from "@/components/ClassroomForm";
import { parseDigitalDevices } from "@/lib/classroomModel";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SinifDuzenlePage({ params }: PageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/giris");
  }

  const { id } = await params;
  const classroom = await prisma.classroom.findFirst({
    where: { id, userId: session.userId },
  });

  if (!classroom) {
    notFound();
  }

  const devices = parseDigitalDevices(classroom.digitalDevices);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/panel"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Panele Dön
        </Link>

        <Link
          href={`/simulasyon?sinif=${classroom.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#047857]"
        >
          <Flame className="h-4 w-4" />
          Bu Sınıfla Simülasyon Başlat
        </Link>
      </div>

      <div className="mt-4">
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Sınıfı Düzenle: {classroom.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Dijital ikiz parametrelerini güncelleyebilir veya sınıfı silebilirsiniz.
        </p>
      </div>

      <div className="mt-6">
        <ClassroomForm
          mode="edit"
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
            actualMonthlyElectricKwh: classroom.actualMonthlyElectricKwh,
            actualMonthlyFuelAmount: classroom.actualMonthlyFuelAmount,
            actualMonthlyEnergyKwh: classroom.actualMonthlyEnergyKwh,
          }}
        />
      </div>
    </div>
  );
}
