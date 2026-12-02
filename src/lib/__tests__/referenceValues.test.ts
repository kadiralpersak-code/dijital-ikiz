import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULTS_RECORDED_AT,
  REFERENCE_DEFINITIONS,
  resolveReferences,
  toModelParameters,
} from "../referenceValues";
import { calculateClassroomEnergy, runWhatIfComparison, type ClassroomPhysicsInput } from "../energyEngine";
import { isAdminEmail } from "../admin";
import { SAMPLE_CLASSROOM_DATA as S } from "../constants";

const classroom: ClassroomPhysicsInput = {
  ...S,
  actual: { electricKwh: 0, fuelKwh: 0, totalKwh: 800, hasBreakdown: false },
};
const winter = { outdoorTempC: 5, targetIndoorTempC: 21 };

describe("referans değerler", () => {
  it("anahtarlar benzersizdir ve varsayılanlar aralık içindedir", () => {
    const keys = REFERENCE_DEFINITIONS.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const d of REFERENCE_DEFINITIONS) {
      expect(d.defaultValue).toBeGreaterThanOrEqual(d.min);
      expect(d.defaultValue).toBeLessThanOrEqual(d.max);
    }
  });

  it("veritabanı satırı varsayılanın yerine geçer; satırsız anahtar varsayılandır", () => {
    const now = new Date("2027-01-01T00:00:00Z");
    const refs = resolveReferences(
      [
        {
          key: "price.electricity",
          value: 5.25,
          source: "EPDK tarife tablosu",
          sourceUrl: null,
          verified: true,
          updatedAt: new Date("2026-12-20T00:00:00Z"),
          updatedBy: "Yönetici",
        },
      ],
      now
    );
    const elec = refs.find((r) => r.key === "price.electricity")!;
    expect(elec).toMatchObject({ value: 5.25, verified: true, isDefault: false, isStale: false });
    const gas = refs.find((r) => r.key === "price.naturalGas")!;
    expect(gas.isDefault).toBe(true);
    expect(gas.verified).toBe(false);
    expect(toModelParameters(refs).prices.electricityTlPerKwh).toBe(5.25);
  });

  it("90 günden eski değer eskimiş sayılır", () => {
    const later = new Date(DEFAULTS_RECORDED_AT.getTime() + 91 * 86_400_000);
    expect(resolveReferences([], later).every((r) => r.isStale)).toBe(true);
    expect(toModelParameters(resolveReferences([], later)).hasStale).toBe(true);
  });

  it("emisyon katsayısı ve lamba gücü motoru etkiler", () => {
    const base = calculateClassroomEnergy(classroom, winter);
    const params = toModelParameters(resolveReferences([]));
    const greener = calculateClassroomEnergy(
      {
        ...classroom,
        parameters: { ...params, emission: { ...params.emission, naturalGas: 0.1, electricity: 0.2 } },
      },
      winter
    );
    expect(greener.monthlyCo2Kg).toBeLessThan(base.monthlyCo2Kg);

    const brighter = calculateClassroomEnergy(
      { ...classroom, parameters: { ...params, lampWatt: { FLORESAN: 72, LED: 18 } } },
      winter
    );
    expect(brighter.estimatedMonthlyLightingKwh).toBeCloseTo(base.estimatedMonthlyLightingKwh * 2, 1);
  });

  it("yatırım maliyetleri parametre olarak verilebilir", () => {
    const params = toModelParameters(resolveReferences([]));
    const c = runWhatIfComparison(classroom, winter, { upgradeToLed: true }, undefined, {
      ...params.investment,
      ledPerLamp: 1000,
    });
    expect(c.cost.investmentTl).toBe(12 * 1000);
  });
});

describe("yönetici kontrolü", () => {
  const original = process.env.ADMIN_EMAILS;
  afterEach(() => {
    process.env.ADMIN_EMAILS = original;
  });

  it("ADMIN_EMAILS listesindeki e-postayı büyük/küçük harf duyarsız tanır", () => {
    process.env.ADMIN_EMAILS = "ogretmen@okul.example, Mudur@Okul.example";
    expect(isAdminEmail("mudur@okul.example")).toBe(true);
    expect(isAdminEmail("ogrenci@okul.example")).toBe(false);
  });

  it("liste tanımlı değilse kimse yönetici değildir", () => {
    delete process.env.ADMIN_EMAILS;
    expect(isAdminEmail("ogretmen@okul.example")).toBe(false);
  });
});
