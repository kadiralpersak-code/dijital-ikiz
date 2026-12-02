"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import {
  Play,
  ThermometerSnowflake,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Leaf,
  School,
  CalendarRange,
  History,
  Printer,
  FileDown,
} from "lucide-react";
import { QuotaBanner } from "@/components/QuotaBanner";
import { SimulationCharts } from "@/components/SimulationCharts";
import type { QuotaStatus } from "@/lib/quota";
import type { ClimateRegion } from "@prisma/client";
import type { HeatingStyle } from "@prisma/client";
import {
  CLIMATE_REGION_LABELS,
  DEFAULT_ENERGY_PRICES,
  HEATING_STYLE_LABELS,
  SCHOOL_MONTHS,
} from "@/lib/constants";
import { CostAnalysisCard } from "@/components/CostAnalysisCard";
import { HowWeCalculated } from "@/components/HowWeCalculated";
import { SimulationHistoryList } from "@/components/SimulationHistoryList";
import { WeatherFetcher } from "@/components/WeatherFetcher";
import {
  EMPTY_WHAT_IF,
  WhatIfPanel,
  type WhatIfToggles,
} from "@/components/WhatIfPanel";
import type { WhatIfComparisonResult } from "@/lib/energyEngine";
import { fmt } from "@/lib/format";

export interface ClassroomOption {
  id: string;
  name: string;
  areaM2: number;
  windowType: string;
  lampType: string;
  climateRegion: ClimateRegion;
  /** Sınıfa il girilmişse hava durumundan sıcaklık alınabilir */
  hasLocation: boolean;
  heatingStyle: HeatingStyle;
  actualMonthlyEnergyKwh: number;
}

export interface SimulationHistoryItem {
  id: string;
  classroomId: string;
  classroomName: string;
  outdoorTempC: number;
  targetIndoorTempC: number;
  conductionHeatLossW: number;
  ventilationHeatLossW: number;
  internalHeatGainW: number;
  estimatedMonthlyHeatingKwh: number;
  estimatedMonthlyElectricKwh: number;
  actualVsEstimatedDiffKwh: number;
  scenarioLabel: string;
  createdAt: string;
  comparison: WhatIfComparisonResult | null;
}

interface SimulationWorkspaceProps {
  classrooms: ClassroomOption[];
  initialClassroomId: string;
  initialQuota: QuotaStatus;
  initialHistory: SimulationHistoryItem[];
}

function printReport() {
  document.querySelectorAll("details").forEach((d) => {
    d.open = true;
  });
  window.print();
}

