import type {
  ClimateRegion,
  FacadeOrientation,
  FloorPosition,
  HeatingStyle,
  LampType,
  WallInsulation,
  WindowType,
} from "@prisma/client";

export const WINDOW_TYPE_LABELS: Record<
  WindowType,
  {
    label: string;
    uValue: number;
    /** Güneş enerjisi geçirgenlik katsayısı (g) */
    gValue: number;
    /** Doğrama kaynaklı hava sızıntısı (saatlik hava değişimi, h⁻¹) */
    infiltrationAch: number;
    description: string;
  }
> = {
  TEK_CAM: {
    label: "Tek Cam",
    uValue: 5.2,
    gValue: 0.85,
    infiltrationAch: 0.9,
    description: "U = 5,2 W/m²K — Yüksek ısı kaybı, sızdıran doğrama",
  },
  CIFT_CAM: {
    label: "Çift Cam",
    uValue: 2.8,
    gValue: 0.75,
    infiltrationAch: 0.6,
    description: "U = 2,8 W/m²K — Orta düzey yalıtım",
  },
  ISICAM: {
    label: "Isıcam (Low-E)",
    uValue: 1.4,
    gValue: 0.6,
    infiltrationAch: 0.4,
    description: "U = 1,4 W/m²K — Yüksek yalıtım, sızdırmaz doğrama",
  },
};

export interface FuelInfo {
  /** Faturadaki birim (m³, kg) */
  unit: string;
  /** Formda gösterilecek ad */
  label: string;
  /** 1 birim yakıtın enerji karşılığı (kWh) */
  kwhPerUnit: number;
}

export const HEATING_STYLE_LABELS: Record<
  HeatingStyle,
  {
    label: string;
    /** Kazan / cihaz verimi (ısı pompası için COP) */
    efficiency: number;
    /** Merkezi sistemlerde boru, kontrol ve dağıtım kayıpları */
    distributionEfficiency: number;
    co2FactorKgPerKwh: number;
    /** Yakıt ayrı faturalanıyorsa birimi; elektrikli sistemlerde null */
    fuel: FuelInfo | null;
    description: string;
  }
