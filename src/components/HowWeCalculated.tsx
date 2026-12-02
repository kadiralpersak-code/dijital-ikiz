import { BookOpen, ChevronDown } from "lucide-react";
import type { EnergyCalculationResult } from "@/lib/energyEngine";
import {
  AIR_HEAT_CAPACITY_FACTOR,
  INTERNAL_HEAT_GAIN_UTILIZATION,
  SCHOOL_DAYS_PER_MONTH,
} from "@/lib/constants";

function n(value: number, digits = 1): string {
  return value.toLocaleString("tr-TR", { maximumFractionDigits: digits });
}

/** Kaybı alan ve sıcaklık farkına bölerek kullanılan katsayıyı geri bulur. */
function coefficient(lossW: number, area: number, deltaT: number): number | null {
  if (area <= 0 || deltaT <= 0) return null;
  return lossW / (area * deltaT);
}

interface Step {
  title: string;
  formula: string;
  calculation: string;
  why: string;
}

function buildSteps(r: EnergyCalculationResult): Step[] {
  const dT = r.deltaTempC;
  const windowU = coefficient(r.windowHeatLossW, r.windowAreaM2, dT);
  const wallU = coefficient(r.wallHeatLossW, r.netExteriorWallAreaM2, dT);
  const ach = dT > 0 ? r.infiltrationHeatLossW / (AIR_HEAT_CAPACITY_FACTOR * r.volumeM3 * dT) : null;
  const freshAir = dT > 0 ? r.occupancyVentilationHeatLossW / (AIR_HEAT_CAPACITY_FACTOR * dT) : null;
  const totalLoss = r.conductionHeatLossW + r.ventilationHeatLossW;

  const steps: Step[] = [
    {
      title: "1. Sıcaklık farkı",
      formula: "ΔT = T(iç) − T(dış)",
      calculation: `ΔT = ${n(dT)} °C`,
      why: "Isı her zaman sıcaktan soğuğa akar. Fark büyüdükçe kayıp da doğru orantılı büyür.",
    },
    {
      title: "2. Pencereden iletim kaybı",
      formula: "Q = U × A × ΔT",
      calculation:
        windowU !== null
          ? `${n(r.windowAreaM2)} m² × ${n(windowU, 2)} W/m²K × ${n(dT)} °C = ${n(r.windowHeatLossW, 0)} W`
          : `${n(r.windowHeatLossW, 0)} W`,
      why: "U değeri, 1 m² yüzeyden 1 °C farkta geçen ısıdır. Tek camın U değeri ısıcamın yaklaşık 4 katıdır.",
    },
    {
      title: "3. Dış duvar (ve varsa çatı/döşeme) iletim kaybı",
      formula: "Q = U × A × ΔT",
      calculation:
        (wallU !== null
          ? `Duvar: ${n(r.netExteriorWallAreaM2)} m² × ${n(wallU, 2)} × ${n(dT)} = ${n(r.wallHeatLossW, 0)} W`
          : `Duvar: ${n(r.wallHeatLossW, 0)} W`) +
        (r.roofHeatLossW > 0 ? ` • Çatı: ${n(r.roofHeatLossW, 0)} W` : "") +
        (r.floorHeatLossW > 0 ? ` • Döşeme: ${n(r.floorHeatLossW, 0)} W` : ""),
      why: "Duvar alanı pencereden büyüktür ama U değeri küçük olduğu için kaybı genellikle daha azdır.",
    },
    {
      title: "4. Havalandırma ve sızıntı kaybı",
      formula: "Q = 0,34 × V̇ × ΔT   (0,34 Wh/m³K: havanın ısı kapasitesi)",
      calculation:
        (ach !== null
          ? `Sızıntı: 0,34 × (${n(r.volumeM3)} m³ × ${n(ach, 2)} h⁻¹) × ${n(dT)} = ${n(r.infiltrationHeatLossW, 0)} W`
          : `Sızıntı: ${n(r.infiltrationHeatLossW, 0)} W`) +
        (freshAir !== null
          ? ` • Taze hava: 0,34 × ${n(freshAir, 0)} m³/h × ${n(dT)} = ${n(r.occupancyVentilationHeatLossW, 0)} W`
          : ` • Taze hava: ${n(r.occupancyVentilationHeatLossW, 0)} W`),
      why: "Öğrencilerin nefes alabilmesi için içeri giren soğuk hava ısıtılmalıdır. Kalabalık sınıfta bu, en büyük kayıp olabilir.",
    },
    {
      title: "5. Isı kazançları",
      formula: `Kullanılabilir kazanç = ${n(INTERNAL_HEAT_GAIN_UTILIZATION, 1)} × (öğrenci + cihaz + güneş)`,
      calculation: `${n(INTERNAL_HEAT_GAIN_UTILIZATION, 1)} × (${n(r.peopleHeatGainW, 0)} + ${n(r.equipmentHeatGainW, 0)} + ${n(r.solarHeatGainW, 0)}) = ${n(r.internalHeatGainW, 0)} W`,
      why: "Her öğrenci küçük bir ısıtıcı gibidir (yaklaşık 70 W). Lambalar ve güneş de sınıfı ısıtır; bu enerji ısıtıcının yükünü azaltır.",
    },
    {
      title: "6. Net ısıtma gücü",
      formula: "P = toplam kayıp − kullanılabilir kazanç",
      calculation: `${n(totalLoss, 0)} − ${n(r.internalHeatGainW, 0)} = ${n(r.netHeatingPowerW, 0)} W`,
      why: "Enerjinin korunumu: sınıfın sıcaklığını sabit tutmak için kaybedilen ısı kadar ısı verilmelidir.",
    },
    {
      title: "7. Aylık ısıtma enerjisi",
      formula: `E = P × saat × ${SCHOOL_DAYS_PER_MONTH} gün ÷ (1000 × verim)`,
      calculation: `${n(r.netHeatingPowerW, 0)} W × ${n(r.heatingHoursPerDay)} sa × ${SCHOOL_DAYS_PER_MONTH} ÷ (1000 × ${n(r.systemEfficiency, 2)}) = ${n(r.estimatedMonthlyHeatingKwh)} kWh`,
      why: "Watt güçtür, kWh enerjidir. Verim 1'den küçükse yakıtın bir kısmı bacadan ve borulardan kaybolur; ısı pompasında 1'den büyüktür.",
    },
    {
      title: "8. Aylık elektrik enerjisi",
      formula: "E = Güç × günlük saat × gün ÷ 1000",
      calculation: `Lamba ${n(r.estimatedMonthlyLightingKwh)} + cihaz ${n(r.estimatedMonthlyDevicesKwh)} + bekleme ${n(r.estimatedMonthlyStandbyKwh)} = ${n(r.estimatedMonthlyElectricKwh)} kWh`,
      why: "Kapalı görünen cihazlar da prizde bekleme modunda enerji çeker.",
    },
    {
      title: "9. Karbon ayak izi",
      formula: "CO₂ = enerji × emisyon katsayısı",
      calculation: `Aylık ${n(r.monthlyCo2Kg)} kg CO₂ • Eğitim yılı ${n(r.annualCo2Kg, 0)} kg CO₂`,
      why: "Aynı kWh'in karbon etkisi kaynağa göre değişir: kömür > elektrik şebekesi > doğalgaz.",
    },
  ];
  return steps;
}

export function HowWeCalculated({ result }: { result: EnergyCalculationResult }) {
  const steps = buildSteps(result);

  return (
    <details className="group rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
          <BookOpen className="h-5 w-5 text-[#059669]" />
          Nasıl Hesapladık? (adım adım formüller)
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>

      <ol className="mt-4 space-y-3">
        {steps.map((step) => (
          <li key={step.title} className="rounded-xl border border-[#E2E8F0] bg-slate-50/60 p-3.5">
            <p className="text-sm font-semibold text-[#0F172A]">{step.title}</p>
            <p className="mt-1 font-mono text-xs text-[#7C3AED]">{step.formula}</p>
            <p className="mt-1 break-words font-mono text-xs text-slate-800">{step.calculation}</p>
            <p className="mt-1.5 text-xs text-slate-600">
              <span className="font-semibold text-[#059669]">Neden önemli? </span>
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
