import type { EnergyCalculationResult } from "./energyEngine";
import {
  AIR_HEAT_CAPACITY_FACTOR,
  INTERNAL_HEAT_GAIN_UTILIZATION,
  SCHOOL_DAYS_PER_MONTH,
} from "./constants";

function n(value: number, digits = 1): string {
  return value.toLocaleString("tr-TR", { maximumFractionDigits: digits });
}

/** Kaybı alan ve sıcaklık farkına bölerek kullanılan katsayıyı geri bulur. */
function coefficient(lossW: number, area: number, deltaT: number): number | null {
  if (area <= 0 || deltaT <= 0) return null;
  return lossW / (area * deltaT);
}

export interface CalculationStep {
  title: string;
  formula: string;
  calculation: string;
  why: string;
}

/** Hesabın her adımını formül, öğrencinin sayıları ve açıklamayla üretir. */
export function buildCalculationSteps(r: EnergyCalculationResult): CalculationStep[] {
  const dT = r.deltaTempC;
  const windowU = coefficient(r.windowHeatLossW, r.windowAreaM2, dT);
  const wallU = coefficient(r.wallHeatLossW, r.netExteriorWallAreaM2, dT);
  const ach = dT > 0 ? r.infiltrationHeatLossW / (AIR_HEAT_CAPACITY_FACTOR * r.volumeM3 * dT) : null;
  const freshAir = dT > 0 ? r.occupancyVentilationHeatLossW / (AIR_HEAT_CAPACITY_FACTOR * dT) : null;
  const totalLoss = r.conductionHeatLossW + r.ventilationHeatLossW;

  const steps: CalculationStep[] = [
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
