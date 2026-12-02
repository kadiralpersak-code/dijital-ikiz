import type { HeatingStyle, LampType, WindowType } from "@prisma/client";
import {
  AIR_CHANGE_RATE_PER_HOUR,
  AIR_HEAT_CAPACITY_FACTOR,
  ELECTRICITY_CO2_KG_PER_KWH,
  EXTERIOR_WALL_RATIO,
  HEATING_HOURS_PER_DAY,
  HEATING_STYLE_LABELS,
  INTERNAL_HEAT_GAIN_UTILIZATION,
  LAMP_TYPE_LABELS,
  SCHOOL_DAYS_PER_MONTH,
  WALL_U_VALUE,
  WINDOW_TYPE_LABELS,
  type DigitalDevice,
} from "./constants";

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
  actualMonthlyEnergyKwh: number;
}

export interface SimulationConditions {
  outdoorTempC: number;
  targetIndoorTempC: number;
}

export interface WhatIfOptions {
  upgradeToIsicam?: boolean;
  upgradeToLed?: boolean;
  lowerTempBy2C?: boolean;
}

export interface EnergyCalculationResult {
  deltaTempC: number;
  windowAreaM2: number;
  netExteriorWallAreaM2: number;
  volumeM3: number;
  windowHeatLossW: number;
  wallHeatLossW: number;
  conductionHeatLossW: number;
  ventilationHeatLossW: number;
  internalHeatGainW: number;
  netHeatingPowerW: number;
  estimatedMonthlyHeatingKwh: number;
  estimatedMonthlyLightingKwh: number;
  estimatedMonthlyDevicesKwh: number;
  estimatedMonthlyElectricKwh: number;
  estimatedMonthlyTotalKwh: number;
  actualMonthlyEnergyKwh: number;
  actualVsEstimatedDiffKwh: number;
  actualVsEstimatedDiffPercent: number;
  deviationSeverity: "NORMAL" | "WARNING" | "CRITICAL" | "EFFICIENT";
  deviationDiagnosis: string;
  monthlyCo2Kg: number;
  annualCo2Kg: number;
}

