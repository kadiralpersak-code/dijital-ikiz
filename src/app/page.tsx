import Link from "next/link";
import { ArrowRight, BookOpen, Gauge, Receipt, ThermometerSnowflake } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import {
  CLIMATE_REGION_LABELS,
  DEFAULT_TARGET_INDOOR_TEMP_C,
  HEATING_STYLE_LABELS,
  SAMPLE_CLASSROOM_DATA as S,
  SCHOOL_MONTHS,
} from "@/lib/constants";
import { resolveActualConsumption } from "@/lib/classroomModel";
import { runWhatIfComparison, type ClassroomPhysicsInput } from "@/lib/energyEngine";
import { getModelParameters } from "@/lib/referenceStore";
import { DEFAULT_MODEL_PARAMETERS, type ModelParameters } from "@/lib/referenceValues";
import { lossesFromResult } from "@/lib/twinGeometry";
import { fmt } from "@/lib/format";
import { ClassroomTwin } from "@/components/twin/ClassroomTwin";
import { SavingsBand } from "@/components/SavingsBand";
import { CostAnalysisCard } from "@/components/CostAnalysisCard";

/** Ana sayfadaki tüm sayılar örnek sınıftan gerçek motorla hesaplanır; hiçbiri uydurma değildir. */
async function buildSample() {
  let params: ModelParameters = DEFAULT_MODEL_PARAMETERS;
  try {
    params = await getModelParameters();
  } catch {
    // Veritabanına ulaşılamazsa tanıtım sayfası varsayılanlarla yine çalışır
  }
  const physics: ClassroomPhysicsInput = {
    ...S,
    parameters: params,
    actual: resolveActualConsumption({
      heatingStyle: S.heatingStyle,
      actualMonthlyEnergyKwh: 0,
      actualMonthlyElectricKwh: S.actualMonthlyElectricKwh,
      actualMonthlyFuelAmount: S.actualMonthlyFuelAmount,
    }),
  };
  const januaryTempC =
    CLIMATE_REGION_LABELS[S.climateRegion].monthlyTempsC[
      SCHOOL_MONTHS.findIndex((m) => m.key === "OCA")
    ];
  const conditions = { outdoorTempC: januaryTempC, targetIndoorTempC: DEFAULT_TARGET_INDOOR_TEMP_C };
  const comparison = runWhatIfComparison(
    physics,
    conditions,
    { upgradeToIsicam: true, sealWindows: true, lowerTempByC: 1 },
    {
      electricityTlPerKwh: params.prices.electricityTlPerKwh,
      fuelTlPerUnit: params.prices.fuelTlPerUnit[S.heatingStyle],
    },
    params.investment
  );
  const b = comparison.baseline;
  const totalLoss = b.conductionHeatLossW + b.ventilationHeatLossW;
  const airShare = totalLoss > 0 ? (b.ventilationHeatLossW / totalLoss) * 100 : 0;
  const windowShareOfConduction =
    b.conductionHeatLossW > 0 ? (b.windowHeatLossW / b.conductionHeatLossW) * 100 : 0;
  return { comparison, januaryTempC, airShare, windowShareOfConduction, losses: lossesFromResult(b, januaryTempC) };
}