export function SimulationWorkspace({
  classrooms,
  initialClassroomId,
  initialQuota,
  initialHistory,
}: SimulationWorkspaceProps) {
  const [classroomId, setClassroomId] = useState(initialClassroomId);
  const [outdoorTempC, setOutdoorTempC] = useState("5");
  const [targetIndoorTempC, setTargetIndoorTempC] = useState("21");
  const [whatIf, setWhatIf] = useState<WhatIfToggles>(EMPTY_WHAT_IF);
  const [tempDropC, setTempDropC] = useState(0);
  const [electricityPrice, setElectricityPrice] = useState(
    String(DEFAULT_ENERGY_PRICES.electricityTlPerKwh)
  );
  const [fuelPriceOverride, setFuelPriceOverride] = useState<string | null>(null);

  const [quota, setQuota] = useState<QuotaStatus>(initialQuota);
  const [history, setHistory] = useState<SimulationHistoryItem[]>(initialHistory);
  const [activeComparison, setActiveComparison] =
    useState<WhatIfComparisonResult | null>(
      initialHistory[0]?.comparison ?? null
    );
  const [activeSimulationId, setActiveSimulationId] = useState<string | null>(
    initialHistory[0]?.id ?? null
  );

  const selectedClassroom = classrooms.find((c) => c.id === classroomId);
  const selectedRegion = selectedClassroom
    ? CLIMATE_REGION_LABELS[selectedClassroom.climateRegion]
    : null;
  const fuel = selectedClassroom
    ? HEATING_STYLE_LABELS[selectedClassroom.heatingStyle].fuel
    : null;
  const fuelPrice =
    fuelPriceOverride ??
    String(
      selectedClassroom
        ? DEFAULT_ENERGY_PRICES.fuelTlPerUnit[selectedClassroom.heatingStyle]
        : 0
    );

  const [running, setRunning] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRunSimulation(e: FormEvent) {
    e.preventDefault();
    if (quota.isExceeded || !classroomId) return;

    setError(null);
    setRunning(true);

    try {
      const response = await fetch("/api/simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classroomId,
          outdoorTempC: Number(outdoorTempC),
          targetIndoorTempC: Number(targetIndoorTempC),
          whatIf: { ...whatIf, lowerTempByC: tempDropC },
          prices: {
            electricityTlPerKwh: Number(electricityPrice),
            fuelTlPerUnit: fuel ? Number(fuelPrice) : 0,
          },
        }),
      });

      const data = await response.json();

      if (data.quota) {
        setQuota(data.quota);
      }

      if (!response.ok) {
        setError(data.error || "Simülasyon çalıştırılamadı.");
        return;
      }

      const sim = data.simulation;
      const comparison: WhatIfComparisonResult = data.comparison;

      const newItem: SimulationHistoryItem = {
        id: sim.id,
        classroomId: sim.classroomId,
        classroomName: sim.classroom?.name ?? "Sınıf",
        outdoorTempC: sim.outdoorTempC,
        targetIndoorTempC: sim.targetIndoorTempC,
        conductionHeatLossW: sim.conductionHeatLossW,
        ventilationHeatLossW: sim.ventilationHeatLossW,
        internalHeatGainW: sim.internalHeatGainW,
        estimatedMonthlyHeatingKwh: sim.estimatedMonthlyHeatingKwh,
        estimatedMonthlyElectricKwh: sim.estimatedMonthlyElectricKwh,
        actualVsEstimatedDiffKwh: sim.actualVsEstimatedDiffKwh,
        scenarioLabel: sim.scenarioLabel,
        createdAt: sim.createdAt,
        comparison,
      };

      setHistory((prev) => [newItem, ...prev]);
      setActiveComparison(comparison);
      setActiveSimulationId(sim.id);
    } catch {
      setError("Sunucuya bağlanırken bir hata oluştu.");
    } finally {
      setRunning(false);
    }
  }

  async function handleDeleteSimulation(id: string) {
    const confirmed = window.confirm(
      "Bu simülasyon kaydını silmek istediğinize emin misiniz? Not: Günlük simülasyon kotanız iade edilmez."
    );
    if (!confirmed) return;

    setDeletingId(id);
    try {
      const response = await fetch(`/api/simulations/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Simülasyon silinemedi.");
        return;
      }

      setHistory((prev) => {
        const updated = prev.filter((item) => item.id !== id);
        if (activeSimulationId === id) {
          setActiveSimulationId(updated[0]?.id ?? null);
          setActiveComparison(updated[0]?.comparison ?? null);
        }
        return updated;
      });
    } catch {
      setError("Silme işlemi sırasında bir hata oluştu.");
    } finally {
      setDeletingId(null);
    }
  }

  if (classrooms.length === 0) {
    return (
      <div className="space-y-6">
        <QuotaBanner quota={quota} />
        <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-eco">
            <School className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-navy">
            Simülasyon için önce bir sınıf ekleyin
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Enerji ve ısı kaybı hesaplaması yapabilmek için en az bir dijital ikiz
            sınıf modeli oluşturmanız gerekir.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/siniflar/yeni"
              className="inline-flex items-center justify-center rounded-xl bg-eco px-5 py-2.5 text-sm font-semibold text-white hover:bg-eco-dark"
            >
              Yeni Sınıf Oluştur
            </Link>
            <Link
              href="/panel"
              className="inline-flex items-center justify-center rounded-xl border border-line px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Panele Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeResult = activeComparison
    ? activeComparison.hasWhatIf
      ? activeComparison.improved
      : activeComparison.baseline
    : null;

  return (
    <div className="space-y-6">
      {/* Kota Göstergesi */}
      <div className="print:hidden">
        <QuotaBanner quota={quota} />
      </div>

      {/* Simülasyon Kontrol Formu */}
      <form
        onSubmit={handleRunSimulation}
        className="rounded-2xl border border-line bg-white p-5 sm:p-6 print:hidden"
      >
        <div className="flex items-center gap-2">
          <ThermometerSnowflake className="h-5 w-5 text-eco" />
          <h2 className="text-base font-bold text-navy">
            Simülasyon Parametreleri ve &ldquo;Ne Olurdu?&rdquo; Senaryoları
          </h2>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label
              htmlFor="classroomId"
              className="block text-sm font-medium text-navy"
            >
              Sınıf Seçin
            </label>
            <select
              id="classroomId"
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm focus:border-eco focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.areaM2} m²)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="outdoorTempC"
              className="block text-sm font-medium text-navy"
            >
              Dış Hava Sıcaklığı (°C)
            </label>
            <input
              id="outdoorTempC"
              type="number"
              step="any"
              min="-30"
              max="40"
              required
              value={outdoorTempC}
              onChange={(e) => setOutdoorTempC(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm focus:border-eco focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            {selectedClassroom && (
              <WeatherFetcher
                key={selectedClassroom.id}
                classroomId={selectedClassroom.id}
                hasLocation={selectedClassroom.hasLocation}
                onTemperature={(t) => setOutdoorTempC(String(t))}
              />
            )}
            {selectedRegion && (
              <select
                aria-label="Bölgenin aylık ortalama sıcaklığını kullan"
                value=""
                onChange={(e) => {
                  if (e.target.value !== "") setOutdoorTempC(e.target.value);
                }}
                className="mt-2 w-full rounded-lg border border-line bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option value="">Bölgenin uzun yıllar ortalamasından seçin…</option>
                {SCHOOL_MONTHS.map((m, i) => (
                  <option key={m.key} value={String(selectedRegion.monthlyTempsC[i])}>
                    {m.label}: {selectedRegion.monthlyTempsC[i].toLocaleString("tr-TR")} °C
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label
              htmlFor="targetIndoorTempC"
              className="block text-sm font-medium text-navy"
            >
              Hedef İç Sıcaklık (°C)
            </label>
            <input
              id="targetIndoorTempC"
              type="number"
              step="any"
              min="15"
              max="28"
              required
              value={targetIndoorTempC}
              onChange={(e) => setTargetIndoorTempC(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm focus:border-eco focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        {/* Ne Olurdu? (What-If) Senaryoları */}
        <WhatIfPanel
          toggles={whatIf}
          onToggle={(key, value) => setWhatIf((prev) => ({ ...prev, [key]: value }))}
          tempDropC={tempDropC}
          onTempDropChange={setTempDropC}
          electricityPrice={electricityPrice}
          onElectricityPriceChange={setElectricityPrice}
          fuelPrice={fuelPrice}
          onFuelPriceChange={setFuelPriceOverride}
          fuel={fuel}
        />

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Her çalıştırma 1 günlük simülasyon hakkı kullanır ve sonucu geçmişe kaydeder.
          </p>
          <button
            type="submit"
            disabled={running || quota.isExceeded}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-eco px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-eco-dark transition-colors disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
          >
            <Play className="h-4 w-4" />
            {quota.isExceeded
              ? "Günlük Limit Doldu (5/5)"
              : running
                ? "Hesaplanıyor..."
                : "Simülasyonu Çalıştır"}
          </button>
        </div>
      </form>

      {activeSimulationId && !activeComparison && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-white p-4 text-sm text-slate-600">
          <History className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <span>
            Bu kayıt hesaplama modelinin eski bir sürümüyle oluşturuldu; ayrıntılı
            grafikler gösterilemiyor. Özet değerleri geçmiş listesinde görebilirsiniz.
          </span>
        </div>
      )}

      {/* Aktif Simülasyon Sonuçları */}
      {activeComparison && activeResult && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-navy">
              Sonuç: {activeComparison.scenarioLabel}
            </h2>
            <div className="flex flex-wrap gap-2 print:hidden">
              {activeSimulationId && (
                <a
                  href={`/api/simulations/${activeSimulationId}/rapor`}
                  download
                  className="inline-flex items-center gap-1.5 rounded-lg bg-eco px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-eco-dark"
                >
                  <FileDown className="h-4 w-4" />
                  PDF Rapor İndir
                </a>
              )}
              <button
                type="button"
                onClick={printReport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Ekranı Yazdır
              </button>
            </div>
          </div>

          {/* Sapma Tanı Kartı */}
          <div
            className={`flex items-start gap-3 rounded-2xl border p-4 sm:p-5 ${
              activeComparison.baseline.deviationSeverity === "CRITICAL"
                ? "border-red-200 bg-red-50 text-danger"
                : activeComparison.baseline.deviationSeverity === "WARNING"
                  ? "border-amber-200 bg-amber-50 text-warn"
                  : "border-emerald-200 bg-emerald-50 text-eco"
            }`}
          >
            {activeComparison.baseline.deviationSeverity === "CRITICAL" ||
            activeComparison.baseline.deviationSeverity === "WARNING" ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <div>
              <p className="text-sm font-bold text-navy">
                Gerçek Fatura vs. Teorik Model Analizi ({activeComparison.scenarioLabel})
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-800">
                {activeComparison.baseline.deviationDiagnosis}
              </p>
            </div>
          </div>

          {/* Özet Sayısal Kartlar */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Toplam Isı Kaybı (İletim + Havalandırma)
              </p>
              <p className="mt-1.5 text-xl font-bold text-danger">
                {fmt(
                  activeResult.conductionHeatLossW +
                    activeResult.ventilationHeatLossW,
                  0
                )}{" "}
                W
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Kullanılabilir iç kazanç (öğrenci, güneş, cihaz): -
                {fmt(activeResult.internalHeatGainW, 0)} W
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Tahmini Aylık Isıtma
              </p>
              <p className="mt-1.5 text-xl font-bold text-warn">
                {fmt(activeResult.estimatedMonthlyHeatingKwh, 1)} kWh
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                22 ders günü • kayıplar − kazançlar
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Tahmini Aylık Elektrik
              </p>
              <p className="mt-1.5 text-xl font-bold text-navy">
                {fmt(activeResult.estimatedMonthlyElectricKwh, 1)} kWh
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Lamba: {fmt(activeResult.estimatedMonthlyLightingKwh, 1)} • Cihaz:{" "}
                {fmt(activeResult.estimatedMonthlyDevicesKwh, 1)}
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Aylık Karbon Ayak İzi
              </p>
              <p className="mt-1.5 text-xl font-bold text-eco">
                {fmt(activeResult.monthlyCo2Kg, 1)} kg CO₂
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Eğitim yılı (bölge iklimiyle): {fmt(activeResult.annualCo2Kg, 0)} kg CO₂
              </p>
            </div>
          </div>

          {/* What-If Tasarruf Bandı */}
          {activeComparison.hasWhatIf && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <Leaf className="mt-0.5 h-5 w-5 shrink-0 text-eco" />
                  <div>
                    <h3 className="text-sm font-bold text-navy">
                      {activeComparison.scenarioLabel} Tasarruf Potansiyeli
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-700">
                      Mevcut duruma kıyasla aylık{" "}
                      <strong>{fmt(activeComparison.monthlySavedKwh, 1)} kWh</strong>{" "}
                      (%{fmt(activeComparison.monthlySavedPercent, 1)}) enerji ve
                      eğitim yılı boyunca{" "}
                      <strong>{fmt(activeComparison.annualSavedKwh, 0)} kWh</strong> ve{" "}
                      <strong>{fmt(activeComparison.annualSavedCo2Kg, 1)} kg CO₂</strong>{" "}
                      azaltım sağlanabilir.
                    </p>
                  </div>
                </div>
                <span className="w-fit shrink-0 rounded-full bg-eco px-3.5 py-1.5 text-xs font-bold text-white">
                  %{fmt(activeComparison.monthlySavedPercent, 1)} Tasarruf
                </span>
              </div>
            </div>
          )}

          {/* Maliyet ve Geri Ödeme */}
          <CostAnalysisCard comparison={activeComparison} />

          {/* Eğitim Yılı Tahmini */}
          <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <CalendarRange className="h-5 w-5 text-eco" />
              <h3 className="text-sm font-bold text-navy">
                Eğitim Yılı Tahmini (Eylül–Haziran, bölgenin aylık ortalama sıcaklıklarıyla)
              </h3>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Isıtma</p>
                <p className="text-base font-bold text-warn">
                  {fmt(activeComparison.baselineSeason.heatingKwh, 0)} kWh
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Elektrik</p>
                <p className="text-base font-bold text-navy">
                  {fmt(activeComparison.baselineSeason.electricKwh, 0)} kWh
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Toplam</p>
                <p className="text-base font-bold text-navy">
                  {fmt(activeComparison.baselineSeason.totalKwh, 0)} kWh
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Karbon</p>
                <p className="text-base font-bold text-eco">
                  {fmt(activeComparison.baselineSeason.co2Kg, 0)} kg CO₂
                </p>
              </div>
            </div>
          </div>

          {/* Recharts Grafikleri */}
          <SimulationCharts comparison={activeComparison} />

          {/* Adım Adım Formüller */}
          <HowWeCalculated result={activeResult} />
        </section>
      )}

      {/* Geçmiş Simülasyonlar */}
      <SimulationHistoryList
        history={history}
        activeSimulationId={activeSimulationId}
        deletingId={deletingId}
        onSelect={(item) => {
          setActiveSimulationId(item.id);
          setActiveComparison(item.comparison);
        }}
        onDelete={handleDeleteSimulation}
      />
    </div>
  );
}