export interface WhatIfComparisonResult {
  baseline: EnergyCalculationResult;
  improved: EnergyCalculationResult;
  scenarioLabel: string;
  hasWhatIf: boolean;
  monthlySavedKwh: number;
  monthlySavedPercent: number;
  monthlySavedCo2Kg: number;
  annualSavedCo2Kg: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function buildDeviationDiagnosis(
  actualKwh: number,
  estimatedKwh: number
): {
  diffKwh: number;
  diffPercent: number;
  severity: "NORMAL" | "WARNING" | "CRITICAL" | "EFFICIENT";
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

  if (diffPercent >= 25) {
    return {
      diffKwh,
      diffPercent,
      severity: "CRITICAL",
      message: `Gerçek tüketiminiz teorik modelden %${Math.abs(diffPercent).toFixed(1)} yüksek (${diffKwh.toFixed(1)} kWh fazlalık): Ciddi yalıtım kaçağı, pencere fitil aşınması veya ders dışı açık bırakılan cihazlar olabilir.`,
    };
  }

  if (diffPercent >= 10) {
    return {
      diffKwh,
      diffPercent,
      severity: "WARNING",
      message: `Gerçek tüketiminiz teorik modelden %${Math.abs(diffPercent).toFixed(1)} yüksek (${diffKwh.toFixed(1)} kWh fazlalık): Yalıtım kaçağı, gereksiz havalandırma veya ders dışı açık bırakılan lamba/cihazlar olabilir.`,
    };
  }

  if (diffPercent <= -10) {
    return {
      diffKwh,
      diffPercent,
      severity: "EFFICIENT",
      message: `Gerçek tüketiminiz teorik modelden %${Math.abs(diffPercent).toFixed(1)} düşük (${Math.abs(diffKwh).toFixed(1)} kWh tasarruf): Sınıfınız güneş kazancı, komşu sınıf yalıtımı veya bilinçli kullanım sayesinde verimli çalışıyor.`,
    };
  }

  return {
    diffKwh,
    diffPercent,
    severity: "NORMAL",
    message: `Gerçek tüketiminiz teorik modelle büyük ölçüde uyumlu (%${Math.abs(diffPercent).toFixed(1)} sapma).`,
  };
}

export function calculateClassroomEnergy(
  classroom: ClassroomPhysicsInput,
  conditions: SimulationConditions
): EnergyCalculationResult {
  const deltaTempC = Math.max(
    0,
    conditions.targetIndoorTempC - conditions.outdoorTempC
  );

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

  // Isı kayıpları (Watt)
  const windowU = WINDOW_TYPE_LABELS[classroom.windowType].uValue;
  const windowHeatLossW = windowAreaM2 * windowU * deltaTempC;
  const wallHeatLossW = netExteriorWallAreaM2 * WALL_U_VALUE * deltaTempC;
  const conductionHeatLossW = windowHeatLossW + wallHeatLossW;

  const ventilationHeatLossW =
    AIR_HEAT_CAPACITY_FACTOR * volumeM3 * AIR_CHANGE_RATE_PER_HOUR * deltaTempC;

  // Elektrik yükleri ve iç ısı kazancı
  const lampWatt = LAMP_TYPE_LABELS[classroom.lampType].watt;
  const totalLampPowerW = classroom.lampCount * lampWatt;
  const totalDevicesPowerW = classroom.digitalDevices.reduce(
    (sum, d) => sum + d.count * d.watt,
    0
  );

  // İç ısı kazancı (aktif ders saatlerindeki elektrikli yüklerin ısıya dönüşen kısmı)
  const effectiveLampGainW =
    classroom.lampDailyHours > 0
      ? totalLampPowerW * Math.min(1, classroom.lampDailyHours / HEATING_HOURS_PER_DAY)
      : 0;
  const effectiveDeviceGainW = classroom.digitalDevices.reduce(
    (sum, d) =>
      sum +
      d.count * d.watt * Math.min(1, d.daily_hours / HEATING_HOURS_PER_DAY),
    0
  );
  const internalHeatGainW =
    INTERNAL_HEAT_GAIN_UTILIZATION * (effectiveLampGainW + effectiveDeviceGainW);

  // Aylık elektrik tüketimi (kWh)
  const estimatedMonthlyLightingKwh =
    (SCHOOL_DAYS_PER_MONTH / 1000) *
    (classroom.lampCount * lampWatt * classroom.lampDailyHours);

  const estimatedMonthlyDevicesKwh =
    (SCHOOL_DAYS_PER_MONTH / 1000) *
    classroom.digitalDevices.reduce(
      (sum, d) => sum + d.count * d.watt * d.daily_hours,
      0
    );

  const estimatedMonthlyElectricKwh =
    estimatedMonthlyLightingKwh + estimatedMonthlyDevicesKwh;

  // Aylık net ısıtma enerjisi (kWh)
  const netHeatingPowerW = Math.max(
    0,
    conductionHeatLossW + ventilationHeatLossW - internalHeatGainW
  );
  const heatingMeta = HEATING_STYLE_LABELS[classroom.heatingStyle];
  const estimatedMonthlyHeatingKwh =
    (netHeatingPowerW * HEATING_HOURS_PER_DAY * SCHOOL_DAYS_PER_MONTH) /
    (1000 * heatingMeta.efficiency);

  const estimatedMonthlyTotalKwh =
    estimatedMonthlyHeatingKwh + estimatedMonthlyElectricKwh;

  // Sapma analizi
  const diagnosis = buildDeviationDiagnosis(
    classroom.actualMonthlyEnergyKwh,
    estimatedMonthlyTotalKwh
  );

  // Karbon ayak izi (kg CO₂)
  const monthlyCo2Kg =
    estimatedMonthlyHeatingKwh * heatingMeta.co2FactorKgPerKwh +
    estimatedMonthlyElectricKwh * ELECTRICITY_CO2_KG_PER_KWH;
  // Eğitim yılı ~9 ay aktif kabul edilir (yıllık okul karbon etkisi)
  const annualCo2Kg = monthlyCo2Kg * 9;

  return {
    deltaTempC: round2(deltaTempC),
    windowAreaM2: round2(windowAreaM2),
    netExteriorWallAreaM2: round2(netExteriorWallAreaM2),
    volumeM3: round2(volumeM3),
    windowHeatLossW: round2(windowHeatLossW),
    wallHeatLossW: round2(wallHeatLossW),
    conductionHeatLossW: round2(conductionHeatLossW),
    ventilationHeatLossW: round2(ventilationHeatLossW),
    internalHeatGainW: round2(internalHeatGainW),
    netHeatingPowerW: round2(netHeatingPowerW),
    estimatedMonthlyHeatingKwh: round2(estimatedMonthlyHeatingKwh),
    estimatedMonthlyLightingKwh: round2(estimatedMonthlyLightingKwh),
    estimatedMonthlyDevicesKwh: round2(estimatedMonthlyDevicesKwh),
    estimatedMonthlyElectricKwh: round2(estimatedMonthlyElectricKwh),
    estimatedMonthlyTotalKwh: round2(estimatedMonthlyTotalKwh),
    actualMonthlyEnergyKwh: round2(classroom.actualMonthlyEnergyKwh),
    actualVsEstimatedDiffKwh: diagnosis.diffKwh,
    actualVsEstimatedDiffPercent: diagnosis.diffPercent,
    deviationSeverity: diagnosis.severity,
    deviationDiagnosis: diagnosis.message,
    monthlyCo2Kg: round2(monthlyCo2Kg),
    annualCo2Kg: round2(annualCo2Kg),
  };
}

export function buildScenarioLabel(whatIf: WhatIfOptions): string {
  const parts: string[] = [];
  if (whatIf.upgradeToIsicam) parts.push("Isıcam");
  if (whatIf.upgradeToLed) parts.push("LED");
  if (whatIf.lowerTempBy2C) parts.push("-2°C Sıcaklık");

  if (parts.length === 0) return "Mevcut Durum";
  return `${parts.join(" + ")} Dönüşümü`;
}

export function runWhatIfComparison(
  classroom: ClassroomPhysicsInput,
  conditions: SimulationConditions,
  whatIf: WhatIfOptions = {}
): WhatIfComparisonResult {
  const baseline = calculateClassroomEnergy(classroom, conditions);

  const hasWhatIf = Boolean(
    whatIf.upgradeToIsicam || whatIf.upgradeToLed || whatIf.lowerTempBy2C
  );

  const modifiedClassroom: ClassroomPhysicsInput = {
    ...classroom,
    windowType: whatIf.upgradeToIsicam ? "ISICAM" : classroom.windowType,
    lampType: whatIf.upgradeToLed ? "LED" : classroom.lampType,
  };

  const modifiedConditions: SimulationConditions = {
    ...conditions,
    targetIndoorTempC: whatIf.lowerTempBy2C
      ? Math.max(15, conditions.targetIndoorTempC - 2)
      : conditions.targetIndoorTempC,
  };

  const improved = hasWhatIf
    ? calculateClassroomEnergy(modifiedClassroom, modifiedConditions)
    : baseline;

  const monthlySavedKwh = round2(
    Math.max(0, baseline.estimatedMonthlyTotalKwh - improved.estimatedMonthlyTotalKwh)
  );
  const monthlySavedPercent =
    baseline.estimatedMonthlyTotalKwh > 0
      ? round2((monthlySavedKwh / baseline.estimatedMonthlyTotalKwh) * 100)
      : 0;
  const monthlySavedCo2Kg = round2(
    Math.max(0, baseline.monthlyCo2Kg - improved.monthlyCo2Kg)
  );
  const annualSavedCo2Kg = round2(monthlySavedCo2Kg * 9);

  return {
    baseline,
    improved,
    scenarioLabel: buildScenarioLabel(whatIf),
    hasWhatIf,
    monthlySavedKwh,
    monthlySavedPercent,
    monthlySavedCo2Kg,
    annualSavedCo2Kg,
  };
}
