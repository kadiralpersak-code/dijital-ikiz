import { describe, expect, it } from "vitest";
import { classroomSchema, energyBillSchema, simulationRequestSchema } from "../validation";
import { SAMPLE_CLASSROOM_DATA } from "../constants";
import { computeActualTotalKwh, parseDigitalDevices, resolveActualConsumption } from "../classroomModel";

describe("doğrulama şemaları", () => {
  it("örnek sınıf verisi geçerlidir", () => {
    expect(classroomSchema.safeParse(SAMPLE_CLASSROOM_DATA).success).toBe(true);
  });

  it("geçersiz değerlerde Türkçe hata mesajı verir", () => {
    const r = classroomSchema.safeParse({ ...SAMPLE_CLASSROOM_DATA, areaM2: 5 });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Sınıf alanı en az 10 m² olmalıdır.");
  });

  it("eski istemcinin lowerTempBy2C alanı ve varsayılan senaryolar kabul edilir", () => {
    const r = simulationRequestSchema.parse({
      classroomId: "6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b",
      outdoorTempC: 5,
      targetIndoorTempC: 21,
      whatIf: { lowerTempBy2C: true },
    });
    expect(r.whatIf.lowerTempBy2C).toBe(true);
    expect(r.whatIf.lowerTempByC).toBe(0);
    expect(r.whatIf.sealWindows).toBe(false);
  });

  it("fatura ayı 1–12 aralığında olmalıdır", () => {
    expect(energyBillSchema.safeParse({ year: 2026, month: 13, electricKwh: 1 }).success).toBe(false);
    expect(energyBillSchema.parse({ year: 2026, month: 1, electricKwh: 1 }).fuelAmount).toBe(0);
  });
});

describe("sınıf modeli yardımcıları", () => {
  it("doğalgaz m³'ü kWh'e çevirir, elektrikli ısınmada yakıtı yok sayar", () => {
    expect(computeActualTotalKwh("DOGALGAZ_KAZAN", 100, 10)).toBeCloseTo(206.4, 1);
    expect(computeActualTotalKwh("ISI_POMPASI_KLIMA", 100, 10)).toBe(100);
  });

  it("eski kayıtlarda yalnızca toplam tüketimi kullanır", () => {
    const legacy = resolveActualConsumption({
      heatingStyle: "DOGALGAZ_KAZAN",
      actualMonthlyEnergyKwh: 890,
      actualMonthlyElectricKwh: 0,
      actualMonthlyFuelAmount: 0,
    });
    expect(legacy).toEqual({ electricKwh: 0, fuelKwh: 0, totalKwh: 890, hasBreakdown: false });
  });

  it("bozuk cihaz kayıtlarını atlar", () => {
    const devices = parseDigitalDevices([
      { name: "Akıllı Tahta", count: 1, watt: 250, daily_hours: 6 },
      { name: "", count: 1, watt: 250, daily_hours: 6 },
      "bozuk",
    ]);
    expect(devices).toHaveLength(1);
  });
});

import { describeChange } from "../format";

describe("describeChange", () => {
  it("işarete göre az/fazla yazar", () => {
    expect(describeChange(12.34, 1, "kWh")).toBe("12,3 kWh daha az");
    expect(describeChange(-3.1, 1, "kWh")).toBe("3,1 kWh daha fazla");
    expect(describeChange(0.01, 1, "kWh")).toBe("değişim yok (0 kWh)");
  });
});
