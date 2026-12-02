/**
 * Piyasaya ve zamana bağlı referans değerler: enerji fiyatları, emisyon katsayıları,
 * yatırım maliyetleri ve ortalama cihaz güçleri. Fiziksel sabitler (U değerleri vb.)
 * burada değil, constants.ts içindedir.
 *
 * Varsayılanlar koddadır; bir yönetici değeri güncellediğinde veritabanındaki
 * reference_values satırı varsayılanın yerine geçer.
 */
import type { HeatingStyle, LampType } from "@prisma/client";

export type ReferenceCategory = "FIYAT" | "EMISYON" | "YATIRIM" | "CIHAZ";

export interface ReferenceDefinition {
  key: string;
  category: ReferenceCategory;
  label: string;
  unit: string;
  defaultValue: number;
  min: number;
  max: number;
  defaultSource: string;
  defaultSourceUrl: string | null;
}

/** Varsayılan değerlerin koda girildiği tarih (eskime uyarısı bu tarihten sayılır). */
export const DEFAULTS_RECORDED_AT = new Date("2026-12-02T00:00:00+03:00");
export const STALE_AFTER_DAYS = 90;

const EPDK_TARIFFS =
  "https://www.epdk.gov.tr/Detay/Icerik/3-1327/elektrik-faturalarina-esas-tarife-tablolari";
const APPROX = "Yaklaşık değer; doğrulanıp güncellenmeli.";

export const REFERENCE_DEFINITIONS: ReferenceDefinition[] = [
  // Enerji fiyatları (vergiler dahil)
  {
    key: "price.electricity",
    category: "FIYAT",
    label: "Elektrik birim fiyatı (kamu)",
    unit: "TL/kWh",
    defaultValue: 4.5,
    min: 0.1,
    max: 100,
    defaultSource: `${APPROX} EPDK tarife tablolarındaki resmî daire tarifesine bakın.`,
    defaultSourceUrl: EPDK_TARIFFS,
  },
  {
    key: "price.naturalGas",
    category: "FIYAT",
    label: "Doğalgaz birim fiyatı",
    unit: "TL/m³",
    defaultValue: 15,
    min: 0.1,
    max: 1000,
    defaultSource: `${APPROX} Okulun bağlı olduğu gaz dağıtım şirketinin tarifesine bakın.`,
    defaultSourceUrl: null,
  },
  {
    key: "price.coal",
    category: "FIYAT",
    label: "Kömür birim fiyatı",
    unit: "TL/kg",
    defaultValue: 10,
    min: 0.1,
    max: 1000,
    defaultSource: `${APPROX} Okulun son kömür alım faturasına bakın.`,
    defaultSourceUrl: null,
  },
  // Emisyon katsayıları
  {
    key: "emission.electricity",
    category: "EMISYON",
    label: "Elektrik şebekesi emisyon katsayısı",
    unit: "kg CO₂/kWh",
    defaultValue: 0.44,
    min: 0.01,
    max: 2,
    defaultSource: `${APPROX} Enerji ve Tabii Kaynaklar Bakanlığı'nın yayımladığı Türkiye ulusal elektrik şebekesi emisyon faktörüyle karşılaştırın.`,
    defaultSourceUrl: "https://enerji.gov.tr",
  },
  {
    key: "emission.naturalGas",
    category: "EMISYON",
    label: "Doğalgaz emisyon katsayısı",
    unit: "kg CO₂/kWh",
    defaultValue: 0.2,
    min: 0.01,
    max: 2,
    defaultSource: `${APPROX} IPCC 2006 yönergelerindeki doğalgaz varsayılan katsayısına dayanır.`,
    defaultSourceUrl: "https://www.ipcc-nggip.iges.or.jp/public/2006gl/",
  },
  {
    key: "emission.coal",
    category: "EMISYON",
    label: "Kömür emisyon katsayısı",
    unit: "kg CO₂/kWh",
    defaultValue: 0.34,
    min: 0.01,
    max: 2,
    defaultSource: `${APPROX} IPCC 2006 yönergelerindeki kömür varsayılan katsayılarına dayanır.`,
    defaultSourceUrl: "https://www.ipcc-nggip.iges.or.jp/public/2006gl/",
  },
  // Yatırım maliyetleri (montaj dahil)
  ...(
    [
      ["invest.isicamPerM2", "Isıcam pencere", "TL/m²", 4500],
      ["invest.ledPerLamp", "LED armatür", "TL/adet", 700],
      ["invest.wallInsulationPerM2", "Dış cephe mantolama", "TL/m²", 1500],
      ["invest.sealingPerWindow", "Pencere fitili", "TL/pencere", 250],
      ["invest.heatPumpPerClassroom", "Isı pompası (klima)", "TL/sınıf", 60000],
      ["invest.motionSensorPerClassroom", "Hareket sensörü", "TL/sınıf", 2000],
      ["invest.smartPlugPerDevice", "Zamanlayıcılı priz", "TL/cihaz", 400],
    ] as const
  ).map(
    ([key, label, unit, value]): ReferenceDefinition => ({
      key,
      category: "YATIRIM",
      label,
      unit,
      defaultValue: value,
      min: 0,
      max: 10_000_000,
      defaultSource: `${APPROX} Güncel piyasa tekliflerinden alınmalı.`,
      defaultSourceUrl: null,
    })
  ),
  // Ortalama cihaz güçleri
  ...(
    [
      ["device.fluorescentLamp", "Floresan armatür", 36],
      ["device.ledLamp", "LED armatür", 18],
      ["device.smartBoard", "Akıllı tahta", 250],
      ["device.computer", "Masaüstü bilgisayar", 150],
      ["device.projector", "Projeksiyon", 280],
      ["device.printer", "Yazıcı", 100],
    ] as const
  ).map(
    ([key, label, value]): ReferenceDefinition => ({
      key,
      category: "CIHAZ",
      label,
      unit: "W",
      defaultValue: value,
      min: 1,
      max: 10_000,
      defaultSource: `${APPROX} Cihazın etiketindeki veya kullanım kılavuzundaki güç değerine bakın.`,
      defaultSourceUrl: null,
    })
  ),
];

