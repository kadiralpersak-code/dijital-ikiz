import type {
  ClimateRegion,
  FacadeOrientation,
  FloorPosition,
  HeatingStyle,
  LampType,
  WallInsulation,
  WindowType,
} from "@prisma/client";
import {
  AIR_HEAT_CAPACITY_FACTOR,
  CLIMATE_REGION_LABELS,
  ELECTRICITY_CO2_KG_PER_KWH,
  EXTERIOR_WALL_RATIO,
  FACADE_ORIENTATION_LABELS,
  FLOOR_POSITION_LABELS,
  FRESH_AIR_PER_STUDENT_M3H,
  GROUND_TEMP_FACTOR,
  HEATING_STYLE_LABELS,
  INTERNAL_HEAT_GAIN_UTILIZATION,
  LAMP_TYPE_LABELS,
  DEFAULT_ENERGY_PRICES,
  INVESTMENT_COSTS_TL,
  LESSON_HOURS_PER_DAY,
  MOTION_SENSOR_LIGHTING_FACTOR,
  PERSON_SENSIBLE_HEAT_W,
  ROOF_TEMP_FACTOR,
  SCHOOL_DAYS_PER_MONTH,
  SCHOOL_MONTHS,
  SOLAR_SHADING_FACTOR,
  STANDBY_W_PER_DEVICE,
  WALL_INSULATION_LABELS,
  WINDOW_SEALING_INFILTRATION_FACTOR,
  WINDOW_TYPE_LABELS,
  type DigitalDevice,
} from "./constants";
import type { ModelParameters } from "./referenceValues";
import { fmt } from "./format";

/** Sonuç nesnesinin yapısı değiştiğinde artırılır; eski kayıtlar ayrıntılı gösterilmez. */
export const ENGINE_MODEL_VERSION = 3;

export interface ActualConsumption {
  /** Elektrik faturası (kWh) */
  electricKwh: number;
  /** Yakıt faturasının enerji karşılığı (kWh) */
  fuelKwh: number;
  /** Toplam gerçek tüketim (kWh) */
  totalKwh: number;
  /** Isıtma ve elektrik ayrı ayrı biliniyor mu? */
  hasBreakdown: boolean;
}

export interface ClassroomPhysicsInput {
  areaM2: number;
  ceilingHeightM: number;
  windowCount: number;
  singleWindowAreaM2: number;
  windowType: WindowType;
  heatingStyle: HeatingStyle;
  lampCount: number;
  lampType: LampType;
  lampDailyHours: number;
  digitalDevices: DigitalDevice[];
  studentCount: number;
  heatingHoursPerDay: number;
  floorPosition: FloorPosition;
  wallInsulation: WallInsulation;
  facadeOrientation: FacadeOrientation;
  climateRegion: ClimateRegion;
  actual: ActualConsumption;
  /** Senaryo düzenleyicileri (varsayılan: 1 ve true) */
  infiltrationMultiplier?: number;
  includeStandby?: boolean;
  /** Referans değerlerden gelen emisyon katsayıları ve lamba güçleri */
  parameters?: Pick<ModelParameters, "emission" | "lampWatt">;
}

export interface SimulationConditions {
  outdoorTempC: number;
  targetIndoorTempC: number;
}

export interface WhatIfOptions {
  upgradeToIsicam?: boolean;
  upgradeToLed?: boolean;
  /** Eski istemciler için; lowerTempByC = 2 ile aynı */
  lowerTempBy2C?: boolean;
  /** Termostatı kaç °C düşür (0–4) */
  lowerTempByC?: number;
  addWallInsulation?: boolean;
  sealWindows?: boolean;
  switchToHeatPump?: boolean;
  motionSensorLighting?: boolean;
  eliminateStandby?: boolean;
}

export interface EnergyPrices {
  electricityTlPerKwh: number;
  /** Sınıfın mevcut yakıtının birim fiyatı (TL/m³ veya TL/kg) */
  fuelTlPerUnit: number;
}

export interface InvestmentItem {
  label: string;
  tl: number;
}

export interface CostAnalysis {
  prices: EnergyPrices;
  baselineMonthlyTl: number;
  improvedMonthlyTl: number;
  baselineSeasonTl: number;
  improvedSeasonTl: number;
  annualSavedTl: number;
  investmentItems: InvestmentItem[];
  investmentTl: number;
  /** Yatırım yoksa veya tasarruf yoksa null */
  paybackYears: number | null;
}

