import { describe, expect, it } from "vitest";
import { writeFileSync } from "fs";
import { renderSimulationReport } from "../report/SimulationReport";
import { runWhatIfComparison } from "../energyEngine";
import { resolveActualConsumption } from "../classroomModel";
import { SAMPLE_CLASSROOM_DATA as S } from "../constants";

function sampleData(whatIf: Parameters<typeof runWhatIfComparison>[2]) {
  const physics = {
    ...S,
    actual: resolveActualConsumption({
      heatingStyle: S.heatingStyle,
      actualMonthlyEnergyKwh: 0,
      actualMonthlyElectricKwh: S.actualMonthlyElectricKwh,
      actualMonthlyFuelAmount: S.actualMonthlyFuelAmount,
    }),
  };
  return {
    userName: "Ayşe Öğretmen",
    generatedAt: new Date("2026-12-02T10:00:00Z"),
    simulatedAt: new Date("2026-12-01T09:30:00Z"),
    outdoorTempC: 5,
    targetIndoorTempC: 21,
    classroom: { ...S, province: "İstanbul", district: null },
    classroomIsCurrent: false,
    comparison: runWhatIfComparison(physics, { outdoorTempC: 5, targetIndoorTempC: 21 }, whatIf),
  };
}

describe("PDF rapor", () => {
  it("senaryolu simülasyon için geçerli bir PDF üretir", async () => {
    const pdf = await renderSimulationReport(
      sampleData({ upgradeToLed: true, sealWindows: true, lowerTempByC: 1 })
    );
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(20_000);
    if (process.env.REPORT_OUT) writeFileSync(process.env.REPORT_OUT, pdf);
  }, 30000);

  it("senaryosuz simülasyonda da PDF üretir", async () => {
    const pdf = await renderSimulationReport(sampleData({}));
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  }, 30000);
});