> = {
  DOGALGAZ_KAZAN: {
    label: "Doğalgaz Kazan",
    efficiency: 0.9,
    distributionEfficiency: 0.85,
    co2FactorKgPerKwh: 0.2,
    fuel: { unit: "m³", label: "Doğalgaz", kwhPerUnit: 10.64 },
    description: "Verim η = 0,90 | 0,20 kg CO₂/kWh",
  },
  KOMUR: {
    label: "Kömür",
    efficiency: 0.7,
    distributionEfficiency: 0.85,
    co2FactorKgPerKwh: 0.34,
    fuel: { unit: "kg", label: "Kömür", kwhPerUnit: 5.0 },
    description: "Verim η = 0,70 | 0,34 kg CO₂/kWh",
  },
  ISI_POMPASI_KLIMA: {
    label: "Isı Pompası / Klima",
    efficiency: 3.0,
    distributionEfficiency: 1,
    co2FactorKgPerKwh: 0.44,
    fuel: null,
    description: "COP = 3,00 | 0,44 kg CO₂/kWh (Elektrik)",
  },
  ELEKTRIKLI_ISITICI: {
    label: "Elektrikli Isıtıcı",
    efficiency: 0.98,
    distributionEfficiency: 1,
    co2FactorKgPerKwh: 0.44,
    fuel: null,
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

export const WALL_INSULATION_LABELS: Record<
  WallInsulation,
  {
    label: string;
    wallU: number;
    roofU: number;
    floorU: number;
    description: string;
  }
> = {
  YALITIMSIZ: {
    label: "Yalıtımsız (eski bina)",
    wallU: 1.4,
    roofU: 1.2,
    floorU: 1.0,
    description: "Duvar U = 1,4 W/m²K",
  },
  STANDART: {
    label: "Standart yalıtım (TS 825)",
    wallU: 0.6,
    roofU: 0.45,
    floorU: 0.6,
    description: "Duvar U = 0,6 W/m²K",
  },
  MANTOLAMALI: {
    label: "Mantolamalı (güçlendirilmiş)",
    wallU: 0.35,
    roofU: 0.3,
    floorU: 0.4,
    description: "Duvar U = 0,35 W/m²K",
  },
};

export const FLOOR_POSITION_LABELS: Record<
  FloorPosition,
  { label: string; hasRoof: boolean; hasFloor: boolean; description: string }
> = {
  ARA_KAT: {
    label: "Ara kat",
    hasRoof: false,
    hasFloor: false,
    description: "Altı ve üstü ısıtılan sınıf",
  },
  ZEMIN_KAT: {
    label: "Zemin kat",
    hasRoof: false,
    hasFloor: true,
    description: "Döşemeden toprağa ısı kaybı var",
  },
  CATI_KATI: {
    label: "En üst kat (çatı altı)",
    hasRoof: true,
    hasFloor: false,
    description: "Tavandan çatıya ısı kaybı var",
  },
  TEK_KATLI: {
    label: "Tek katlı bina",
    hasRoof: true,
    hasFloor: true,
    description: "Hem döşeme hem çatı kaybı var",
  },
};

export const FACADE_ORIENTATION_LABELS: Record<
  FacadeOrientation,
  { label: string; solarIrradianceW: number }
> = {
  KUZEY: { label: "Kuzey", solarIrradianceW: 25 },
  DOGU: { label: "Doğu", solarIrradianceW: 55 },
  GUNEY: { label: "Güney", solarIrradianceW: 110 },
  BATI: { label: "Batı", solarIrradianceW: 55 },
};

export const MONTH_NAMES = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

/** Eğitim yılı ayları; Eylül ve Haziran yarım ay sayılır (toplam 9 ay). */
export const SCHOOL_MONTHS: { key: string; label: string; weight: number }[] = [
  { key: "EYL", label: "Eylül", weight: 0.5 },
  { key: "EKI", label: "Ekim", weight: 1 },
  { key: "KAS", label: "Kasım", weight: 1 },
  { key: "ARA", label: "Aralık", weight: 1 },
  { key: "OCA", label: "Ocak", weight: 1 },
  { key: "SUB", label: "Şubat", weight: 1 },
  { key: "MAR", label: "Mart", weight: 1 },
  { key: "NIS", label: "Nisan", weight: 1 },
  { key: "MAY", label: "Mayıs", weight: 1 },
  { key: "HAZ", label: "Haziran", weight: 0.5 },
];

/**
 * TS 825'in klasik 4 derece-gün bölgesi. Aylık değerler, bölgeyi temsil eden ilin
 * yaklaşık uzun yıllar ortalama sıcaklığıdır (°C, Eylül → Haziran).
 */
export const CLIMATE_REGION_LABELS: Record<
  ClimateRegion,
  { label: string; cities: string; monthlyTempsC: number[] }
> = {
  BOLGE_1: {
    label: "1. Bölge (ılık)",
    cities: "İzmir, Antalya, Adana, Mersin, Muğla",
    monthlyTempsC: [24, 19.5, 14, 10.5, 9, 9.5, 12, 16, 21, 26],
  },
  BOLGE_2: {
    label: "2. Bölge (ılıman)",
    cities: "İstanbul, Bursa, Samsun, Trabzon, Manisa",
    monthlyTempsC: [21, 16.5, 12, 8.5, 6.5, 6.5, 8, 12, 16.5, 21.5],
  },
  BOLGE_3: {
    label: "3. Bölge (soğuk)",
    cities: "Ankara, Konya, Eskişehir, Kayseri, Malatya",
    monthlyTempsC: [18.5, 13, 6.5, 2, 0.5, 1.5, 6, 11.5, 16, 20.5],
  },
  BOLGE_4: {
    label: "4. Bölge (çok soğuk)",
    cities: "Erzurum, Kars, Ardahan, Ağrı, Sivas",
    monthlyTempsC: [14, 7.5, 0.5, -6.5, -9.5, -8, -2.5, 5.5, 10.5, 15],
  },
};

export const ELECTRICITY_CO2_KG_PER_KWH = 0.44;
export const SCHOOL_DAYS_PER_MONTH = 22;
/** Günlük ders (öğrencili) süresi, saat */
export const LESSON_HOURS_PER_DAY = 7;
export const DEFAULT_HEATING_HOURS_PER_DAY = 10;
export const EXTERIOR_WALL_RATIO = 0.35; // Sınıf çevresinin dış cepheye bakan oranı
export const AIR_HEAT_CAPACITY_FACTOR = 0.34; // Wh/(m³·K)
export const INTERNAL_HEAT_GAIN_UTILIZATION = 0.8;
/** Oturan bir öğrencinin ortama verdiği duyulur ısı (W) */
export const PERSON_SENSIBLE_HEAT_W = 70;
/** Öğrenci başına fiilen sağlanan taze hava (m³/h ≈ 5 l/s) */
export const FRESH_AIR_PER_STUDENT_M3H = 18;
/** Toprağa temas eden döşemede sıcaklık farkı azaltma katsayısı */
export const GROUND_TEMP_FACTOR = 0.5;
/** Çatı arası boşluğu için sıcaklık farkı azaltma katsayısı */
export const ROOF_TEMP_FACTOR = 0.9;
/** Perde, çerçeve ve komşu bina gölgesi için güneş kazancı azaltma katsayısı */
export const SOLAR_SHADING_FACTOR = 0.7;

/** Kapalı cihazların prizde çektiği bekleme gücü (W / adet) */
export const STANDBY_W_PER_DEVICE = 4;
/** Fitil / sızdırmazlık bandı sonrası sızıntı çarpanı */
export const WINDOW_SEALING_INFILTRATION_FACTOR = 0.6;
/** Hareket sensörlü aydınlatmanın lamba süresine etkisi */
export const MOTION_SENSOR_LIGHTING_FACTOR = 0.75;
export const DEFAULT_TARGET_INDOOR_TEMP_C = 21;

/**
 * Varsayılan birim fiyatlar (TL, vergiler dahil yaklaşık). Simülasyon ekranında
 * okulun kendi faturasındaki birim fiyatlarla değiştirilebilir.
 */
export const DEFAULT_ENERGY_PRICES = {
  electricityTlPerKwh: 4.5,
  fuelTlPerUnit: {
    DOGALGAZ_KAZAN: 15,
    KOMUR: 10,
    ISI_POMPASI_KLIMA: 0,
    ELEKTRIKLI_ISITICI: 0,
  } satisfies Record<HeatingStyle, number>,
};

/** İyileştirmelerin yaklaşık yatırım maliyetleri (TL, montaj dahil). */
export const INVESTMENT_COSTS_TL = {
  isicamPerM2: 4500,
  ledPerLamp: 700,
  wallInsulationPerM2: 1500,
  sealingPerWindow: 250,
  heatPumpPerClassroom: 60000,
  motionSensorPerClassroom: 2000,
  smartPlugPerDevice: 400,
};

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
  studentCount: 30,
  heatingHoursPerDay: 10,
  floorPosition: "ARA_KAT" as FloorPosition,
  wallInsulation: "YALITIMSIZ" as WallInsulation,
  facadeOrientation: "DOGU" as FacadeOrientation,
  climateRegion: "BOLGE_2" as ClimateRegion,
  province: "İstanbul",
  district: "",
  actualMonthlyElectricKwh: 150,
  actualMonthlyFuelAmount: 70,
};
