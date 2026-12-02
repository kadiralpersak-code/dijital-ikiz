import { describe, expect, it } from "vitest";
import {
  buildScenarioLabel,
  calculateClassroomEnergy,
  estimateCalendarMonthKwh,
  estimateSeason,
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
  studentCount: 30,
  heatingHoursPerDay: 10,
  floorPosition: "ARA_KAT",
  wallInsulation: "YALITIMSIZ",
  facadeOrientation: "DOGU",
  climateRegion: "BOLGE_2",
  actual: { electricKwh: 0, fuelKwh: 0, totalKwh: 890, hasBreakdown: false },
};

const winter = { outdoorTempC: 5, targetIndoorTempC: 21 };

describe("energyEngine — Fiziksel Hesaplama Motoru", () => {
  it("iletim ve havalandırma ısı kayıplarını doğru hesaplar", () => {
    const result = calculateClassroomEnergy(baseClassroom, winter);

    expect(result.deltaTempC).toBe(16);
    expect(result.windowAreaM2).toBe(8.8);
    expect(result.volumeM3).toBe(179.2);
    // Pencere iletim kaybı: 8,8 · 5,2 · 16 = 732,16 W
    expect(result.windowHeatLossW).toBeCloseTo(732.16, 1);
    // Sızıntı: 0,34 · 179,2 · 0,9 (tek cam) · 16 = 877,36 W
    expect(result.infiltrationHeatLossW).toBeCloseTo(877.36, 1);
    // Taze hava: 0,34 · (30 · 18 · 0,7) · 16 = 2056,32 W
    expect(result.occupancyVentilationHeatLossW).toBeCloseTo(2056.32, 1);
    expect(result.ventilationHeatLossW).toBeCloseTo(877.36 + 2056.32, 0);
    // Ara katta çatı ve döşeme kaybı yoktur
    expect(result.roofHeatLossW).toBe(0);
    expect(result.floorHeatLossW).toBe(0);
    expect(result.estimatedMonthlyHeatingKwh).toBeGreaterThan(0);
    expect(result.estimatedMonthlyElectricKwh).toBeGreaterThan(0);
    expect(result.monthlyCo2Kg).toBeGreaterThan(0);
  });

  it("öğrenciler ve güneş iç ısı kazancı sağlar", () => {
    const result = calculateClassroomEnergy(baseClassroom, winter);
    // 30 öğrenci · 70 W · (7/10 saat doluluk) = 1470 W
    expect(result.peopleHeatGainW).toBeCloseTo(1470, 0);
    expect(result.solarHeatGainW).toBeGreaterThan(0);

    const empty = calculateClassroomEnergy(
      { ...baseClassroom, studentCount: 0 },
      winter
    );
    expect(empty.peopleHeatGainW).toBe(0);
  });

  it("güney cephe kuzeye göre daha fazla güneş kazancı alır", () => {
    const south = calculateClassroomEnergy(
      { ...baseClassroom, facadeOrientation: "GUNEY" },
      winter
    );
    const north = calculateClassroomEnergy(
      { ...baseClassroom, facadeOrientation: "KUZEY" },
      winter
    );
    expect(south.solarHeatGainW).toBeGreaterThan(north.solarHeatGainW);
    expect(south.estimatedMonthlyHeatingKwh).toBeLessThan(
      north.estimatedMonthlyHeatingKwh
    );
  });

  it("tek katlı binada çatı ve döşeme kaybı eklenir", () => {
    const single = calculateClassroomEnergy(
      { ...baseClassroom, floorPosition: "TEK_KATLI" },
      winter
    );
    expect(single.roofHeatLossW).toBeGreaterThan(0);
    expect(single.floorHeatLossW).toBeGreaterThan(0);
  });

  it("mantolama duvar kaybını azaltır", () => {
    const old = calculateClassroomEnergy(baseClassroom, winter);
    const insulated = calculateClassroomEnergy(
      { ...baseClassroom, wallInsulation: "MANTOLAMALI" },
      winter
    );
    expect(insulated.wallHeatLossW).toBeLessThan(old.wallHeatLossW / 3);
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
    const comparison = runWhatIfComparison(baseClassroom, winter, {
      upgradeToLed: true,
    });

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
    expect(comparison.annualSavedKwh).toBeGreaterThan(0);
    expect(comparison.annualSavedCo2Kg).toBeGreaterThan(0);
    expect(comparison.scenarioLabel).toBe("Isıcam + LED + Termostat -2°C Dönüşümü");
  });

  it("gerçek tüketim teorik modelden çok yüksekse kritik Türkçe tanı üretir", () => {
    const highActual = calculateClassroomEnergy(
      {
        ...baseClassroom,
        actual: { electricKwh: 0, fuelKwh: 0, totalKwh: 1500, hasBreakdown: false },
      },
      { outdoorTempC: 10, targetIndoorTempC: 20 }
    );

    expect(highActual.deviationSeverity).toBe("CRITICAL");
    expect(highActual.deviationDiagnosis).toContain("yüksek");
  });

  it("fatura ayrıntısı varsa ısıtma ve elektrik sapmasını ayrı raporlar", () => {
    const result = calculateClassroomEnergy(
      {
        ...baseClassroom,
        actual: { electricKwh: 400, fuelKwh: 600, totalKwh: 1000, hasBreakdown: true },
      },
      winter
    );
    expect(result.deviationDiagnosis).toContain("ısıtmada");
    expect(result.deviationDiagnosis).toContain("elektrikte");
    expect(result.deviationDiagnosis).toContain("elektrikten geliyor");
  });

  it("eğitim yılı tahmini 10 ayı kapsar ve kış aylarında ısıtma daha yüksektir", () => {
    const season = estimateSeason(baseClassroom, 21);
    expect(season.months).toHaveLength(10);
    const ocak = season.months.find((m) => m.key === "OCA")!;
    const ekim = season.months.find((m) => m.key === "EKI")!;
    expect(ocak.heatingKwh).toBeGreaterThan(ekim.heatingKwh);
    expect(season.totalKwh).toBeCloseTo(season.heatingKwh + season.electricKwh, 0);
  });

  it("soğuk iklim bölgesinde yıllık tüketim daha yüksektir", () => {
    const mild = estimateSeason({ ...baseClassroom, climateRegion: "BOLGE_1" }, 21);
    const cold = estimateSeason({ ...baseClassroom, climateRegion: "BOLGE_4" }, 21);
    expect(cold.heatingKwh).toBeGreaterThan(mild.heatingKwh * 2);
  });

  it("What-If seçilmediğinde senaryo etiketi 'Mevcut Durum' olur", () => {
    expect(buildScenarioLabel({})).toBe("Mevcut Durum");
  });

  it("fitil, mantolama ve bekleme modu senaryoları tüketimi azaltır", () => {
    const base = runWhatIfComparison(baseClassroom, winter, {});
    for (const option of [
      { sealWindows: true },
      { addWallInsulation: true },
      { eliminateStandby: true },
    ]) {
      const c = runWhatIfComparison(baseClassroom, winter, option);
      expect(c.hasWhatIf).toBe(true);
      expect(c.improved.estimatedMonthlyTotalKwh).toBeLessThan(
        base.baseline.estimatedMonthlyTotalKwh
      );
    }
    const standby = runWhatIfComparison(baseClassroom, winter, { eliminateStandby: true });
    expect(standby.baseline.estimatedMonthlyStandbyKwh).toBeGreaterThan(0);
    expect(standby.improved.estimatedMonthlyStandbyKwh).toBe(0);
  });

  it("hareket sensörü elektriği azaltır ama kışın kaybolan lamba ısısı ısıtmayı artırır", () => {
    const c = runWhatIfComparison(baseClassroom, winter, { motionSensorLighting: true });
    expect(c.improved.estimatedMonthlyElectricKwh).toBeLessThan(
      c.baseline.estimatedMonthlyElectricKwh
    );
    expect(c.improved.estimatedMonthlyHeatingKwh).toBeGreaterThan(
      c.baseline.estimatedMonthlyHeatingKwh
    );
  });

  it("ısı pompasına geçiş kWh ve CO₂ düşürür, maliyeti elektrik fiyatıyla hesaplar", () => {
    const c = runWhatIfComparison(baseClassroom, winter, { switchToHeatPump: true });
    expect(c.improved.estimatedMonthlyHeatingKwh).toBeLessThan(
      c.baseline.estimatedMonthlyHeatingKwh / 2
    );
    expect(c.annualSavedCo2Kg).toBeGreaterThan(0);
    expect(c.cost.investmentItems.map((i) => i.label)).toContain("Isı pompası (klima)");
  });

  it("TL maliyeti, yıllık tasarrufu ve geri ödeme süresini hesaplar", () => {
    const prices = { electricityTlPerKwh: 5, fuelTlPerUnit: 20 };
    const c = runWhatIfComparison(
      baseClassroom,
      winter,
      { upgradeToLed: true, sealWindows: true },
      prices
    );
    expect(c.cost.prices).toEqual(prices);
    expect(c.cost.baselineSeasonTl).toBeGreaterThan(c.cost.improvedSeasonTl);
    expect(c.cost.annualSavedTl).toBeGreaterThan(0);
    // 12 LED · 700 TL + 4 pencere · 250 TL = 9400 TL
    expect(c.cost.investmentTl).toBeCloseTo(9400, 0);
    expect(c.cost.paybackYears).toBeCloseTo(9400 / c.cost.annualSavedTl, 1);
  });

  it("sıcaklık düşürme ayarlanabilir ve 15 °C altına inmez", () => {
    const c = runWhatIfComparison(
      baseClassroom,
      { outdoorTempC: 5, targetIndoorTempC: 17 },
      { lowerTempByC: 4 }
    );
    expect(c.improved.deltaTempC).toBe(10);
    expect(c.scenarioLabel).toBe("Termostat -4°C Dönüşümü");
    expect(c.cost.investmentTl).toBe(0);
    expect(c.cost.paybackYears).toBeNull();
  });

  it("takvim ayı tahmini yaz tatilinde null, okul aylarında değer döner", () => {
    expect(estimateCalendarMonthKwh(baseClassroom, 7, 21)).toBeNull();
    expect(estimateCalendarMonthKwh(baseClassroom, 8, 21)).toBeNull();
    const ocak = estimateCalendarMonthKwh(baseClassroom, 1, 21);
    const season = estimateSeason(baseClassroom, 21);
    expect(ocak).toBe(season.months.find((m) => m.key === "OCA")!.totalKwh);
  });

  it("takvim ayı tahmini verilen ölçülmüş sıcaklığı kullanır", () => {
    const cold = estimateCalendarMonthKwh(baseClassroom, 1, 21, -5)!;
    const mild = estimateCalendarMonthKwh(baseClassroom, 1, 21, 10)!;
    expect(cold).toBeGreaterThan(mild);
    expect(estimateCalendarMonthKwh(baseClassroom, 7, 21, 30)).toBeNull();
  });

  it("tasarruf farkları işaretlidir: kışın sensör senaryosu aylık artış gösterebilir", () => {
    const c = runWhatIfComparison(baseClassroom, winter, { motionSensorLighting: true });
    expect(c.monthlySavedKwh).toBeLessThan(0);
    expect(c.monthlySavedPercent).toBeLessThan(0);
  });

  it("olağan dışı büyük sapmada tüm okul faturası uyarısı verir", () => {
    const r = calculateClassroomEnergy(
      { ...baseClassroom, actual: { electricKwh: 0, fuelKwh: 0, totalKwh: 10000, hasBreakdown: false } },
      winter
    );
    expect(r.deviationDiagnosis).toContain("tüm okula ait");
  });
});
