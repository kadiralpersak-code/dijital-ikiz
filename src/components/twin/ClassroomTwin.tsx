"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Flame, Box } from "lucide-react";
import {
  HEAT_SCALE,
  heatColor,
  layoutWindows,
  perM2,
  roomDimensions,
  type TwinClassroom,
  type TwinLosses,
} from "@/lib/twinGeometry";
import { fmt } from "@/lib/format";

/** WebGL yoksa veya sahne yüklenirken gösterilen ön cephe şeması (hiçbir zaman boş kalmaz). */
function TwinFallback({
  classroom,
  losses,
  heatMode,
}: {
  classroom: TwinClassroom;
  losses: TwinLosses | null;
  heatMode: boolean;
}) {
  const { width, height } = roomDimensions(classroom.areaM2, classroom.ceilingHeightM);
  const windows = layoutWindows(classroom.windowCount, classroom.singleWindowAreaM2, width, height);
  const heat = heatMode && losses;
  const wall = heat ? heatColor(perM2(losses.wallW, losses.wallAreaM2)) : "#E2E8F0";
  const glass = heat ? heatColor(perM2(losses.windowW, losses.windowAreaM2)) : "#BAE6FD";
  const pad = 0.6;
  return (
    <svg
      viewBox={`${-width / 2 - pad} ${-pad} ${width + pad * 2} ${height + pad * 2}`}
      className="h-full w-full"
      role="img"
      aria-label="Sınıfın dış cephe şeması"
    >
      <g transform={`scale(1,-1) translate(0,${-height})`}>
        <rect x={-width / 2} y={0} width={width} height={height} fill={wall} rx={0.05} />
        {windows.map((w, i) => (
          <rect key={i} x={w.x - w.w / 2} y={w.y - w.h / 2} width={w.w} height={w.h} fill={glass} />
        ))}
      </g>
    </svg>
  );
}

const ClassroomScene = dynamic(() => import("./ClassroomScene"), { ssr: false });

function useWebGLAvailable(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      setOk(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl")));
    } catch {
      setOk(false);
    }
  }, []);
  return ok;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export function HeatLegend({ losses, areaM2 }: { losses: TwinLosses; areaM2: number }) {
  const rows = [
    { label: "Pencere", w: losses.windowW, a: losses.windowAreaM2 },
    { label: "Dış duvar", w: losses.wallW, a: losses.wallAreaM2 },
    { label: "Çatı", w: losses.roofW, a: areaM2 },
    { label: "Döşeme", w: losses.floorW, a: areaM2 },
  ].filter((r) => r.w > 0);
  const gradient = `linear-gradient(90deg, ${HEAT_SCALE.map(
    (s) => `rgb(${s.color.join(",")}) ${(s.at / HEAT_SCALE[HEAT_SCALE.length - 1].at) * 100}%`
  ).join(", ")})`;

  return (
    <div className="space-y-2.5 text-xs text-slate-600">
      <div>
        <div className="h-2 w-full rounded-full" style={{ background: gradient }} />
        <div className="mt-1 flex justify-between text-[11px] text-slate-500">
          <span>0 W/m²</span>
          <span>40</span>
          <span>80+ W/m²</span>
        </div>
      </div>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ background: heatColor(perM2(r.w, r.a)) }}
              />
              {r.label}
            </span>
            <span className="whitespace-nowrap tabular-nums">
              {fmt(perM2(r.w, r.a), 0)} W/m² • {fmt(r.w, 0)} W
            </span>
          </li>
        ))}
        <li className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Sızıntı (mavi parçacıklar)
          </span>
          <span className="whitespace-nowrap tabular-nums">{fmt(losses.infiltrationW, 0)} W</span>
        </li>
        <li className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Öğrencilerin verdiği ısı
          </span>
          <span className="whitespace-nowrap tabular-nums">+{fmt(losses.peopleGainW, 0)} W</span>
        </li>
      </ul>
      <p className="text-[11px] text-slate-500">
        Dış sıcaklık {fmt(losses.outdoorTempC, 1)} °C, iç sıcaklık 21 °C için.
      </p>
    </div>
  );
}

interface ClassroomTwinProps {
  classroom: TwinClassroom;
  losses: TwinLosses | null;
  /** Ana sayfa: kendiliğinden döner, yakınlaştırma kapalı, düğme yok */
  variant?: "hero" | "panel";
  className?: string;
}

export function ClassroomTwin({ classroom, losses, variant = "panel", className }: ClassroomTwinProps) {
  const webgl = useWebGLAvailable();
  const reducedMotion = useReducedMotion();
  const [heatMode, setHeatMode] = useState(true);
  const isHero = variant === "hero";

  return (
    <div className={`relative ${className ?? ""}`}>
      <div className="absolute inset-0">
        {webgl ? (
          <ClassroomScene
            classroom={classroom}
            losses={losses}
            heatMode={heatMode}
            autoRotate={isHero}
            interactive={!isHero}
            reducedMotion={reducedMotion}
          />
        ) : (
          <TwinFallback classroom={classroom} losses={losses} heatMode={heatMode} />
        )}
      </div>

      {!isHero && losses && (
        <div className="absolute left-3 top-3 flex gap-1 rounded-xl border border-line bg-white/90 p-1 shadow-sm backdrop-blur">
          <button
            type="button"
            onClick={() => setHeatMode(true)}
            aria-pressed={heatMode}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              heatMode ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Isı haritası
          </button>
          <button
            type="button"
            onClick={() => setHeatMode(false)}
            aria-pressed={!heatMode}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              !heatMode ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            Model
          </button>
        </div>
      )}
    </div>
  );
}
