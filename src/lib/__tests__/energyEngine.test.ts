import { describe, expect, it } from "vitest";
import {
  buildScenarioLabel,
  calculateClassroomEnergy,
  runWhatIfComparison,
  type ClassroomPhysicsInput,
} from "../energyEngine";

const baseClassroom: ClassroomPhysicsInput = {
  areaM2: 56,
  ceilingHeightM: 3.2,
  windowCount: 4,
  singleWindowAreaM2: 2.2,
  windowType: "TEK_CAM",
  heatingStyle: "DOGALGAZ_KAZAN",
  lampCount: 12,
  lampType: "FLORESAN",
  lampDailyHours: 7,
  digitalDevices: [
    { name: "Akıllı Tahta", count: 1, watt: 250, daily_hours: 6 },
    { name: "Bilgisayar", count: 1, watt: 150, daily_hours: 5 },
  ],
  actualMonthlyEnergyKwh: 890,
};

describe("energyEngine — Fiziksel Hesaplama Motoru", () => {
  it("iletim ve havalandırma ısı kayıplarını doğru hesaplar", () => {
    const result = calculateClassroomEnergy(baseClassroom, {
      outdoorTempC: 5,
      targetIndoorTempC: 21,
    });

    expect(result.deltaTempC).toBe(16);
    expect(result.windowAreaM2).toBe(8.8);
    expect(result.volumeM3).toBe(179.2);
    // Pencere iletim kaybı: 8.8 * 5.2 * 16 = 732.16 W
    expect(result.windowHeatLossW).toBeCloseTo(732.16, 1);
    // Havalandırma kaybı: 0.34 * 179.2 * 0.8 * 16 = 779.88 W
    expect(result.ventilationHeatLossW).toBeCloseTo(779.88, 1);
    expect(result.conductionHeatLossW).toBeGreaterThan(result.windowHeatLossW);
    expect(result.estimatedMonthlyHeatingKwh).toBeGreaterThan(0);
    expect(result.estimatedMonthlyElectricKwh).toBeGreaterThan(0);
    expect(result.monthlyCo2Kg).toBeGreaterThan(0);
  });

  it("dış sıcaklık hedef iç sıcaklıktan yüksekse ısıtma ihtiyacı sıfır olur", () => {
    const result = calculateClassroomEnergy(baseClassroom, {
      outdoorTempC: 25,
      targetIndoorTempC: 21,
    });

    expect(result.deltaTempC).toBe(0);
    expect(result.conductionHeatLossW).toBe(0);
    expect(result.ventilationHeatLossW).toBe(0);
    expect(result.estimatedMonthlyHeatingKwh).toBe(0);
    expect(result.estimatedMonthlyElectricKwh).toBeGreaterThan(0);
  });

  it("Floresan yerine LED dönüşümü elektrik tüketimini azaltır", () => {
    const comparison = runWhatIfComparison(
      baseClassroom,
      { outdoorTempC: 5, targetIndoorTempC: 21 },
      { upgradeToLed: true }
    );

    expect(comparison.improved.estimatedMonthlyLightingKwh).toBeCloseTo(
      comparison.baseline.estimatedMonthlyLightingKwh / 2,
      1
    );
    expect(comparison.improved.estimatedMonthlyElectricKwh).toBeLessThan(
      comparison.baseline.estimatedMonthlyElectricKwh
    );
    expect(comparison.scenarioLabel).toBe("LED Dönüşümü");
  });

  it("Tek Cam yerine Isıcam + LED + -2°C dönüşümü önemli kWh ve CO₂ tasarrufu sağlar", () => {
    const comparison = runWhatIfComparison(
      baseClassroom,
      { outdoorTempC: 2, targetIndoorTempC: 22 },
      { upgradeToIsicam: true, upgradeToLed: true, lowerTempBy2C: true }
    );

    expect(comparison.hasWhatIf).toBe(true);
    expect(comparison.monthlySavedKwh).toBeGreaterThan(100);
    expect(comparison.monthlySavedPercent).toBeGreaterThan(20);
    expect(comparison.annualSavedCo2Kg).toBeGreaterThan(0);
    expect(comparison.scenarioLabel).toBe("Isıcam + LED + -2°C Sıcaklık Dönüşümü");
  });

  it("gerçek tüketim teorik modelden çok yüksekse uyarı/kritik Türkçe tanı üretir", () => {
    const highActual = calculateClassroomEnergy(
      { ...baseClassroom, actualMonthlyEnergyKwh: 1500 },
      { outdoorTempC: 10, targetIndoorTempC: 20 }
    );

    expect(highActual.deviationSeverity).toBe("CRITICAL");
    expect(highActual.deviationDiagnosis).toContain("yüksek");
  });

  it("What-If seçilmediğinde senaryo etiketi 'Mevcut Durum' olur", () => {
    expect(buildScenarioLabel({})).toBe("Mevcut Durum");
  });
});
