"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  BrickWall,
  ChevronDown,
  Coins,
  Fan,
  Layers,
  Lightbulb,
  PlugZap,
  Radar,
  Sparkles,
  ThermometerSnowflake,
  Wind,
} from "lucide-react";
import type { FuelInfo } from "@/lib/constants";

export type WhatIfToggleKey =
  | "upgradeToIsicam"
  | "upgradeToLed"
  | "addWallInsulation"
  | "sealWindows"
  | "switchToHeatPump"
  | "motionSensorLighting"
  | "eliminateStandby";

export type WhatIfToggles = Record<WhatIfToggleKey, boolean>;

export const EMPTY_WHAT_IF: WhatIfToggles = {
  upgradeToIsicam: false,
  upgradeToLed: false,
  addWallInsulation: false,
  sealWindows: false,
  switchToHeatPump: false,
  motionSensorLighting: false,
  eliminateStandby: false,
};

const TOGGLES: {
  key: WhatIfToggleKey;
  label: string;
  hint: string;
  icon: LucideIcon;
  iconClass: string;
}[] = [
  {
    key: "upgradeToIsicam",
    label: "Camları Isıcam Yap",
    hint: "U = 1,4 W/m²K ve sızdırmaz doğrama.",
    icon: Layers,
    iconClass: "text-eco",
  },
  {
    key: "upgradeToLed",
    label: "Lambaları LED'e Çevir",
    hint: "Floresan yerine 18 W LED kullanır.",
    icon: Lightbulb,
    iconClass: "text-warn",
  },
  {
    key: "addWallInsulation",
    label: "Dış Cepheyi Mantola",
    hint: "Duvar U değerini 0,35 W/m²K'ye düşürür.",
    icon: BrickWall,
    iconClass: "text-insulation",
  },
  {
    key: "sealWindows",
    label: "Pencerelere Fitil Çek",
    hint: "Doğrama sızıntısını %40 azaltır; en ucuz önlem.",
    icon: Wind,
    iconClass: "text-air",
  },
  {
    key: "switchToHeatPump",
    label: "Isı Pompasına Geç",
    hint: "COP 3: 1 kWh elektrikle 3 kWh ısı üretir.",
    icon: Fan,
    iconClass: "text-navy",
  },
  {
    key: "motionSensorLighting",
    label: "Hareket Sensörlü Aydınlatma",
    hint: "Lambalar %25 az yanar. Dikkat: kışın lamba ısısı da azalır!",
    icon: Radar,
    iconClass: "text-warn",
  },
  {
    key: "eliminateStandby",
    label: "Bekleme Modunu Kapat",
    hint: "Ders sonrası cihazları zamanlayıcılı prizle tamamen kapatır.",
    icon: PlugZap,
    iconClass: "text-danger",
  },
];

interface WhatIfPanelProps {
  toggles: WhatIfToggles;
  onToggle: (key: WhatIfToggleKey, value: boolean) => void;
  tempDropC: number;
  onTempDropChange: (value: number) => void;
  electricityPrice: string;
  onElectricityPriceChange: (value: string) => void;
  fuelPrice: string;
  onFuelPriceChange: (value: string) => void;
  fuel: FuelInfo | null;
  referenceNote: { asOf: string; hasStale: boolean; hasUnverified: boolean };
}

export function WhatIfPanel({
  toggles,
  onToggle,
  tempDropC,
  onTempDropChange,
  electricityPrice,
  onElectricityPriceChange,
  fuelPrice,
  onFuelPriceChange,
  fuel,
  referenceNote,
}: WhatIfPanelProps) {
  return (
    <div className="mt-5 space-y-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <Sparkles className="h-3.5 w-3.5 text-eco" />
        &ldquo;Ne Olurdu?&rdquo; (What-If) İyileştirme Senaryoları
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TOGGLES.map((t) => {
          const Icon = t.icon;
          return (
            <label
              key={t.key}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3.5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <input
                type="checkbox"
                checked={toggles[t.key]}
                onChange={(e) => onToggle(t.key, e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-eco"
              />
              <div>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
                  <Icon className={`h-4 w-4 ${t.iconClass}`} />
                  {t.label}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">{t.hint}</span>
              </div>
            </label>
          );
        })}
      </div>

      <div className="rounded-xl border border-line p-3.5">
        <label
          htmlFor="tempDropC"
          className="flex items-center justify-between gap-2 text-sm font-semibold text-navy"
        >
          <span className="flex items-center gap-1.5">
            <ThermometerSnowflake className="h-4 w-4 text-navy" />
            Termostatı Düşür
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs">
            {tempDropC === 0 ? "Değişiklik yok" : `-${tempDropC.toLocaleString("tr-TR")} °C`}
          </span>
        </label>
        <input
          id="tempDropC"
          type="range"
          min="0"
          max="4"
          step="0.5"
          value={tempDropC}
          onChange={(e) => onTempDropChange(Number(e.target.value))}
          className="mt-2 w-full accent-eco"
        />
        <p className="mt-1 text-xs text-slate-500">
          Her 1 °C düşüş, ısı kaybını iç-dış sıcaklık farkı oranında azaltır. Hedef 15 °C
          altına inmez.
        </p>
      </div>

      <details className="group rounded-xl border border-line p-3.5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-navy">
          <span className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-warn" />
            Birim Fiyatlar (TL) — maliyet ve geri ödeme hesabı için
          </span>
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="electricityPrice" className="block text-xs font-medium text-slate-600">
              Elektrik (TL/kWh)
            </label>
            <input
              id="electricityPrice"
              type="number"
              step="any"
              min="0.1"
              max="100"
              required
              value={electricityPrice}
              onChange={(e) => onElectricityPriceChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
            />
          </div>
          {fuel && (
            <div>
              <label htmlFor="fuelPrice" className="block text-xs font-medium text-slate-600">
                {fuel.label} (TL/{fuel.unit})
              </label>
              <input
                id="fuelPrice"
                type="number"
                step="any"
                min="0"
                max="1000"
                required
                value={fuelPrice}
                onChange={(e) => onFuelPriceChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Varsayılanlar{" "}
          <Link href="/referans" className="font-semibold text-eco hover:underline">
            Referans Değerler
          </Link>{" "}
          sayfasından gelir (
          {new Date(referenceNote.asOf).toLocaleDateString("tr-TR", { dateStyle: "long" })}
          {referenceNote.hasUnverified ? ", bir kısmı yaklaşık" : ""}). En doğru sonuç için okulunuzun
          faturasındaki vergiler dahil birim fiyatı girin.
          {referenceNote.hasStale && (
            <span className="text-warn-dark"> Bazı referans değerler güncellenmeli.</span>
          )}
        </p>
      </details>
    </div>
  );
}
