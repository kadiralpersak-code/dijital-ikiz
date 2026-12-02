"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import type { WhatIfComparisonResult } from "@/lib/energyEngine";
import { INTERNAL_HEAT_GAIN_UTILIZATION } from "@/lib/constants";

interface SimulationChartsProps {
  comparison: WhatIfComparisonResult;
}

const PIE_COLORS = ["#DC2626", "#D97706", "#7C3AED", "#0891B2", "#0F172A", "#64748B"];

export function SimulationCharts({ comparison }: SimulationChartsProps) {
  const active = comparison.hasWhatIf
    ? comparison.improved
    : comparison.baseline;

  const heatLossData = [
    { name: "Pencere", value: active.windowHeatLossW },
    { name: "Dış duvar", value: active.wallHeatLossW },
    { name: "Çatı", value: active.roofHeatLossW },
    { name: "Döşeme", value: active.floorHeatLossW },
    { name: "Taze hava (öğrenci)", value: active.occupancyVentilationHeatLossW },
    { name: "Sızıntı (doğrama)", value: active.infiltrationHeatLossW },
  ].filter((item) => item.value > 0);

  const util = INTERNAL_HEAT_GAIN_UTILIZATION;
  const balanceData = [
    {
      name: "Kayıplar",
      Pencere: active.windowHeatLossW,
      "Duvar/çatı/döşeme":
        active.wallHeatLossW + active.roofHeatLossW + active.floorHeatLossW,
      Havalandırma: active.ventilationHeatLossW,
    },
    {
      name: "Karşılayan",
      Öğrenciler: active.peopleHeatGainW * util,
      "Lamba ve cihaz": active.equipmentHeatGainW * util,
      Güneş: active.solarHeatGainW * util,
      Isıtıcı: active.netHeatingPowerW,
    },
  ];
  const balanceKeys: { key: string; color: string }[] = [
    { key: "Pencere", color: "#DC2626" },
    { key: "Duvar/çatı/döşeme", color: "#7C3AED" },
    { key: "Havalandırma", color: "#0891B2" },
    { key: "Öğrenciler", color: "#059669" },
    { key: "Lamba ve cihaz", color: "#D97706" },
    { key: "Güneş", color: "#FACC15" },
    { key: "Isıtıcı", color: "#0F172A" },
  ];

  const seasonData = comparison.baselineSeason.months.map((m, i) => ({
    name: m.label.slice(0, 3),
    Isıtma: m.heatingKwh,
    Elektrik: m.electricKwh,
    ...(comparison.hasWhatIf
      ? { Senaryo: comparison.improvedSeason.months[i]?.totalKwh ?? 0 }
      : {}),
  }));

  const scenarioComparisonData = comparison.hasWhatIf
    ? [
        {
          name: "Mevcut Durum",
          Isıtma: comparison.baseline.estimatedMonthlyHeatingKwh,
          Elektrik: comparison.baseline.estimatedMonthlyElectricKwh,
        },
        {
          name: "İyileştirilmiş",
          Isıtma: comparison.improved.estimatedMonthlyHeatingKwh,
          Elektrik: comparison.improved.estimatedMonthlyElectricKwh,
        },
      ]
    : [
        {
          name: "Teorik Model",
          Isıtma: comparison.baseline.estimatedMonthlyHeatingKwh,
          Elektrik: comparison.baseline.estimatedMonthlyElectricKwh,
        },
      ];

  const actualVsTheoryData = [
    {
      name: "Teorik (Mevcut)",
      kWh: comparison.baseline.estimatedMonthlyTotalKwh,
    },
    ...(comparison.hasWhatIf
      ? [
          {
            name: "Teorik (Senaryo)",
            kWh: comparison.improved.estimatedMonthlyTotalKwh,
          },
        ]
      : []),
    {
      name: "Gerçek Fatura",
      kWh: comparison.baseline.actualMonthlyEnergyKwh,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Isı Kaybı Dağılımı Pasta Grafiği */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <h3 className="text-sm font-bold text-[#0F172A]">
          Isı Kaybı Dağılımı (Watt)
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          İletim (pencere, duvar, çatı, döşeme) ve havalandırma kaynaklı kayıplar
        </p>

        {heatLossData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-center text-xs text-slate-500">
            Dış sıcaklık hedef sıcaklığa eşit veya yüksek olduğu için ısı kaybı oluşmadı.
          </div>
        ) : (
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={heatLossData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {heatLossData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${Number(value).toFixed(1)} W`, "Isı Kaybı"]}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px" }}
                  verticalAlign="bottom"
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. Senaryo Karşılaştırma Bar Grafiği */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <h3 className="text-sm font-bold text-[#0F172A]">
          {comparison.hasWhatIf
            ? `Mevcut Durum vs. ${comparison.scenarioLabel} (kWh/ay)`
            : "Aylık Teorik Enerji Dağılımı (kWh/ay)"}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Isıtma ve elektrik (aydınlatma + dijital cihaz) tüketim karşılaştırması
        </p>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={scenarioComparisonData}
              margin={{ top: 10, right: 12, left: -12, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#0F172A" }} />
              <YAxis tick={{ fontSize: 12, fill: "#64748B" }} />
              <Tooltip
                formatter={(value) => [`${Number(value).toFixed(1)} kWh`, ""]}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                dataKey="Isıtma"
                name="Isıtma (kWh)"
                fill="#D97706"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="Elektrik"
                name="Elektrik (kWh)"
                fill="#059669"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Gerçek Fatura vs Teorik Model */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:col-span-2">
        <h3 className="text-sm font-bold text-[#0F172A]">
          Gerçek Fatura vs. Teorik Dijital İkiz Karşılaştırması (kWh/ay)
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Sayaç/fatura veriniz ile fiziksel model sonuçları arasındaki fark
        </p>

        <div className="mt-4 h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={actualVsTheoryData}
              margin={{ top: 10, right: 16, left: -10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#0F172A" }} />
              <YAxis tick={{ fontSize: 12, fill: "#64748B" }} />
              <Tooltip
                formatter={(value) => [`${Number(value).toFixed(1)} kWh/ay`, "Toplam"]}
              />
              <Bar dataKey="kWh" name="Toplam Enerji (kWh/ay)" radius={[8, 8, 0, 0]}>
                {actualVsTheoryData.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={
                      entry.name === "Gerçek Fatura"
                        ? "#0F172A"
                        : idx === 0
                          ? "#D97706"
                          : "#059669"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. Isı Dengesi */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:col-span-2">
        <h3 className="text-sm font-bold text-[#0F172A]">Isı Dengesi (W)</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Enerjinin korunumu: sınıftan kaçan ısı, öğrenciler, cihazlar, güneş ve ısıtıcı
          tarafından karşılanır. İki çubuk eşitse sıcaklık sabit kalır.
        </p>
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={balanceData}
              layout="vertical"
              margin={{ top: 5, right: 16, left: 8, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" tick={{ fontSize: 12, fill: "#64748B" }} />
              <YAxis
                type="category"
                dataKey="name"
                width={80}
                tick={{ fontSize: 12, fill: "#0F172A" }}
              />
              <Tooltip formatter={(value) => [`${Number(value).toFixed(0)} W`, ""]} />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              {balanceKeys.map((k) => (
                <Bar key={k.key} dataKey={k.key} stackId="denge" fill={k.color} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5. Eğitim Yılı Aylık Tahmin */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:col-span-2">
        <h3 className="text-sm font-bold text-[#0F172A]">
          Eğitim Yılı Boyunca Aylık Tüketim (kWh)
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Eylül ve Haziran yarım ay sayılır. Kış aylarında ısıtma payının nasıl büyüdüğüne dikkat edin.
        </p>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={seasonData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#0F172A" }} />
              <YAxis tick={{ fontSize: 12, fill: "#64748B" }} />
              <Tooltip formatter={(value) => [`${Number(value).toFixed(1)} kWh`, ""]} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Isıtma" name="Isıtma" stackId="mevcut" fill="#D97706" />
              <Bar
                dataKey="Elektrik"
                name="Elektrik"
                stackId="mevcut"
                fill="#0F172A"
                radius={[6, 6, 0, 0]}
              />
              {comparison.hasWhatIf && (
                <Bar
                  dataKey="Senaryo"
                  name="Senaryo (toplam)"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
