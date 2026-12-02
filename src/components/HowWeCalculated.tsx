import { BookOpen, ChevronDown } from "lucide-react";
import type { EnergyCalculationResult } from "@/lib/energyEngine";
import { buildCalculationSteps } from "@/lib/calculationSteps";

export function HowWeCalculated({ result }: { result: EnergyCalculationResult }) {
  const steps = buildCalculationSteps(result);

  return (
    <details className="group rounded-2xl border border-line bg-white p-4 sm:p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-bold text-navy">
          <BookOpen className="h-5 w-5 text-eco" />
          Nasıl Hesapladık? (adım adım formüller)
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>

      <ol className="mt-4 space-y-3">
        {steps.map((step) => (
          <li key={step.title} className="rounded-xl border border-line bg-slate-50/60 p-3.5">
            <p className="text-sm font-semibold text-navy">{step.title}</p>
            <p className="mt-1 font-mono text-xs text-insulation">{step.formula}</p>
            <p className="mt-1 break-words font-mono text-xs text-slate-800">{step.calculation}</p>
            <p className="mt-1.5 text-xs text-slate-600">
              <span className="font-semibold text-eco">Neden önemli? </span>
              {step.why}
            </p>
          </li>
        ))}
      </ol>

      <p className="mt-3 text-[11px] text-slate-500">
        Model; TS 825 yaklaşımına dayanan, sınıf ölçeğinde sadeleştirilmiş kararlı hâl hesabıdır.
        Isıl kütle, rüzgâr ve günlük sıcaklık değişimi ihmal edilmiştir.
      </p>
    </details>
  );
}
