import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Plus,
  School,
  Flame,
  Pencil,
  Lightbulb,
  Maximize2,
  Gauge,
  Activity,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  HEATING_STYLE_LABELS,
  LAMP_TYPE_LABELS,
  WINDOW_TYPE_LABELS,
} from "@/lib/constants";
import { SampleClassroomButton } from "@/components/SampleClassroomButton";
import { QuotaBanner } from "@/components/QuotaBanner";
import { getUserSimulationQuota } from "@/lib/quota";

export default async function PanelPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/giris");
  }

  const [classrooms, totalSimulations, quota] = await Promise.all([
    prisma.classroom.findMany({
      where: { userId: session.userId },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { simulations: true } },
      },
    }),
    prisma.simulation.count({
      where: { userId: session.userId },
    }),
    getUserSimulationQuota(session.userId),
  ]);

  const totalAreaM2 = classrooms.reduce((sum, c) => sum + c.areaM2, 0);
  const totalActualKwh = classrooms.reduce(
    (sum, c) => sum + c.actualMonthlyEnergyKwh,
    0
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Başlık ve Hızlı Aksiyonlar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Hoş geldiniz, {session.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kayıtlı dijital ikiz sınıflarınızı yönetin ve enerji kaybı simülasyonları çalıştırın.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <SampleClassroomButton />
          <Link
            href="/siniflar/yeni"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#047857] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Yeni Sınıf Ekle
          </Link>
        </div>
      </div>

      {/* Günlük Kullanım Kotası */}
      <div className="mt-6">
        <QuotaBanner quota={quota} />
      </div>

      {/* Özet Metrik Kartları */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Kayıtlı Sınıf</span>
            <School className="h-4 w-4 text-[#059669]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">
            {classrooms.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Toplam Modellenen Alan</span>
            <Maximize2 className="h-4 w-4 text-[#0F172A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">
            {totalAreaM2.toFixed(0)} m²
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Toplam Kayıtlı Fatura</span>
            <Gauge className="h-4 w-4 text-[#D97706]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">
            {totalActualKwh.toFixed(0)} kWh/ay
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Kayıtlı Simülasyon</span>
            <Activity className="h-4 w-4 text-[#059669]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A]">
            {totalSimulations}
          </p>
        </div>
      </div>

      {/* Sınıflar Listesi */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F172A]">
            Dijital İkiz Sınıflarım
          </h2>
          {classrooms.length > 0 && (
            <Link
              href="/simulasyon"
              className="text-sm font-semibold text-[#059669] hover:underline"
            >
              Simülasyon Ekranına Git →
            </Link>
          )}
        </div>

        {classrooms.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
              <School className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#0F172A]">
              Henüz kayıtlı bir sınıfınız yok
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Kendi sınıfınızın bilgilerini girerek başlayabilir veya tek tıkla hazır
              &ldquo;10-A Fen Sınıfı&rdquo; dijital ikizini ekleyerek hemen simülasyon yapabilirsiniz.
            </p>
            <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <SampleClassroomButton />
              <Link
                href="/siniflar/yeni"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#047857] sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                Kendi Sınıfımı Oluştur
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {classrooms.map((classroom) => (
              <div
                key={classroom.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#0F172A]">
                        {classroom.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {classroom.areaM2} m² • Tavan {classroom.ceilingHeightM} m •{" "}
                        {classroom.windowCount} pencere (
                        {WINDOW_TYPE_LABELS[classroom.windowType].label})
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {classroom._count.simulations} simülasyon
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2">
                      <Flame className="h-3.5 w-3.5 text-[#D97706]" />
                      <span className="truncate">
                        {HEATING_STYLE_LABELS[classroom.heatingStyle].label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2">
                      <Lightbulb className="h-3.5 w-3.5 text-[#059669]" />
                      <span className="truncate">
                        {classroom.lampCount}× {LAMP_TYPE_LABELS[classroom.lampType].label}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
                  <span className="text-xs font-semibold text-slate-700">
                    Gerçek Fatura: {classroom.actualMonthlyEnergyKwh} kWh/ay
                  </span>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/siniflar/${classroom.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Düzenle
                    </Link>
                    <Link
                      href={`/simulasyon?sinif=${classroom.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#047857]"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Simüle Et
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
