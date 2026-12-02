import { describe, expect, it } from "vitest";
import {
  heatColor,
  layoutDesks,
  layoutLamps,
  layoutWindows,
  particleCount,
  roomDimensions,
} from "../twinGeometry";

describe("3D ikiz geometrisi", () => {
  it("alanı koruyan dikdörtgen oda üretir", () => {
    const { width, depth } = roomDimensions(56, 3.2);
    expect(width * depth).toBeCloseTo(56, 5);
    expect(depth / width).toBeCloseTo(0.8, 5);
  });

  it("pencereleri duvara sığdırır ve üst üste bindirmez", () => {
    const { width } = roomDimensions(56, 3.2);
    const ws = layoutWindows(4, 2.2, width, 3.2);
    expect(ws).toHaveLength(4);
    for (let i = 1; i < ws.length; i++) {
      expect(ws[i].x - ws[i].w / 2).toBeGreaterThan(ws[i - 1].x + ws[i - 1].w / 2);
    }
    const left = ws[0].x - ws[0].w / 2;
    const right = ws[3].x + ws[3].w / 2;
    expect(right - left).toBeLessThanOrEqual(width * 0.9 + 1e-9);
    expect(ws.every((w) => w.y + w.h / 2 < 3.2)).toBe(true);
  });

  it("çok sayıda pencerede de duvar dışına taşmaz", () => {
    const ws = layoutWindows(20, 4, 8, 3);
    const span = ws[ws.length - 1].x + ws[ws.length - 1].w / 2 - (ws[0].x - ws[0].w / 2);
    expect(span).toBeLessThanOrEqual(8 * 0.9 + 1e-9);
  });

  it("öğrenci ve lamba sayısını sınırlar", () => {
    expect(layoutDesks(30, 8.4, 6.7)).toHaveLength(30);
    expect(layoutDesks(500, 8.4, 6.7)).toHaveLength(40);
    expect(layoutDesks(0, 8.4, 6.7)).toHaveLength(0);
    expect(layoutLamps(12, 8.4, 6.7)).toHaveLength(12);
  });

  it("ısı rengi düşük kayıpta mavi, yüksek kayıpta kırmızıdır", () => {
    expect(heatColor(0)).toBe("#38bdf8");
    expect(heatColor(200)).toBe("#dc2626");
    expect(heatColor(-5)).toBe("#38bdf8");
    expect(heatColor(40)).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("sızıntı parçacığı sayısı kayıpla artar ve sınırlıdır", () => {
    expect(particleCount(0)).toBe(0);
    expect(particleCount(400)).toBe(100);
    expect(particleCount(100000)).toBe(260);
  });
});
