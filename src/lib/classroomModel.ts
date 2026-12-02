import type { Classroom, HeatingStyle, Prisma } from "@prisma/client";
import { HEATING_STYLE_LABELS, type DigitalDevice } from "./constants";
import type { ActualConsumption, ClassroomPhysicsInput } from "./energyEngine";
import { digitalDeviceSchema, type ClassroomInput } from "./validation";
import { resolveCoordinates } from "./weather";
import type { ModelParameters } from "./referenceValues";

/** Veritabanındaki JSON cihaz listesini doğrulayarak okur; bozuk kayıtları atlar. */
export function parseDigitalDevices(value: unknown): DigitalDevice[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = digitalDeviceSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Elektrik (kWh) ve yakıt miktarından (m³ / kg) toplam gerçek tüketimi (kWh) hesaplar. */
export function computeActualTotalKwh(
  heatingStyle: HeatingStyle,
  electricKwh: number,
  fuelAmount: number
): number {
  const fuel = HEATING_STYLE_LABELS[heatingStyle].fuel;
  const fuelKwh = fuel ? fuelAmount * fuel.kwhPerUnit : 0;
  return Math.round((electricKwh + fuelKwh) * 100) / 100;
}

type ConsumptionFields = Pick<
  Classroom,
  | "heatingStyle"
  | "actualMonthlyEnergyKwh"
  | "actualMonthlyElectricKwh"
  | "actualMonthlyFuelAmount"
>;

/**
 * Gerçek tüketimi çözümler. Elektrik ve yakıt alanları boşsa (eski kayıt) yalnızca
 * toplam değer kullanılır ve ısıtma/elektrik ayrıntısı verilmez.
 */
export function resolveActualConsumption(c: ConsumptionFields): ActualConsumption {
  const fuel = HEATING_STYLE_LABELS[c.heatingStyle].fuel;
  const isLegacy = c.actualMonthlyElectricKwh === 0 && c.actualMonthlyFuelAmount === 0;

  if (isLegacy) {
    return {
      electricKwh: 0,
      fuelKwh: 0,
      totalKwh: c.actualMonthlyEnergyKwh,
      hasBreakdown: false,
    };
  }

  const fuelKwh = fuel ? c.actualMonthlyFuelAmount * fuel.kwhPerUnit : 0;
  return {
    electricKwh: c.actualMonthlyElectricKwh,
    fuelKwh,
    totalKwh: c.actualMonthlyElectricKwh + fuelKwh,
    hasBreakdown: fuel !== null,
  };
}

export function toPhysicsInput(
  c: Classroom,
  parameters?: Pick<ModelParameters, "emission" | "lampWatt">
): ClassroomPhysicsInput {
  return {
    parameters,
    areaM2: c.areaM2,
    ceilingHeightM: c.ceilingHeightM,
    windowCount: c.windowCount,
    singleWindowAreaM2: c.singleWindowAreaM2,
    windowType: c.windowType,
    heatingStyle: c.heatingStyle,
    lampCount: c.lampCount,
    lampType: c.lampType,
    lampDailyHours: c.lampDailyHours,
    digitalDevices: parseDigitalDevices(c.digitalDevices),
    studentCount: c.studentCount,
    heatingHoursPerDay: c.heatingHoursPerDay,
    floorPosition: c.floorPosition,
    wallInsulation: c.wallInsulation,
    facadeOrientation: c.facadeOrientation,
    climateRegion: c.climateRegion,
    actual: resolveActualConsumption(c),
  };
}

/** Doğrulanmış form verisini veritabanı alanlarına çevirir (toplam kWh sunucuda hesaplanır). */
export function toClassroomData(data: ClassroomInput) {
  const hasFuel = HEATING_STYLE_LABELS[data.heatingStyle].fuel !== null;
  const fuelAmount = hasFuel ? data.actualMonthlyFuelAmount : 0;
  return {
    name: data.name,
    areaM2: data.areaM2,
    ceilingHeightM: data.ceilingHeightM,
    windowCount: data.windowCount,
    singleWindowAreaM2: data.singleWindowAreaM2,
    windowType: data.windowType,
    heatingStyle: data.heatingStyle,
    lampCount: data.lampCount,
    lampType: data.lampType,
    lampDailyHours: data.lampDailyHours,
    digitalDevices: data.digitalDevices as unknown as Prisma.InputJsonValue,
    studentCount: data.studentCount,
    heatingHoursPerDay: data.heatingHoursPerDay,
    floorPosition: data.floorPosition,
    wallInsulation: data.wallInsulation,
    facadeOrientation: data.facadeOrientation,
    climateRegion: data.climateRegion,
    actualMonthlyElectricKwh: data.actualMonthlyElectricKwh,
    actualMonthlyFuelAmount: fuelAmount,
    actualMonthlyEnergyKwh: computeActualTotalKwh(
      data.heatingStyle,
      data.actualMonthlyElectricKwh,
      fuelAmount
    ),
  };
}

type LocationFields = Pick<Classroom, "province" | "district" | "latitude" | "longitude">;

/**
 * Formdaki il/ilçeyi koordinata çevirir. İl/ilçe değişmediyse kayıtlı koordinat
 * yeniden kullanılır; böylece her kayıtta dış servise gidilmez.
 */
export async function resolveClassroomLocation(
  data: Pick<ClassroomInput, "province" | "district">,
  previous?: LocationFields | null
): Promise<LocationFields> {
  if (!data.province) {
    return { province: null, district: null, latitude: null, longitude: null };
  }
  const district = data.district || null;
  if (
    previous &&
    previous.province === data.province &&
    (previous.district ?? null) === district &&
    previous.latitude !== null &&
    previous.longitude !== null
  ) {
    return { ...previous, district };
  }
  const coords = await resolveCoordinates(data.province, district);
  return {
    province: data.province,
    district,
    latitude: coords?.latitude ?? null,
    longitude: coords?.longitude ?? null,
  };
}

/** Simülasyon anındaki sınıf bilgileri; rapor sınıf sonradan düzenlense de bunu gösterir. */
export interface ClassroomSnapshot {
  name: string;
  areaM2: number;
  ceilingHeightM: number;
  windowCount: number;
  singleWindowAreaM2: number;
  windowType: Classroom["windowType"];
  heatingStyle: Classroom["heatingStyle"];
  lampCount: number;
  lampType: Classroom["lampType"];
  lampDailyHours: number;
  digitalDevices: DigitalDevice[];
  studentCount: number;
  heatingHoursPerDay: number;
  floorPosition: Classroom["floorPosition"];
  wallInsulation: Classroom["wallInsulation"];
  facadeOrientation: Classroom["facadeOrientation"];
  climateRegion: Classroom["climateRegion"];
  province: string | null;
  district: string | null;
}

export function toClassroomSnapshot(c: Classroom): ClassroomSnapshot {
  return {
    name: c.name,
    areaM2: c.areaM2,
    ceilingHeightM: c.ceilingHeightM,
    windowCount: c.windowCount,
    singleWindowAreaM2: c.singleWindowAreaM2,
    windowType: c.windowType,
    heatingStyle: c.heatingStyle,
    lampCount: c.lampCount,
    lampType: c.lampType,
    lampDailyHours: c.lampDailyHours,
    digitalDevices: parseDigitalDevices(c.digitalDevices),
    studentCount: c.studentCount,
    heatingHoursPerDay: c.heatingHoursPerDay,
    floorPosition: c.floorPosition,
    wallInsulation: c.wallInsulation,
    facadeOrientation: c.facadeOrientation,
    climateRegion: c.climateRegion,
    province: c.province,
    district: c.district,
  };
}
