import { Wallet } from "lucide-react";
import type { WhatIfComparisonResult } from "@/lib/energyEngine";

function tl(value: number): string {
  return `${value.toLocaleString("tr-TR", { maximumFractionDigits: 0 })} TL`;
}

export function CostAnalysisCard({ comparison }: { comparison: WhatIfComparisonResult }) {
  const { cost } = comparison;

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <Wallet className="h-5 w-5 text-[#D97706]" />
        <h3 className="text-sm font-bold text-[#0F172A]">Maliyet ve Geri Ödeme Analizi</h3>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <p className="text-xs text-slate-500">Aylık enerji maliyeti</p>
          <p className="text-base font-bold text-[#0F172A]">{tl(cost.baselineMonthlyTl)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Eğitim yılı maliyeti</p>
          <p className="text-base font-bold text-[#0F172A]">{tl(cost.baselineSeasonTl)}</p>
        </div>
        {comparison.hasWhatIf && (
          <>
            <div>
              <p className="text-xs text-slate-500">Yıllık tasarruf</p>
              <p className="text-base font-bold text-[#059669]">{tl(cost.annualSavedTl)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Geri ödeme süresi</p>
              <p className="text-base font-bold text-[#0F172A]">
                {cost.investmentTl === 0
                  ? "Yatırımsız"
                  : cost.paybackYears === null
                    ? "Tasarruf yok"
                    : `${cost.paybackYears.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} yıl`}
              </p>
            </div>
          </>
        )}
      </div>

      {comparison.hasWhatIf && cost.investmentItems.length > 0 && (
        <div className="mt-4 rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-700">
            Tahmini yatırım: {tl(cost.investmentTl)}
          </p>
          <ul className="mt-1.5 space-y-0.5 text-xs text-slate-600">
            {cost.investmentItems.map((item) => (
              <li key={item.label} className="flex justify-between gap-3">
                <span>{item.label}</span>
                <span>{tl(item.tl)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 text-[11px] text-slate-500">
        Kullanılan fiyatlar: elektrik{" "}
        {cost.prices.electricityTlPerKwh.toLocaleString("tr-TR")} TL/kWh
        {cost.prices.fuelTlPerUnit > 0 &&
          `, yakıt ${cost.prices.fuelTlPerUnit.toLocaleString("tr-TR")} TL/birim`}
        . Yatırım maliyetleri yaklaşık piyasa değerleridir.
      </p>
    </div>
  );
}
