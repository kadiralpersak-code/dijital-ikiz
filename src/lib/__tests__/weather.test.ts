import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchCurrentTemperature,
  fetchMonthlyMeanTemperatures,
  monthlyMeansFromDaily,
  pickDistrictMatch,
  resolveCoordinates,
  WeatherError,
} from "../weather";
import { findProvince, normalizePlaceName, PROVINCES } from "../provinces";

function mockFetch(body: unknown, ok = true) {
  const fn = vi.fn(async () => ({ ok, json: async () => body }) as Response);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("il listesi", () => {
  it("81 ilin tamamı benzersiz plakayla bulunur", () => {
    expect(PROVINCES).toHaveLength(81);
    expect(new Set(PROVINCES.map((p) => p.plate)).size).toBe(81);
    expect(findProvince("Erzurum")?.region).toBe("BOLGE_4");
    expect(findProvince("İzmir")?.region).toBe("BOLGE_1");
  });

  it("Türkçe karakterleri eşleştirme için sadeleştirir", () => {
    expect(normalizePlaceName("İstanbul")).toBe(normalizePlaceName("Istanbul"));
    expect(normalizePlaceName("Şanlıurfa")).toBe("sanliurfa");
  });
});

describe("aylık ortalama", () => {
  it("günlük değerlerden ay ay ortalama üretir, boş değerleri atlar", () => {
    const means = monthlyMeansFromDaily(
      ["2026-01-30", "2026-01-31", "2026-02-01", "2026-02-02"],
      [-2, 4, null, 5]
    );
    expect(means.get("2026-01")).toBe(1);
    expect(means.get("2026-02")).toBe(5);
  });

  it("arşivi tek istekle çeker ve henüz yayınlanmamış günleri istemez", async () => {
    const fetchMock = mockFetch({
      daily: { time: ["2026-11-01", "2026-11-02"], temperature_2m_mean: [10, 12] },
    });
    const now = new Date("2026-11-20T12:00:00Z");
    const means = await fetchMonthlyMeanTemperatures(
      { latitude: 39.93, longitude: 32.86 },
      { year: 2026, month: 11 },
      { year: 2026, month: 11 },
      now
    );
    expect(means.get("2026-11")).toBe(11);
    const url = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(url).toContain("start_date=2026-11-01");
    expect(url).toContain("end_date=2026-11-14");
  });

  it("gelecekteki ay için istek atmadan boş sonuç döner", async () => {
    const fetchMock = mockFetch({});
    const means = await fetchMonthlyMeanTemperatures(
      { latitude: 39.93, longitude: 32.86 },
      { year: 2027, month: 3 },
      { year: 2027, month: 3 },
      new Date("2026-12-02T00:00:00Z")
    );
    expect(means.size).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("anlık sıcaklık", () => {
  it("anlık sıcaklığı bir ondalıkla döner", async () => {
    mockFetch({ current: { temperature_2m: 7.46 } });
    expect(await fetchCurrentTemperature({ latitude: 1, longitude: 2 })).toBe(7.5);
  });

  it("servis hata verirse WeatherError fırlatır", async () => {
    mockFetch({}, false);
    await expect(fetchCurrentTemperature({ latitude: 1, longitude: 2 })).rejects.toBeInstanceOf(
      WeatherError
    );
  });
});

describe("ilçe eşleştirme", () => {
  const results = [
    { name: "Kadıköy", latitude: 40.62, longitude: 29.22, admin1: "Yalova", feature_code: "PPL", population: 900 },
    { name: "Kadıköy", latitude: 41.14, longitude: 28.36, admin1: "İstanbul", admin2: "Silivri", feature_code: "PPL", population: 1454 },
    { name: "Çankaya", latitude: 39.92, longitude: 32.86, admin1: "Ankara", admin2: "Çankaya", feature_code: "PPL", population: 792189 },
  ];

  it("aynı adlı küçük köye düşmez", () => {
    expect(pickDistrictMatch(results, "İstanbul", "Kadıköy")).toBeNull();
  });

  it("idari bölümü ilçe adıyla eşleşen sonucu seçer", () => {
    expect(pickDistrictMatch(results, "Ankara", "çankaya")?.latitude).toBe(39.92);
  });

  it("ilçe bulunamazsa il merkezine döner", async () => {
    mockFetch({ results });
    const loc = await resolveCoordinates("İstanbul", "Kadıköy");
    expect(loc).toEqual({ latitude: 41.01, longitude: 28.98, districtMatched: false });
  });

  it("servis çökse de il merkeziyle devam eder", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ağ hatası"); }));
    const loc = await resolveCoordinates("Ankara", "Çankaya");
    expect(loc?.districtMatched).toBe(false);
    expect(loc?.latitude).toBe(39.93);
  });

  it("listede olmayan il için null döner", async () => {
    expect(await resolveCoordinates("Atlantis", "")).toBeNull();
  });
});