export const REFERENCE_CATEGORY_LABELS: Record<ReferenceCategory, string> = {
  FIYAT: "Enerji Fiyatları",
  EMISYON: "Emisyon Katsayıları",
  YATIRIM: "Yatırım Maliyetleri",
  CIHAZ: "Ortalama Cihaz Güçleri",
};

export function findReferenceDefinition(key: string): ReferenceDefinition | undefined {
  return REFERENCE_DEFINITIONS.find((d) => d.key === key);
}

export interface ReferenceRow {
  key: string;
  value: number;
  source: string;
  sourceUrl: string | null;
  verified: boolean;
  updatedAt: Date;
  updatedBy: string | null;
}

export interface ResolvedReference extends ReferenceDefinition {
  value: number;
  source: string;
  sourceUrl: string | null;
  verified: boolean;
  updatedAt: Date;
  updatedBy: string | null;
  isDefault: boolean;
  isStale: boolean;
}

export function isStale(updatedAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - updatedAt.getTime() > STALE_AFTER_DAYS * 86_400_000;
}

/** Veritabanı satırlarını varsayılanlarla birleştirir; satırı olmayan anahtar varsayılanı kullanır. */
export function resolveReferences(
  rows: ReferenceRow[],
  now: Date = new Date()
): ResolvedReference[] {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return REFERENCE_DEFINITIONS.map((def) => {
    const row = byKey.get(def.key);
    const updatedAt = row?.updatedAt ?? DEFAULTS_RECORDED_AT;
    return {
      ...def,
      value: row?.value ?? def.defaultValue,
      source: row?.source ?? def.defaultSource,
      sourceUrl: row ? row.sourceUrl : def.defaultSourceUrl,
      verified: row?.verified ?? false,
      updatedAt,
      updatedBy: row?.updatedBy ?? null,
      isDefault: !row,
      isStale: isStale(updatedAt, now),
    };
  });
}

/** Motorun ve formların kullandığı, referanslardan türetilmiş parametreler. */
export interface ModelParameters {
  prices: {
    electricityTlPerKwh: number;
    fuelTlPerUnit: Record<HeatingStyle, number>;
  };
  emission: { electricity: number; naturalGas: number; coal: number };
  lampWatt: Record<LampType, number>;
  investment: {
    isicamPerM2: number;
    ledPerLamp: number;
    wallInsulationPerM2: number;
    sealingPerWindow: number;
    heatPumpPerClassroom: number;
    motionSensorPerClassroom: number;
    smartPlugPerDevice: number;
  };
  devicePresets: { name: string; count: number; watt: number; daily_hours: number }[];
  /** En eski referansın tarihi ve eskiyen değer var mı (arayüz uyarısı için) */
  oldestUpdatedAt: Date;
  hasStale: boolean;
  hasUnverified: boolean;
}

export function toModelParameters(refs: ResolvedReference[]): ModelParameters {
  const v = (key: string) => {
    const r = refs.find((x) => x.key === key);
    if (!r) throw new Error(`Referans değer tanımlı değil: ${key}`);
    return r.value;
  };
  return {
    prices: {
      electricityTlPerKwh: v("price.electricity"),
      fuelTlPerUnit: {
        DOGALGAZ_KAZAN: v("price.naturalGas"),
        KOMUR: v("price.coal"),
        ISI_POMPASI_KLIMA: 0,
        ELEKTRIKLI_ISITICI: 0,
      },
    },
    emission: {
      electricity: v("emission.electricity"),
      naturalGas: v("emission.naturalGas"),
      coal: v("emission.coal"),
    },
    lampWatt: { FLORESAN: v("device.fluorescentLamp"), LED: v("device.ledLamp") },
    investment: {
      isicamPerM2: v("invest.isicamPerM2"),
      ledPerLamp: v("invest.ledPerLamp"),
      wallInsulationPerM2: v("invest.wallInsulationPerM2"),
      sealingPerWindow: v("invest.sealingPerWindow"),
      heatPumpPerClassroom: v("invest.heatPumpPerClassroom"),
      motionSensorPerClassroom: v("invest.motionSensorPerClassroom"),
      smartPlugPerDevice: v("invest.smartPlugPerDevice"),
    },
    devicePresets: [
      { name: "Akıllı Tahta", count: 1, watt: v("device.smartBoard"), daily_hours: 6 },
      { name: "Bilgisayar", count: 1, watt: v("device.computer"), daily_hours: 5 },
      { name: "Projeksiyon", count: 1, watt: v("device.projector"), daily_hours: 3 },
      { name: "Yazıcı", count: 1, watt: v("device.printer"), daily_hours: 1 },
    ],
    oldestUpdatedAt: refs.reduce(
      (min, r) => (r.updatedAt < min ? r.updatedAt : min),
      refs[0]?.updatedAt ?? DEFAULTS_RECORDED_AT
    ),
    hasStale: refs.some((r) => r.isStale),
    hasUnverified: refs.some((r) => !r.verified),
  };
}

/** Veritabanı olmadan (testler, örnekler) kullanılacak varsayılan parametreler. */
export const DEFAULT_MODEL_PARAMETERS: ModelParameters = toModelParameters(
  resolveReferences([], DEFAULTS_RECORDED_AT)
);
