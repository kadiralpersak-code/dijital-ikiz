/**
 * Open-Meteo hava durumu istemcisi (anahtarsız, CC BY 4.0). Yalnızca sunucu
 * tarafında çağrılır; dışarıya sadece koordinat gönderilir.
 */
import { findProvince, normalizePlaceName } from "./provinces";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const TIMEOUT_MS = 5000;
/** Arşiv verisi birkaç gün gecikmeyle yayınlanır */
const ARCHIVE_DELAY_DAYS = 6;

export const WEATHER_ATTRIBUTION = "Hava verisi: Open-Meteo.com (CC BY 4.0)";

export class WeatherError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WeatherError";
  }
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

async function getJson<T>(url: string, revalidateSeconds: number): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: revalidateSeconds },
    });
  } catch {
    throw new WeatherError("Hava durumu servisine ulaşılamadı.");
  }
  if (!response.ok) {
    throw new WeatherError("Hava durumu servisi şu anda yanıt vermiyor.");
  }
  return (await response.json()) as T;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Anlık hava sıcaklığı (°C). 30 dakika önbelleğe alınır. */
export async function fetchCurrentTemperature(c: Coordinates): Promise<number> {
  const url =
    `${FORECAST_URL}?latitude=${c.latitude}&longitude=${c.longitude}` +
    `&current=temperature_2m&timezone=Europe%2FIstanbul`;
  const data = await getJson<{ current?: { temperature_2m?: number } }>(url, 1800);
  const temp = data.current?.temperature_2m;
  if (typeof temp !== "number") {
    throw new WeatherError("Anlık sıcaklık verisi alınamadı.");
  }
  return round1(temp);
}

/** Günlük ortalama sıcaklıklardan "YYYY-MM" anahtarlı aylık ortalamalar üretir. */
export function monthlyMeansFromDaily(
  dates: string[],
  temps: (number | null)[]
): Map<string, number> {
  const sums = new Map<string, { sum: number; count: number }>();
  dates.forEach((date, i) => {
    const t = temps[i];
    if (typeof t !== "number" || Number.isNaN(t)) return;
    const key = date.slice(0, 7);
    const entry = sums.get(key) ?? { sum: 0, count: 0 };
    entry.sum += t;
    entry.count += 1;
    sums.set(key, entry);
  });
  const result = new Map<string, number>();
  for (const [key, { sum, count }] of sums) {
    result.set(key, round1(sum / count));
  }
  return result;
}

export function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Verilen tarih aralığındaki ayların gerçek ortalama sıcaklıklarını tek istekle
 * getirir. Arşivde henüz olmayan günler aralıktan çıkarılır.
 */
export async function fetchMonthlyMeanTemperatures(
  c: Coordinates,
  from: { year: number; month: number },
  to: { year: number; month: number },
  now: Date = new Date()
): Promise<Map<string, number>> {
  const start = new Date(Date.UTC(from.year, from.month - 1, 1));
  const monthEnd = new Date(Date.UTC(to.year, to.month, 0));
  const latestAvailable = new Date(now.getTime() - ARCHIVE_DELAY_DAYS * 86400000);
  const end = monthEnd < latestAvailable ? monthEnd : latestAvailable;
  if (end < start) return new Map();

  // Tamamlanmış aylar değişmez; uzun süre önbellekte tutulabilir
  const revalidate = monthEnd < latestAvailable ? 60 * 60 * 24 * 30 : 60 * 60 * 6;
  const url =
    `${ARCHIVE_URL}?latitude=${c.latitude}&longitude=${c.longitude}` +
    `&start_date=${isoDate(start)}&end_date=${isoDate(end)}` +
    `&daily=temperature_2m_mean&timezone=Europe%2FIstanbul`;
  const data = await getJson<{
    daily?: { time?: string[]; temperature_2m_mean?: (number | null)[] };
  }>(url, revalidate);

  const times = data.daily?.time ?? [];
  const temps = data.daily?.temperature_2m_mean ?? [];
  return monthlyMeansFromDaily(times, temps);
}

/** Tek bir ayın gerçek ortalama sıcaklığı; veri yoksa null. */
export async function fetchMonthlyMeanTemperature(
  c: Coordinates,
  year: number,
  month: number
): Promise<number | null> {
  const means = await fetchMonthlyMeanTemperatures(c, { year, month }, { year, month });
  return means.get(monthKey(year, month)) ?? null;
}

interface GeocodingResult {
  name: string;
  latitude: number;
  longitude: number;
  feature_code?: string;
  admin1?: string;
  admin2?: string;
  population?: number;
}

const MIN_DISTRICT_POPULATION = 5000;

/**
 * Konum arama sonuçlarından ilçeye en uygun olanı seçer. Aynı adlı köylere
 * düşmemek için yalnızca şu sonuçlar kabul edilir: idari bölümü (admin2) ilçe
 * adıyla eşleşenler, il/ilçe merkezi olanlar (PPLA*) ya da yeterince kalabalık
 * yerleşimler. Hiçbiri yoksa null döner ve il merkezi kullanılır.
 */
export function pickDistrictMatch(
  results: GeocodingResult[],
  provinceName: string,
  district: string
): GeocodingResult | null {
  const wantedProvince = normalizePlaceName(provinceName);
  const wantedDistrict = normalizePlaceName(district);
  const inProvince = results.filter(
    (r) => r.admin1 && normalizePlaceName(r.admin1) === wantedProvince
  );

  const byAdmin2 = inProvince.find(
    (r) =>
      r.admin2 &&
      normalizePlaceName(r.admin2.replace(/ İlçesi$/u, "")) === wantedDistrict
  );
  if (byAdmin2) return byAdmin2;

  const seat = inProvince.find((r) => r.feature_code?.startsWith("PPLA"));
  if (seat) return seat;

  const populated = inProvince
    .filter((r) => (r.population ?? 0) >= MIN_DISTRICT_POPULATION)
    .sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
  return populated ?? null;
}

export interface ResolvedLocation extends Coordinates {
  /** İlçe bulunduysa true; aksi hâlde il merkezi kullanılmıştır */
  districtMatched: boolean;
}

/**
 * İl ve (varsa) ilçeyi koordinata çevirir. İlçe bulunamazsa veya servis yanıt
 * vermezse il merkezi kullanılır; kayıt işlemi hiçbir zaman hata vermez.
 */
export async function resolveCoordinates(
  provinceName: string,
  district: string | null | undefined
): Promise<ResolvedLocation | null> {
  const province = findProvince(provinceName);
  if (!province) return null;
  const fallback: ResolvedLocation = {
    latitude: province.latitude,
    longitude: province.longitude,
    districtMatched: false,
  };

  const query = district?.trim();
  if (!query) return fallback;

  try {
    const url =
      `${GEOCODING_URL}?name=${encodeURIComponent(query)}` +
      `&count=20&language=tr&format=json&countryCode=TR`;
    const data = await getJson<{ results?: GeocodingResult[] }>(url, 60 * 60 * 24 * 30);
    const match = pickDistrictMatch(data.results ?? [], province.name, query);
    return match
      ? { latitude: match.latitude, longitude: match.longitude, districtMatched: true }
      : fallback;
  } catch {
    return fallback;
  }
}
