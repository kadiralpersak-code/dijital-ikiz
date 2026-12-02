import { Wallet } from "lucide-react";
import type { WhatIfComparisonResult } from "@/lib/energyEngine";
import type { FuelInfo } from "@/lib/constants";
import { fmt } from "@/lib/format";

function tl(value: number): string {
  return `${fmt(value, 0)} TL`;
}

interface CostAnalysisCardProps {
  comparison: WhatIfComparisonResult;
  /** Sınıfın mevcut yakıtı (birim fiyat etiketi için) */
  fuel: FuelInfo | null;
}

export function CostAnalysisCard({ comparison, fuel }: CostAnalysisCardProps) {
  const { cost, hasWhatIf } = comparison;
  const saved = cost.annualSavedTl;

  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <Wallet className="h-5 w-5 text-warn" />
        <h3 className="text-sm font-bold text-navy">Maliyet ve Geri Ödeme Analizi</h3>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <p className="text-xs text-slate-500">Aylık maliyet</p>
          <p className="whitespace-nowrap text-base font-bold text-navy">{tl(cost.baselineMonthlyTl)}</p>
          {hasWhatIf && (
            <p className="whitespace-nowrap text-xs font-semibold text-slate-500">
              → {tl(cost.improvedMonthlyTl)} senaryoda
            </p>
          )}
        </div>
        <div>
          <p className="text-xs text-slate-500">
            Eğitim yılı maliyeti
          </p>
          <p className="whitespace-nowrap text-base font-bold text-navy">{tl(cost.baselineSeasonTl)}</p>
          {hasWhatIf && (
            <p className="whitespace-nowrap text-xs font-semibold text-slate-500">
              → {tl(cost.improvedSeasonTl)} senaryoda
            </p>
          )}
        </div>
        {hasWhatIf && (
          <>
            <div>
              <p className="text-xs text-slate-500">{saved >= 0 ? "Yıllık tasarruf" : "Yıllık ek maliyet"}</p>
              <p className={`text-base font-bold ${saved >= 0 ? "text-eco" : "text-danger"}`}>
                {tl(Math.abs(saved))}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Geri ödeme süresi</p>
              <p className="text-base font-bold text-navy">
                {cost.investmentTl === 0
                  ? "Yatırımsız"
                  : cost.paybackYears === null
                    ? "Geri ödemez"
                    : `${fmt(cost.paybackYears, 1)} yıl`}
              </p>
            </div>
          </>
        )}
      </div>

      {hasWhatIf && cost.investmentItems.length > 0 && (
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
        Kullanılan fiyatlar: elektrik {fmt(cost.prices.electricityTlPerKwh, 2)} TL/kWh
        {fuel && cost.prices.fuelTlPerUnit > 0 &&
          `, ${fuel.label.toLocaleLowerCase("tr-TR")} ${fmt(cost.prices.fuelTlPerUnit, 2)} TL/${fuel.unit}`}
        . Yatırım maliyetleri yaklaşık piyasa değerleridir.
      </p>
    </div>
  );
}
