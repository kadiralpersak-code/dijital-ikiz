"use client";

import Link from "next/link";
import { useState } from "react";
import { CloudSun, Loader2 } from "lucide-react";
import { MONTH_NAMES } from "@/lib/constants";
import { fmt } from "@/lib/format";

interface WeatherFetcherProps {
  classroomId: string;
  /** Sınıfa il girilmiş mi? */
  hasLocation: boolean;
  onTemperature: (temperatureC: number) => void;
}

/** Son 12 ay (içinde bulunulan ay dahil), yeniden eskiye. */
function recentMonths(now: Date): { year: number; month: number }[] {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
}

/**
 * Sınıfın il/ilçesine göre dış sıcaklığı sunucu üzerinden Open-Meteo'dan alır.
 * Simülasyon hakkı harcamaz; servis yanıt vermezse elle giriş her zaman mümkündür.
 */
export function WeatherFetcher({ classroomId, hasLocation, onTemperature }: WeatherFetcherProps) {
  const [months] = useState(() => recentMonths(new Date()));
  const [selected, setSelected] = useState(() => {
    const prev = months[1];
    return `${prev.year}-${prev.month}`;
  });
  const [loading, setLoading] = useState<"anlik" | "ay" | null>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  if (!hasLocation) {
    return (
      <p className="mt-2 text-xs text-slate-500">
        Hava durumundan otomatik sıcaklık almak için{" "}
        <Link href={`/siniflar/${classroomId}`} className="font-semibold text-eco hover:underline">
          sınıfa il ekleyin
        </Link>
        .
      </p>
    );
  }

  async function load(mode: "anlik" | "ay") {
    setLoading(mode);
    setMessage(null);
    const params = new URLSearchParams({ sinif: classroomId, mod: mode });
    if (mode === "ay") {
      const [year, month] = selected.split("-");
      params.set("yil", year);
      params.set("ay", month);
    }
    try {
      const response = await fetch(`/api/weather?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) {
        setMessage({ text: data.error || "Sıcaklık alınamadı.", isError: true });
        return;
      }
      onTemperature(data.temperatureC);
      setMessage({
        text: `${data.description}: ${fmt(data.temperatureC, 1)} °C • ${data.attribution}`,
        isError: false,
      });
    } catch {
      setMessage({ text: "Sunucuya bağlanırken bir hata oluştu.", isError: true });
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => load("anlik")}
          disabled={loading !== null}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-eco hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
        >
          {loading === "anlik" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <CloudSun className="h-3.5 w-3.5" />
          )}
          Şu anki sıcaklık
        </button>

        <div className="flex min-w-0 flex-1 gap-1.5">
          <select
            aria-label="Ortalama sıcaklığı alınacak ay"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-1.5 text-xs text-slate-700"
          >
            {months.map((m) => (
              <option key={`${m.year}-${m.month}`} value={`${m.year}-${m.month}`}>
                {MONTH_NAMES[m.month - 1]} {m.year}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => load("ay")}
            disabled={loading !== null}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            {loading === "ay" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Ay ortalaması
          </button>
        </div>
      </div>

      {message && (
        <p
          role={message.isError ? "alert" : "status"}
          className={`text-[11px] ${message.isError ? "text-danger" : "text-slate-500"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
