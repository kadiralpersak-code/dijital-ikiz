import type { HeatingStyle, LampType, WindowType } from "@prisma/client";

export const WINDOW_TYPE_LABELS: Record<
  WindowType,
  { label: string; uValue: number; description: string }
> = {
  TEK_CAM: {
    label: "Tek Cam",
    uValue: 5.2,
    description: "U = 5,2 W/m²K — Yüksek ısı kaybı",
  },
  CIFT_CAM: {
    label: "Çift Cam",
    uValue: 2.8,
    description: "U = 2,8 W/m²K — Orta düzey yalıtım",
  },
  ISICAM: {
    label: "Isıcam (Low-E)",
    uValue: 1.4,
    description: "U = 1,4 W/m²K — Yüksek yalıtım",
  },
};

export const HEATING_STYLE_LABELS: Record<
  HeatingStyle,
  {
    label: string;
    efficiency: number;
    co2FactorKgPerKwh: number;
    description: string;
  }
> = {
  DOGALGAZ_KAZAN: {
    label: "Doğalgaz Kazan",
    efficiency: 0.9,
    co2FactorKgPerKwh: 0.2,
    description: "Verim η = 0,90 | 0,20 kg CO₂/kWh",
  },
  KOMUR: {
    label: "Kömür",
    efficiency: 0.7,
    co2FactorKgPerKwh: 0.34,
    description: "Verim η = 0,70 | 0,34 kg CO₂/kWh",
  },
  ISI_POMPASI_KLIMA: {
    label: "Isı Pompası / Klima",
    efficiency: 3.0,
    co2FactorKgPerKwh: 0.44,
    description: "COP = 3,00 | 0,44 kg CO₂/kWh (Elektrik)",
  },
  ELEKTRIKLI_ISITICI: {
    label: "Elektrikli Isıtıcı",
    efficiency: 0.98,
    co2FactorKgPerKwh: 0.44,
    description: "Verim η = 0,98 | 0,44 kg CO₂/kWh (Elektrik)",
  },
};

export const LAMP_TYPE_LABELS: Record<
  LampType,
  { label: string; watt: number; description: string }
> = {
  FLORESAN: {
    label: "Floresan",
    watt: 36,
    description: "36 W / adet",
  },
  LED: {
    label: "LED",
    watt: 18,
    description: "18 W / adet (%50 daha verimli)",
  },
};

export const ELECTRICITY_CO2_KG_PER_KWH = 0.44;
export const SCHOOL_DAYS_PER_MONTH = 22;
export const HEATING_HOURS_PER_DAY = 8;
export const WALL_U_VALUE = 0.6; // W/m²K
export const EXTERIOR_WALL_RATIO = 0.35; // Sınıf çevresinin dış cepheye bakan oranı
export const AIR_CHANGE_RATE_PER_HOUR = 0.8; // Havalandırma / sızıntı (h⁻¹)
export const AIR_HEAT_CAPACITY_FACTOR = 0.34; // Wh/(m³·K)
export const INTERNAL_HEAT_GAIN_UTILIZATION = 0.8;

export interface DigitalDevice {
  name: string;
  count: number;
  watt: number;
  daily_hours: number;
}

export const DIGITAL_DEVICE_PRESETS: DigitalDevice[] = [
  { name: "Akıllı Tahta", count: 1, watt: 250, daily_hours: 6 },
  { name: "Bilgisayar", count: 1, watt: 150, daily_hours: 5 },
  { name: "Projeksiyon", count: 1, watt: 280, daily_hours: 3 },
  { name: "Yazıcı", count: 1, watt: 100, daily_hours: 1 },
];

export const SAMPLE_CLASSROOM_DATA = {
  name: "10-A Fen Sınıfı",
  areaM2: 56,
  ceilingHeightM: 3.2,
  windowCount: 4,
  singleWindowAreaM2: 2.2,
  windowType: "TEK_CAM" as WindowType,
  heatingStyle: "DOGALGAZ_KAZAN" as HeatingStyle,
  lampCount: 12,
  lampType: "FLORESAN" as LampType,
  lampDailyHours: 7,
  digitalDevices: [
    { name: "Akıllı Tahta", count: 1, watt: 250, daily_hours: 6 },
    { name: "Öğretmen Bilgisayarı", count: 1, watt: 150, daily_hours: 5 },
    { name: "Projeksiyon", count: 1, watt: 280, daily_hours: 2 },
  ] satisfies DigitalDevice[],
  actualMonthlyEnergyKwh: 890,
};