export type DeviationSeverity = "NORMAL" | "WARNING" | "CRITICAL" | "EFFICIENT";

export interface EnergyCalculationResult {
  deltaTempC: number;
  heatingHoursPerDay: number;
  /** Kazan/cihaz verimi × dağıtım verimi (ısı pompasında COP) */
  systemEfficiency: number;
  windowAreaM2: number;
  netExteriorWallAreaM2: number;
  volumeM3: number;
  // Kayıplar (W)
  windowHeatLossW: number;
  wallHeatLossW: number;
  roofHeatLossW: number;
  floorHeatLossW: number;
  conductionHeatLossW: number;
  infiltrationHeatLossW: number;
  occupancyVentilationHeatLossW: number;
  ventilationHeatLossW: number;
  // Kazançlar (W, ısıtma süresine yayılmış ortalama)
  peopleHeatGainW: number;
  equipmentHeatGainW: number;
  solarHeatGainW: number;
  totalHeatGainW: number;
  internalHeatGainW: number;
  netHeatingPowerW: number;
  // Aylık enerji (kWh)
  estimatedMonthlyHeatingKwh: number;
  estimatedMonthlyLightingKwh: number;
  estimatedMonthlyDevicesKwh: number;
  estimatedMonthlyStandbyKwh: number;
  estimatedMonthlyElectricKwh: number;
  estimatedMonthlyTotalKwh: number;
  // Gerçek fatura karşılaştırması
  actualMonthlyEnergyKwh: number;
  actualVsEstimatedDiffKwh: number;
  actualVsEstimatedDiffPercent: number;
  deviationSeverity: DeviationSeverity;
  deviationDiagnosis: string;
  // Karbon
  monthlyCo2Kg: number;
  annualCo2Kg: number;
}

export interface SeasonMonth {
  key: string;
  label: string;
  weight: number;
  outdoorTempC: number;
  heatingKwh: number;
  electricKwh: number;
  totalKwh: number;
  co2Kg: number;
}

export interface SeasonEstimate {
  months: SeasonMonth[];
  heatingKwh: number;
  electricKwh: number;
  totalKwh: number;
  co2Kg: number;
}