export default async function HomePage() {
  const session = await getCurrentSession();
  const { comparison, januaryTempC, airShare, windowShareOfConduction, losses } = await buildSample();
  const b = comparison.baseline;
  const primaryHref = session ? "/panel" : "/kayit";
  const primaryLabel = session ? "Panelime git" : "Sınıfımı modellemeye başla";

  return (
    <div className="w-full">
      {/* 1. Giriş: ne, kimin için, tek bir gerçek sayı ve 3D ikiz */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 lg:grid-cols-2 lg:py-0">
          <div data-enter>
            <p className="text-sm font-semibold text-eco">Fen, Fizik ve STEM dersleri için</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.05] tracking-tight text-navy sm:text-5xl lg:text-6xl">
              Sınıfınızın enerji ikizi: ısının nereden kaçtığını görün.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Öğretmen ve öğrenciler sınıfın pencerelerini, duvarını ve cihazlarını girer; model
              ısı kaybını gerçek faturayla karşılaştırır. Örnek 10-A sınıfında ocak ayında kaçan
              ısının <strong className="text-navy">%{fmt(airShare, 0)}</strong>&apos;i havayla gidiyor:
              öğrencilerin taze havası ve pencere sızıntısı.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={primaryHref}
                className="btn-step inline-flex items-center justify-center gap-2 rounded-xl bg-eco px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-eco-dark"
              >
                {primaryLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!session && (
                <Link
                  href="/giris"
                  className="btn-step inline-flex items-center justify-center rounded-xl border border-line bg-white px-6 py-3.5 text-sm font-semibold text-navy hover:bg-slate-50"
                >
                  Giriş yap
                </Link>
              )}
            </div>
          </div>

          <div data-enter style={{ animationDelay: "120ms" }}>
            <ClassroomTwin
              variant="hero"
              className="aspect-square w-full rounded-3xl bg-gradient-to-b from-slate-50 to-emerald-50/60 sm:aspect-[5/4]"
              classroom={S}
              losses={losses}
            />
          </div>
        </div>
      </section>

      {/* 2. Ürünün kendisi: gerçek fatura ile model ve senaryonun karşılığı */}
      <section className="bg-canvas">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-20 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-bold tracking-tight text-navy">
              Faturayı modelle yan yana koyun
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Aylık elektrik ve {HEATING_STYLE_LABELS[S.heatingStyle].fuel?.label.toLocaleLowerCase("tr-TR")}{" "}
              faturasını girin. Model aynı ay için ne beklediğini hesaplar; fark büyükse nedenini
              söyler. Sonra fitil, ısıcam veya termostat ayarını deneyin: kaç kWh, kaç kg CO₂ ve
              kaç yılda geri döneceği hemen görünür.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <Receipt className="mt-0.5 h-4 w-4 shrink-0 text-eco" />
                Örnek sınıfta ocak faturası modelden %{fmt(Math.abs(b.actualVsEstimatedDiffPercent), 0)}{" "}
                {b.actualVsEstimatedDiffPercent >= 0 ? "yüksek" : "düşük"}.
              </li>
              <li className="flex items-start gap-2.5">
                <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-eco" />
                Her kullanıcının günde 5 simülasyon hakkı vardır.
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <div className="card-lift overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <div className="flex items-center gap-1.5 border-b border-line bg-slate-50 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="ml-3 text-xs font-medium text-slate-500">
                  Simülasyon • {S.name} • dış {fmt(januaryTempC, 1)} °C
                </span>
              </div>
              <div className="space-y-4 p-4 sm:p-5">
                <SavingsBand comparison={comparison} />
                <CostAnalysisCard
                  comparison={comparison}
                  fuel={HEATING_STYLE_LABELS[S.heatingStyle].fuel}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Eğitsel çekirdek: formül, öğrencinin kendi sayılarıyla */}
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="text-3xl font-bold tracking-tight">Formül ezberi yerine kendi sınıfınızın sayıları</h2>
          <p className="mt-6 font-mono text-4xl font-bold tracking-tight text-emerald-300 sm:text-6xl">
            Q = U · A · ΔT
          </p>
          <p className="mt-4 max-w-3xl font-mono text-base text-slate-300 sm:text-lg">
            {fmt(b.windowAreaM2, 1)} m² × {fmt(b.deltaTempC > 0 ? b.windowHeatLossW / (b.windowAreaM2 * b.deltaTempC) : 0, 1)} W/m²K ×{" "}
            {fmt(b.deltaTempC, 1)} °C = {fmt(b.windowHeatLossW, 0)} W
          </p>
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-slate-300">
            Tek camlı dört pencere, örnek sınıfın duvar ve pencere kaybının %
            {fmt(windowShareOfConduction, 0)}&apos;ini taşıyor. Her simülasyonun altındaki adım adım
            panel, ısı iletimini, enerjinin korunumunu, verimi ve karbon ayak izini öğrencinin
            girdiği değerlerle gösterir.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { icon: ThermometerSnowflake, t: "Isı iletimi", d: "U değeri ve sıcaklık farkıyla kaybı hesaplar." },
              { icon: Gauge, t: "Enerjinin korunumu", d: "Kaçan ısıyı öğrenciler, güneş ve ısıtıcı karşılar." },
              { icon: BookOpen, t: "Veriye dayalı karar", d: "Önlemleri kWh, CO₂ ve TL ile karşılaştırır." },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <Icon className="h-5 w-5 text-emerald-300" />
                <p className="mt-3 font-semibold">{t}</p>
                <p className="mt-1 text-sm text-slate-300">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Kapanış */}
      <section className="bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-20 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-navy">
            Kendi sınıfınızı modelleyin; ilk sonuç birkaç dakika sürer.
          </h2>
          <Link
            href={primaryHref}
            className="btn-step inline-flex shrink-0 items-center gap-2 rounded-xl bg-navy px-6 py-3.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {primaryLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
