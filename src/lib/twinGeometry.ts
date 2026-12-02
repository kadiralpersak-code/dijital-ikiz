/**
 * 3D dijital ikiz için saf geometri ve renk hesapları (Three.js'ten bağımsız,
 * test edilebilir). Ölçüler metre cinsindendir.
 */
import type {
  FacadeOrientation,
  FloorPosition,
  LampType,
  WindowType,
} from "@prisma/client";
import type { EnergyCalculationResult } from "./energyEngine";

export interface TwinClassroom {
  areaM2: number;
  ceilingHeightM: number;
  windowCount: number;
  singleWindowAreaM2: number;
  windowType: WindowType;
  floorPosition: FloorPosition;
  facadeOrientation: FacadeOrientation;
  studentCount: number;
  lampCount: number;
  lampType: LampType;
}

/** Isı haritası için yüzey başına kayıplar (W) ve sızıntı. */
export interface TwinLosses {
  windowW: number;
  wallW: number;
  roofW: number;
  floorW: number;
  infiltrationW: number;
  occupancyW: number;
  peopleGainW: number;
  windowAreaM2: number;
  wallAreaM2: number;
  /** Hesabın yapıldığı dış sıcaklık (etikette gösterilir) */
  outdoorTempC: number;
}

export function lossesFromResult(r: EnergyCalculationResult, outdoorTempC: number): TwinLosses {
  return {
    windowW: r.windowHeatLossW,
    wallW: r.wallHeatLossW,
    roofW: r.roofHeatLossW,
    floorW: r.floorHeatLossW,
    infiltrationW: r.infiltrationHeatLossW,
    occupancyW: r.occupancyVentilationHeatLossW,
    peopleGainW: r.peopleHeatGainW,
    windowAreaM2: r.windowAreaM2,
    wallAreaM2: r.netExteriorWallAreaM2,
    outdoorTempC,
  };
}

/** Sınıf dikdörtgen kabul edilir; derinlik/genişlik oranı 0,8. */
export function roomDimensions(areaM2: number, heightM: number) {
  const width = Math.sqrt(Math.max(1, areaM2) / 0.8);
  return { width, depth: Math.max(1, areaM2) / width, height: heightM };
}

export interface WindowRect {
  /** Duvar merkezine göre yatay konum */
  x: number;
  /** Zeminden pencere merkezinin yüksekliği */
  y: number;
  w: number;
  h: number;
}

/**
 * Pencereleri dış duvara eşit aralıklarla dizer. Toplam genişlik duvarın %90'ını
 * aşarsa pencereler oranı korunarak küçültülür (alan yine de görselde okunur).
 */
export function layoutWindows(
  count: number,
  areaEachM2: number,
  wallWidthM: number,
  heightM: number
): WindowRect[] {
  if (count <= 0 || areaEachM2 <= 0) return [];
  const maxH = Math.max(0.6, heightM - 1.3);
  let h = Math.min(1.6, maxH, Math.sqrt(areaEachM2 * 1.2));
  let w = areaEachM2 / h;
  const usable = wallWidthM * 0.9;
  // Boşluklar da pencere sayısıyla küçülür; toplam genişlik duvarın %90'ını aşmaz
  const gap = count > 1 ? Math.min(0.25, (usable * 0.2) / (count - 1)) : 0;
  const maxW = (usable - (count - 1) * gap) / count;
  if (w > maxW) {
    w = maxW;
    h = Math.min(h, maxH);
  }
  const span = count * w + (count - 1) * gap;
  const sill = 0.9;
  return Array.from({ length: count }, (_, i) => ({
    x: -span / 2 + w / 2 + i * (w + gap),
    y: sill + h / 2,
    w,
    h,
  }));
}

/** Sıraları tahtaya (sol duvar) bakacak şekilde ızgaraya dizer. */
export function layoutDesks(students: number, width: number, depth: number) {
  const n = Math.min(Math.max(0, Math.round(students)), 40);
  if (n === 0) return [];
  const cols = Math.max(1, Math.floor((depth - 1.2) / 0.9));
  const rows = Math.ceil(n / cols);
  const startX = -width / 2 + 2.2;
  const usableX = width - 3.2;
  const stepX = rows > 1 ? Math.min(1.1, usableX / (rows - 1)) : 0;
  const stepZ = cols > 1 ? (depth - 1.6) / (cols - 1) : 0;
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    return { x: startX + r * stepX, z: -depth / 2 + 0.8 + c * stepZ };
  });
}

export function layoutLamps(count: number, width: number, depth: number) {
  const n = Math.min(Math.max(0, Math.round(count)), 30);
  if (n === 0) return [];
  const cols = Math.ceil(Math.sqrt((n * width) / depth));
  const rows = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return {
      x: -width / 2 + (width / cols) * (c + 0.5),
      z: -depth / 2 + (depth / rows) * (r + 0.5),
    };
  });
}

/**
 * Isı haritası ölçeği (W/m²): düşük kayıp mavi, orta açık turuncu, yüksek kırmızı.
 * Ara durak açık renk tutulur; mavi ile sarı doğrudan karışınca bulanık yeşil oluşuyordu.
 */
export const HEAT_SCALE = [
  { at: 0, color: [56, 189, 248] },
  { at: 12, color: [224, 242, 254] },
  { at: 30, color: [253, 186, 116] },
  { at: 55, color: [249, 115, 22] },
  { at: 80, color: [220, 38, 38] },
] as const;

function toHex(rgb: readonly number[]): string {
  return `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

export function heatColor(wattPerM2: number): string {
  const v = Math.max(0, wattPerM2);
  const last = HEAT_SCALE[HEAT_SCALE.length - 1];
  if (v >= last.at) return toHex(last.color);
  for (let i = 0; i < HEAT_SCALE.length - 1; i++) {
    const lo = HEAT_SCALE[i];
    const hi = HEAT_SCALE[i + 1];
    if (v <= hi.at) {
      const t = (v - lo.at) / (hi.at - lo.at);
      return toHex(lo.color.map((c, k) => c + (hi.color[k] - c) * t));
    }
  }
  return toHex(last.color);
}

export function perM2(watts: number, area: number): number {
  return area > 0 ? watts / area : 0;
}

/** Sızıntı parçacık sayısı: kayıpla orantılı, 0–260 arası. */
export function particleCount(infiltrationW: number): number {
  return Math.round(Math.min(260, Math.max(0, infiltrationW / 4)));
}