export interface WhatIfComparisonResult {
  modelVersion: number;
  baseline: EnergyCalculationResult;
  improved: EnergyCalculationResult;
  baselineSeason: SeasonEstimate;
  improvedSeason: SeasonEstimate;
  scenarioLabel: string;
  hasWhatIf: boolean;
  monthlySavedKwh: number;
  monthlySavedPercent: number;
  monthlySavedCo2Kg: number;
  annualSavedKwh: number;
  annualSavedCo2Kg: number;
  cost: CostAnalysis;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function severityFor(diffPercent: number): DeviationSeverity {
  if (diffPercent >= 25) return "CRITICAL";
  if (diffPercent >= 10) return "WARNING";
  if (diffPercent <= -10) return "EFFICIENT";
  return "NORMAL";
}

function percentDiff(actual: number, estimated: number): number | null {
  if (estimated <= 0) return null;
  return round2(((actual - estimated) / estimated) * 100);
}

export function buildDeviationDiagnosis(
  actualKwh: number,
  estimatedKwh: number,
  breakdown?: {
    actualHeatingKwh: number;
    estimatedHeatingKwh: number;
    actualElectricKwh: number;
    estimatedElectricKwh: number;
  }
): {
  diffKwh: number;
  diffPercent: number;
  severity: DeviationSeverity;
  message: string;
} {
  const diffKwh = round2(actualKwh - estimatedKwh);
  if (estimatedKwh <= 0) {
    return {
      diffKwh,
      diffPercent: 0,
      severity: "NORMAL",
      message:
        "Teorik enerji tüketimi sıfır olduğundan sapma oranı hesaplanmadı.",
    };
  }

  const diffPercent = round2((diffKwh / estimatedKwh) * 100);
  const severity = severityFor(diffPercent);
  const abs = fmt(Math.abs(diffPercent), 1);

  let message: string;
  if (severity === "CRITICAL") {
    message = `Gerçek tüketiminiz teorik modelden %${abs} yüksek (${fmt(diffKwh, 1)} kWh fazlalık): Ciddi yalıtım kaçağı, pencere fitil aşınması veya ders dışı açık bırakılan cihazlar olabilir.`;
  } else if (severity === "WARNING") {
    message = `Gerçek tüketiminiz teorik modelden %${abs} yüksek (${fmt(diffKwh, 1)} kWh fazlalık): Yalıtım kaçağı, gereksiz havalandırma veya ders dışı açık bırakılan lamba/cihazlar olabilir.`;
  } else if (severity === "EFFICIENT") {
    message = `Gerçek tüketiminiz teorik modelden %${abs} düşük (${fmt(Math.abs(diffKwh), 1)} kWh tasarruf): Sınıfınız güneş kazancı, komşu sınıf yalıtımı veya bilinçli kullanım sayesinde verimli çalışıyor.`;
  } else {
    message = `Gerçek tüketiminiz teorik modelle büyük ölçüde uyumlu (%${abs} sapma).`;
  }

  if (diffPercent >= 200) {
    message +=
      " Fark olağan dışı büyük: girilen fatura büyük olasılıkla tüm okula ait. Sınıfın payını (ör. okul faturası ÷ ısıtılan sınıf sayısı) girin.";
  }

  if (breakdown) {
    const heatingPct = percentDiff(
      breakdown.actualHeatingKwh,
      breakdown.estimatedHeatingKwh
    );
    const electricPct = percentDiff(
      breakdown.actualElectricKwh,
      breakdown.estimatedElectricKwh
    );
    const parts: string[] = [];
    if (heatingPct !== null) {
      parts.push(`ısıtmada %${heatingPct > 0 ? "+" : ""}${fmt(heatingPct, 1)}`);
    }
    if (electricPct !== null) {
      parts.push(`elektrikte %${electricPct > 0 ? "+" : ""}${fmt(electricPct, 1)}`);
    }
    if (parts.length > 0) {
      message += ` Ayrıntı: ${parts.join(", ")} sapma.`;
      if (
        heatingPct !== null &&
        electricPct !== null &&
        Math.max(heatingPct, electricPct) >= 10
      ) {
        message +=
          heatingPct >= electricPct
            ? " Fark daha çok ısıtmadan geliyor: pencere fitilleri, termostat ayarı ve kapı/pencere açık kalma süresini kontrol edin."
            : " Fark daha çok elektrikten geliyor: teneffüste ve ders sonrasında açık kalan lamba ve cihazları kontrol edin.";
      }
    }
  }

  return { diffKwh, diffPercent, severity, message };
}

interface HeatBalance {
  deltaTempC: number;
  heatingHours: number;
  volumeM3: number;
  windowAreaM2: number;
  netExteriorWallAreaM2: number;
  windowHeatLossW: number;
  wallHeatLossW: number;
  roofHeatLossW: number;
  floorHeatLossW: number;
  conductionHeatLossW: number;
  infiltrationHeatLossW: number;
  occupancyVentilationHeatLossW: number;
  ventilationHeatLossW: number;
  peopleHeatGainW: number;
  equipmentHeatGainW: number;
  solarHeatGainW: number;
  totalHeatGainW: number;
  internalHeatGainW: number;
  netHeatingPowerW: number;
  lightingKwh: number;
  devicesKwh: number;
  standbyKwh: number;
  electricKwh: number;
  heatingKwh: number;
  systemEfficiency: number;
  co2Kg: number;
}

/** Isınma kaynağının emisyon katsayısı; elektrikli sistemler şebeke katsayısını kullanır. */
function heatingCo2Factor(classroom: ClassroomPhysicsInput): number {
  const e = classroom.parameters?.emission;
  if (!e) return HEATING_STYLE_LABELS[classroom.heatingStyle].co2FactorKgPerKwh;
  switch (classroom.heatingStyle) {
    case "DOGALGAZ_KAZAN":
      return e.naturalGas;
    case "KOMUR":
      return e.coal;
    default:
      return e.electricity;
  }
}

/** Tek bir dış sıcaklık için sınıfın ısı dengesini ve aylık enerji ihtiyacını hesaplar. */
function computeHeatBalance(
  classroom: ClassroomPhysicsInput,
  outdoorTempC: number,
  targetIndoorTempC: number
): HeatBalance {
  const deltaTempC = Math.max(0, targetIndoorTempC - outdoorTempC);
  const heatingHours = Math.max(1, classroom.heatingHoursPerDay);
  // Isıtma süresinin ne kadarında sınıf dolu?
  const occupancyRatio = Math.min(1, LESSON_HOURS_PER_DAY / heatingHours);

  const windowMeta = WINDOW_TYPE_LABELS[classroom.windowType];
  const insulation = WALL_INSULATION_LABELS[classroom.wallInsulation];
  const floorMeta = FLOOR_POSITION_LABELS[classroom.floorPosition];
  const heatingMeta = HEATING_STYLE_LABELS[classroom.heatingStyle];

  // Geometri
  const volumeM3 = classroom.areaM2 * classroom.ceilingHeightM;
  const windowAreaM2 = classroom.windowCount * classroom.singleWindowAreaM2;
  const approxPerimeterM = 4 * Math.sqrt(Math.max(1, classroom.areaM2));
  const grossExteriorWallAreaM2 =
    approxPerimeterM * classroom.ceilingHeightM * EXTERIOR_WALL_RATIO;
  const netExteriorWallAreaM2 = Math.max(
    0,
    grossExteriorWallAreaM2 - windowAreaM2
  );

  // İletim kayıpları (W) — Q = U · A · ΔT
  const windowHeatLossW = windowAreaM2 * windowMeta.uValue * deltaTempC;
  const wallHeatLossW = netExteriorWallAreaM2 * insulation.wallU * deltaTempC;
  const roofHeatLossW = floorMeta.hasRoof
    ? classroom.areaM2 * insulation.roofU * deltaTempC * ROOF_TEMP_FACTOR
    : 0;
  const floorHeatLossW = floorMeta.hasFloor
    ? classroom.areaM2 * insulation.floorU * deltaTempC * GROUND_TEMP_FACTOR
    : 0;
  const conductionHeatLossW =
    windowHeatLossW + wallHeatLossW + roofHeatLossW + floorHeatLossW;

  // Havalandırma kayıpları (W) — Q = 0,34 · V̇ · ΔT
  const infiltrationAch =
    windowMeta.infiltrationAch * (classroom.infiltrationMultiplier ?? 1);
  const infiltrationHeatLossW =
    AIR_HEAT_CAPACITY_FACTOR * volumeM3 * infiltrationAch * deltaTempC;
  const freshAirM3h =
    classroom.studentCount * FRESH_AIR_PER_STUDENT_M3H * occupancyRatio;
  const occupancyVentilationHeatLossW =
    AIR_HEAT_CAPACITY_FACTOR * freshAirM3h * deltaTempC;
  const ventilationHeatLossW =
    infiltrationHeatLossW + occupancyVentilationHeatLossW;

  // Elektrik yükleri
  const totalLampPowerW =
    classroom.lampCount *
    (classroom.parameters?.lampWatt[classroom.lampType] ??
      LAMP_TYPE_LABELS[classroom.lampType].watt);

  // Isı kazançları (ısıtma süresine yayılmış ortalama W)
  const peopleHeatGainW =
    classroom.studentCount * PERSON_SENSIBLE_HEAT_W * occupancyRatio;
  const lampGainW =
    totalLampPowerW * Math.min(1, classroom.lampDailyHours / heatingHours);
  const deviceGainW = classroom.digitalDevices.reduce(
    (sum, d) =>
      sum + d.count * d.watt * Math.min(1, d.daily_hours / heatingHours),
    0
  );
  const equipmentHeatGainW = lampGainW + deviceGainW;
  const solarHeatGainW =
    windowAreaM2 *
    FACADE_ORIENTATION_LABELS[classroom.facadeOrientation].solarIrradianceW *
    windowMeta.gValue *
    SOLAR_SHADING_FACTOR;
  const totalHeatGainW = peopleHeatGainW + equipmentHeatGainW + solarHeatGainW;
  const internalHeatGainW = INTERNAL_HEAT_GAIN_UTILIZATION * totalHeatGainW;

  // Aylık elektrik tüketimi (kWh)
  const lightingKwh =
    (SCHOOL_DAYS_PER_MONTH / 1000) * totalLampPowerW * classroom.lampDailyHours;
  const devicesKwh =
    (SCHOOL_DAYS_PER_MONTH / 1000) *
    classroom.digitalDevices.reduce(
      (sum, d) => sum + d.count * d.watt * d.daily_hours,
      0
    );
  // Ders dışında prizde bekleyen cihazların tüketimi (30 gün × 24 saat − kullanım)
  const standbyKwh =
    classroom.includeStandby === false
      ? 0
      : (STANDBY_W_PER_DEVICE / 1000) *
        classroom.digitalDevices.reduce(
          (sum, d) =>
            sum + d.count * Math.max(0, 30 * 24 - SCHOOL_DAYS_PER_MONTH * d.daily_hours),
          0
        );
  const electricKwh = lightingKwh + devicesKwh + standbyKwh;

  // Aylık net ısıtma enerjisi (kWh) — kazan/cihaz ve dağıtım verimi dahil
  const netHeatingPowerW = Math.max(
    0,
    conductionHeatLossW + ventilationHeatLossW - internalHeatGainW
  );
  const systemEfficiency =
    heatingMeta.efficiency * heatingMeta.distributionEfficiency;
  const heatingKwh =
    (netHeatingPowerW * heatingHours * SCHOOL_DAYS_PER_MONTH) /
    (1000 * systemEfficiency);

  const co2Kg =
    heatingKwh * heatingCo2Factor(classroom) +
    electricKwh * (classroom.parameters?.emission.electricity ?? ELECTRICITY_CO2_KG_PER_KWH);

  return {
    deltaTempC,
    heatingHours,
    volumeM3,
    windowAreaM2,
    netExteriorWallAreaM2,
    windowHeatLossW,
    wallHeatLossW,
    roofHeatLossW,
    floorHeatLossW,
    conductionHeatLossW,
    infiltrationHeatLossW,
    occupancyVentilationHeatLossW,
    ventilationHeatLossW,
    peopleHeatGainW,
    equipmentHeatGainW,
    solarHeatGainW,
    totalHeatGainW,
    internalHeatGainW,
    netHeatingPowerW,
    lightingKwh,
    devicesKwh,
    standbyKwh,
    electricKwh,
    heatingKwh,
    systemEfficiency,
    co2Kg,
  };
}

export function calculateClassroomEnergy(
  classroom: ClassroomPhysicsInput,
  conditions: SimulationConditions
): EnergyCalculationResult {
  const b = computeHeatBalance(
    classroom,
    conditions.outdoorTempC,
    conditions.targetIndoorTempC
  );
  const totalKwh = b.heatingKwh + b.electricKwh;

  // Sapma analizi (yakıt ayrı faturalanıyorsa ısıtma/elektrik ayrıntısı da verilir)
  const actual = classroom.actual;
  const diagnosis = buildDeviationDiagnosis(
    actual.totalKwh,
    totalKwh,
    actual.hasBreakdown && HEATING_STYLE_LABELS[classroom.heatingStyle].fuel
      ? {
          actualHeatingKwh: actual.fuelKwh,
          estimatedHeatingKwh: b.heatingKwh,
          actualElectricKwh: actual.electricKwh,
          estimatedElectricKwh: b.electricKwh,
        }
      : undefined
  );

  return {
    deltaTempC: round2(b.deltaTempC),
    heatingHoursPerDay: b.heatingHours,
    systemEfficiency: round2(b.systemEfficiency),
    windowAreaM2: round2(b.windowAreaM2),
    netExteriorWallAreaM2: round2(b.netExteriorWallAreaM2),
    volumeM3: round2(b.volumeM3),
    windowHeatLossW: round2(b.windowHeatLossW),
    wallHeatLossW: round2(b.wallHeatLossW),
    roofHeatLossW: round2(b.roofHeatLossW),
    floorHeatLossW: round2(b.floorHeatLossW),
    conductionHeatLossW: round2(b.conductionHeatLossW),
    infiltrationHeatLossW: round2(b.infiltrationHeatLossW),
    occupancyVentilationHeatLossW: round2(b.occupancyVentilationHeatLossW),
    ventilationHeatLossW: round2(b.ventilationHeatLossW),
    peopleHeatGainW: round2(b.peopleHeatGainW),
    equipmentHeatGainW: round2(b.equipmentHeatGainW),
    solarHeatGainW: round2(b.solarHeatGainW),
    totalHeatGainW: round2(b.totalHeatGainW),
    internalHeatGainW: round2(b.internalHeatGainW),
    netHeatingPowerW: round2(b.netHeatingPowerW),
    estimatedMonthlyHeatingKwh: round2(b.heatingKwh),
    estimatedMonthlyLightingKwh: round2(b.lightingKwh),
    estimatedMonthlyDevicesKwh: round2(b.devicesKwh),
    estimatedMonthlyStandbyKwh: round2(b.standbyKwh),
    estimatedMonthlyElectricKwh: round2(b.electricKwh),
    estimatedMonthlyTotalKwh: round2(totalKwh),
    actualMonthlyEnergyKwh: round2(actual.totalKwh),
    actualVsEstimatedDiffKwh: diagnosis.diffKwh,
    actualVsEstimatedDiffPercent: diagnosis.diffPercent,
    deviationSeverity: diagnosis.severity,
    deviationDiagnosis: diagnosis.message,
    monthlyCo2Kg: round2(b.co2Kg),
    annualCo2Kg: estimateSeason(classroom, conditions.targetIndoorTempC).co2Kg,
  };
}

/**
 * Bölgenin aylık ortalama sıcaklıklarıyla eğitim yılı boyunca (Eylül–Haziran)
 * tüketimi ay ay hesaplar. Eylül ve Haziran yarım ay sayılır.
 */
export function estimateSeason(
  classroom: ClassroomPhysicsInput,
  targetIndoorTempC: number
): SeasonEstimate {
  const temps = CLIMATE_REGION_LABELS[classroom.climateRegion].monthlyTempsC;

  const months: SeasonMonth[] = SCHOOL_MONTHS.map((month, i) => {
    const outdoorTempC = temps[i];
    const b = computeHeatBalance(classroom, outdoorTempC, targetIndoorTempC);
    return {
      key: month.key,
      label: month.label,
      weight: month.weight,
      outdoorTempC,
      heatingKwh: round2(b.heatingKwh * month.weight),
      electricKwh: round2(b.electricKwh * month.weight),
      totalKwh: round2((b.heatingKwh + b.electricKwh) * month.weight),
      co2Kg: round2(b.co2Kg * month.weight),
    };
  });

  const sum = (key: "heatingKwh" | "electricKwh" | "totalKwh" | "co2Kg") =>
    round2(months.reduce((acc, m) => acc + m[key], 0));

  return {
    months,
    heatingKwh: sum("heatingKwh"),
    electricKwh: sum("electricKwh"),
    totalKwh: sum("totalKwh"),
    co2Kg: sum("co2Kg"),
  };
}

function resolveTempDrop(whatIf: WhatIfOptions): number {
  if (typeof whatIf.lowerTempByC === "number" && whatIf.lowerTempByC > 0) {
    return Math.min(4, whatIf.lowerTempByC);
  }
  return whatIf.lowerTempBy2C ? 2 : 0;
}

export function buildScenarioLabel(whatIf: WhatIfOptions): string {
  const parts: string[] = [];
  const drop = resolveTempDrop(whatIf);
  if (whatIf.upgradeToIsicam) parts.push("Isıcam");
  if (whatIf.upgradeToLed) parts.push("LED");
  if (drop > 0) parts.push(`Termostat -${drop.toLocaleString("tr-TR")}°C`);
  if (whatIf.addWallInsulation) parts.push("Mantolama");
  if (whatIf.sealWindows) parts.push("Pencere Fitili");
  if (whatIf.switchToHeatPump) parts.push("Isı Pompası");
  if (whatIf.motionSensorLighting) parts.push("Hareket Sensörü");
  if (whatIf.eliminateStandby) parts.push("Bekleme Modu Kapatma");

  if (parts.length === 0) return "Mevcut Durum";
  return `${parts.join(" + ")} Dönüşümü`;
}

export function hasAnyWhatIf(whatIf: WhatIfOptions): boolean {
  return buildScenarioLabel(whatIf) !== "Mevcut Durum";
}

/** Senaryoyu sınıf modeline ve koşullara uygular. */
export function applyWhatIf(
  classroom: ClassroomPhysicsInput,
  conditions: SimulationConditions,
  whatIf: WhatIfOptions
): { classroom: ClassroomPhysicsInput; conditions: SimulationConditions } {
  const drop = resolveTempDrop(whatIf);
  return {
    classroom: {
      ...classroom,
      windowType: whatIf.upgradeToIsicam ? "ISICAM" : classroom.windowType,
      lampType: whatIf.upgradeToLed ? "LED" : classroom.lampType,
      wallInsulation: whatIf.addWallInsulation
        ? "MANTOLAMALI"
        : classroom.wallInsulation,
      heatingStyle: whatIf.switchToHeatPump
        ? "ISI_POMPASI_KLIMA"
        : classroom.heatingStyle,
      lampDailyHours: whatIf.motionSensorLighting
        ? classroom.lampDailyHours * MOTION_SENSOR_LIGHTING_FACTOR
        : classroom.lampDailyHours,
      infiltrationMultiplier:
        (classroom.infiltrationMultiplier ?? 1) *
        (whatIf.sealWindows ? WINDOW_SEALING_INFILTRATION_FACTOR : 1),
      includeStandby: whatIf.eliminateStandby ? false : classroom.includeStandby,
    },
    conditions: {
      ...conditions,
      targetIndoorTempC: Math.max(15, conditions.targetIndoorTempC - drop),
    },
  };
}

/**
 * Isıtma ve elektrik kWh değerlerini TL'ye çevirir. Yakıt fiyatı sınıfın mevcut
 * yakıtı içindir; elektrikli sistemlerde (ör. ısı pompası senaryosu) ısıtma
 * elektrik fiyatıyla hesaplanır.
 */
export function energyCostTl(
  heatingStyle: ClassroomPhysicsInput["heatingStyle"],
  heatingKwh: number,
  electricKwh: number,
  prices: EnergyPrices
): number {
  const fuel = HEATING_STYLE_LABELS[heatingStyle].fuel;
  const heatingTl = fuel
    ? (heatingKwh / fuel.kwhPerUnit) * prices.fuelTlPerUnit
    : heatingKwh * prices.electricityTlPerKwh;
  return heatingTl + electricKwh * prices.electricityTlPerKwh;
}

export function buildInvestmentItems(
  classroom: ClassroomPhysicsInput,
  whatIf: WhatIfOptions,
  costs: ModelParameters["investment"] = INVESTMENT_COSTS_TL
): InvestmentItem[] {
  const items: InvestmentItem[] = [];
  const windowArea = classroom.windowCount * classroom.singleWindowAreaM2;
  const wallArea = Math.max(
    0,
    4 *
      Math.sqrt(Math.max(1, classroom.areaM2)) *
      classroom.ceilingHeightM *
      EXTERIOR_WALL_RATIO -
      windowArea
  );
  const deviceCount = classroom.digitalDevices.reduce((s, d) => s + d.count, 0);

  if (whatIf.upgradeToIsicam && classroom.windowType !== "ISICAM") {
    items.push({ label: "Isıcam pencere", tl: windowArea * costs.isicamPerM2 });
  }
  if (whatIf.upgradeToLed && classroom.lampType !== "LED") {
    items.push({ label: "LED armatür", tl: classroom.lampCount * costs.ledPerLamp });
  }
  if (whatIf.addWallInsulation && classroom.wallInsulation !== "MANTOLAMALI") {
    items.push({ label: "Dış cephe mantolama", tl: wallArea * costs.wallInsulationPerM2 });
  }
  if (whatIf.sealWindows) {
    items.push({ label: "Pencere fitili", tl: classroom.windowCount * costs.sealingPerWindow });
  }
  if (whatIf.switchToHeatPump && classroom.heatingStyle !== "ISI_POMPASI_KLIMA") {
    items.push({ label: "Isı pompası (klima)", tl: costs.heatPumpPerClassroom });
  }
  if (whatIf.motionSensorLighting && classroom.lampCount > 0) {
    items.push({ label: "Hareket sensörü", tl: costs.motionSensorPerClassroom });
  }
  if (whatIf.eliminateStandby && deviceCount > 0) {
    items.push({ label: "Zamanlayıcılı priz", tl: deviceCount * costs.smartPlugPerDevice });
  }
  return items.map((i) => ({ ...i, tl: round2(i.tl) }));
}

export function defaultPricesFor(
  heatingStyle: ClassroomPhysicsInput["heatingStyle"]
): EnergyPrices {
  return {
    electricityTlPerKwh: DEFAULT_ENERGY_PRICES.electricityTlPerKwh,
    fuelTlPerUnit: DEFAULT_ENERGY_PRICES.fuelTlPerUnit[heatingStyle],
  };
}

export function runWhatIfComparison(
  classroom: ClassroomPhysicsInput,
  conditions: SimulationConditions,
  whatIf: WhatIfOptions = {},
  prices: EnergyPrices = defaultPricesFor(classroom.heatingStyle),
  investmentCosts: ModelParameters["investment"] = INVESTMENT_COSTS_TL
): WhatIfComparisonResult {
  const baseline = calculateClassroomEnergy(classroom, conditions);
  const baselineSeason = estimateSeason(classroom, conditions.targetIndoorTempC);

  const hasWhatIf = hasAnyWhatIf(whatIf);
  const modified = applyWhatIf(classroom, conditions, whatIf);

  const improved = hasWhatIf
    ? calculateClassroomEnergy(modified.classroom, modified.conditions)
    : baseline;
  const improvedSeason = hasWhatIf
    ? estimateSeason(modified.classroom, modified.conditions.targetIndoorTempC)
    : baselineSeason;

  // Farklar işaretlidir: eksi değer, senaryonun tüketimi artırdığı anlamına gelir
  // (ör. kışın LED ve hareket sensörü lamba ısısını azaltır, ısıtma bunu telafi eder).
  const monthlySavedKwh = round2(
    baseline.estimatedMonthlyTotalKwh - improved.estimatedMonthlyTotalKwh
  );
  const monthlySavedPercent =
    baseline.estimatedMonthlyTotalKwh > 0
      ? round2((monthlySavedKwh / baseline.estimatedMonthlyTotalKwh) * 100)
      : 0;
  const monthlySavedCo2Kg = round2(baseline.monthlyCo2Kg - improved.monthlyCo2Kg);
  const annualSavedKwh = round2(baselineSeason.totalKwh - improvedSeason.totalKwh);
  const annualSavedCo2Kg = round2(baselineSeason.co2Kg - improvedSeason.co2Kg);

  // Maliyet ve geri ödeme analizi
  const baseStyle = classroom.heatingStyle;
  const newStyle = modified.classroom.heatingStyle;
  const baselineMonthlyTl = energyCostTl(
    baseStyle,
    baseline.estimatedMonthlyHeatingKwh,
    baseline.estimatedMonthlyElectricKwh,
    prices
  );
  const improvedMonthlyTl = energyCostTl(
    newStyle,
    improved.estimatedMonthlyHeatingKwh,
    improved.estimatedMonthlyElectricKwh,
    prices
  );
  const baselineSeasonTl = energyCostTl(
    baseStyle,
    baselineSeason.heatingKwh,
    baselineSeason.electricKwh,
    prices
  );
  const improvedSeasonTl = energyCostTl(
    newStyle,
    improvedSeason.heatingKwh,
    improvedSeason.electricKwh,
    prices
  );
  const annualSavedTl = baselineSeasonTl - improvedSeasonTl;
  const investmentItems = hasWhatIf
    ? buildInvestmentItems(classroom, whatIf, investmentCosts)
    : [];
  const investmentTl = investmentItems.reduce((sum, i) => sum + i.tl, 0);
  const paybackYears =
    investmentTl > 0 && annualSavedTl > 0
      ? round2(investmentTl / annualSavedTl)
      : null;

  return {
    modelVersion: ENGINE_MODEL_VERSION,
    baseline,
    improved,
    baselineSeason,
    improvedSeason,
    scenarioLabel: buildScenarioLabel(whatIf),
    hasWhatIf,
    monthlySavedKwh,
    monthlySavedPercent,
    monthlySavedCo2Kg,
    annualSavedKwh,
    annualSavedCo2Kg,
    cost: {
      prices,
      baselineMonthlyTl: round2(baselineMonthlyTl),
      improvedMonthlyTl: round2(improvedMonthlyTl),
      baselineSeasonTl: round2(baselineSeasonTl),
      improvedSeasonTl: round2(improvedSeasonTl),
      annualSavedTl: round2(annualSavedTl),
      investmentItems,
      investmentTl: round2(investmentTl),
      paybackYears,
    },
  };
}

/**
 * Takvim ayı (1–12) için modelin tahmin ettiği toplam tüketim. Dış sıcaklık
 * verilirse (ör. o ayın ölçülmüş ortalaması) o kullanılır; verilmezse iklim
 * bölgesinin uzun yıllar ortalaması. Yaz tatili (Temmuz, Ağustos) için null döner.
 */
export function estimateCalendarMonthKwh(
  classroom: ClassroomPhysicsInput,
  calendarMonth: number,
  targetIndoorTempC: number,
  outdoorTempC?: number
): number | null {
  const schoolIndex = calendarMonth >= 9 ? calendarMonth - 9 : calendarMonth + 3;
  if (schoolIndex < 0 || schoolIndex > 9) return null;
  if (outdoorTempC === undefined) {
    const season = estimateSeason(classroom, targetIndoorTempC);
    return season.months[schoolIndex]?.totalKwh ?? null;
  }
  const b = computeHeatBalance(classroom, outdoorTempC, targetIndoorTempC);
  return round2((b.heatingKwh + b.electricKwh) * SCHOOL_MONTHS[schoolIndex].weight);
}
