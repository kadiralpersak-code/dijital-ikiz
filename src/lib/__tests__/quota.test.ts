import { describe, expect, it } from "vitest";
import {
  computeQuotaStatus,
  DAILY_SIMULATION_LIMIT,
  QUOTA_WINDOW_MS,
} from "../quota";

describe("quota — Kayan 24 Saatlik Simülasyon Kotası", () => {
  it("hiç kullanım yoksa 5/5 kalan hak döner", () => {
    const now = new Date("2026-12-02T12:00:00Z");
    const status = computeQuotaStatus([], now);

    expect(status.limit).toBe(DAILY_SIMULATION_LIMIT);
    expect(status.used).toBe(0);
    expect(status.remaining).toBe(5);
    expect(status.isExceeded).toBe(false);
    expect(status.nextResetAt).toBeNull();
  });

  it("son 24 saat dışındaki eski kayıtları kota hesabına dahil etmez", () => {
    const now = new Date("2026-12-02T12:00:00Z");
    const oldLog = new Date(now.getTime() - QUOTA_WINDOW_MS - 60_000);
    const recentLog1 = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const recentLog2 = new Date(now.getTime() - 1 * 60 * 60 * 1000);

    const status = computeQuotaStatus([oldLog, recentLog1, recentLog2], now);

    expect(status.used).toBe(2);
    expect(status.remaining).toBe(3);
    expect(status.isExceeded).toBe(false);
  });

  it("5 aktif kullanım olduğunda limit aşılır ve yenilenme zamanı hesaplanır", () => {
    const now = new Date("2026-12-02T12:00:00Z");
    const oldest = new Date("2026-12-02T08:00:00Z");
    const logs = [
      oldest,
      new Date("2026-12-02T09:00:00Z"),
      new Date("2026-12-02T10:00:00Z"),
      new Date("2026-12-02T11:00:00Z"),
      new Date("2026-12-02T11:30:00Z"),
    ];

    const status = computeQuotaStatus(logs, now);

    expect(status.used).toBe(5);
    expect(status.remaining).toBe(0);
    expect(status.isExceeded).toBe(true);
    expect(status.nextResetAt).toBe("2026-12-03T08:00:00.000Z");
  });
});
