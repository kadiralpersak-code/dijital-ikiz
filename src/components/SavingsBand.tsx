import { Leaf, TrendingUp } from "lucide-react";
import type { WhatIfComparisonResult } from "@/lib/energyEngine";
import { describeChange, fmt } from "@/lib/format";

/**
 * Senaryonun mevcut duruma göre farkı. Farklar işaretlidir: bir senaryo seçilen
 * ayda tüketimi artırırken yıl genelinde azaltabilir; ikisi de dürüstçe gösterilir.
 */
export function SavingsBand({ comparison: c }: { comparison: WhatIfComparisonResult }) {
  const monthlyUp = c.monthlySavedKwh < 0;
  const annualGood = c.annualSavedKwh > 0;
  const tone = annualGood
    ? "border-emerald-200 bg-emerald-50/70"
    : "border-amber-200 bg-amber-50/70";

  return (
    <div className={`rounded-2xl border p-5 ${tone}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          {annualGood ? (
            <Leaf className="mt-0.5 h-5 w-5 shrink-0 text-eco" />
          ) : (
            <TrendingUp className="mt-0.5 h-5 w-5 shrink-0 text-warn" />
          )}
          <div>
            <h3 className="text-sm font-bold text-navy">
              {c.scenarioLabel}: Mevcut Duruma Göre Fark
            </h3>
            <p className="mt-0.5 text-xs text-slate-700">
              Bu dış sıcaklıkta aylık{" "}
              <strong>{describeChange(c.monthlySavedKwh, 1, "kWh")}</strong> (%
              {fmt(Math.abs(c.monthlySavedPercent), 1)}). Eğitim yılı boyunca{" "}
              <strong>{describeChange(c.annualSavedKwh, 0, "kWh")}</strong> enerji ve{" "}
              <strong>{describeChange(c.annualSavedCo2Kg, 1, "kg CO₂")}</strong> karbon.
            </p>
            {monthlyUp && (
              <p className="mt-1.5 text-xs text-warn-dark">
                Neden artıyor? Lambalar ve cihazlar da sınıfı ısıtır. Kışın onların ısısı
                azalınca eksik kalan ısıyı ısıtıcı karşılar; bu yüzden soğuk aylarda toplam
                tüketim artabilir.
                {annualGood && " Isıtma gerekmeyen aylar sayesinde yıl genelinde yine de tasarruf var."}
              </p>
            )}
          </div>
        </div>
        <span
          className={`w-fit shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold text-white ${
            monthlyUp ? "bg-warn" : "bg-eco"
          }`}
        >
          {monthlyUp ? "Aylık " : ""}%{fmt(Math.abs(c.monthlySavedPercent), 1)}{" "}
          {monthlyUp ? "Artış" : "Tasarruf"}
        </span>
      </div>
    </div>
  );
}
