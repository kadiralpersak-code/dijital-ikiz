"use client";

import { Clock, Download, FileDown, Trash2 } from "lucide-react";
import type { SimulationHistoryItem } from "@/components/SimulationWorkspace";
import { fmt } from "@/lib/format";

function csvCell(value: string | number): string {
  const text = String(value);
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Geçmişi Türkçe Excel'in açabileceği (noktalı virgül ayraçlı, BOM'lu) CSV olarak indirir. */
function downloadHistoryCsv(history: SimulationHistoryItem[]) {
  const num = (v: number) =>
    v.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
  const header = [
    "Tarih",
    "Sınıf",
    "Senaryo",
    "Dış sıcaklık (°C)",
    "Hedef iç sıcaklık (°C)",
    "İletim kaybı (W)",
    "Havalandırma kaybı (W)",
    "İç kazanç (W)",
    "Aylık ısıtma (kWh)",
    "Aylık elektrik (kWh)",
    "Fatura − model (kWh)",
  ];
  const rows = history.map((h) => [
    new Date(h.createdAt).toLocaleString("tr-TR"),
    h.classroomName,
    h.scenarioLabel,
    num(h.outdoorTempC),
    num(h.targetIndoorTempC),
    num(h.conductionHeatLossW),
    num(h.ventilationHeatLossW),
    num(h.internalHeatGainW),
    num(h.estimatedMonthlyHeatingKwh),
    num(h.estimatedMonthlyElectricKwh),
    num(h.actualVsEstimatedDiffKwh),
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map(csvCell).join(";"))
    .join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ekosinif-simulasyonlar-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

interface SimulationHistoryListProps {
  history: SimulationHistoryItem[];
  activeSimulationId: string | null;
  deletingId: string | null;
  onSelect: (item: SimulationHistoryItem) => void;
  onDelete: (id: string) => void;
}

export function SimulationHistoryList({
  history,
  activeSimulationId,
  deletingId,
  onSelect,
  onDelete,
}: SimulationHistoryListProps) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-navy" />
          <h2 className="text-base font-bold text-navy">
            Kayıtlı Simülasyon Geçmişi ({history.length})
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">
            İncelemek için kayda tıklayın (kota harcamaz)
          </span>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => downloadHistoryCsv(history)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 print:hidden cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              CSV İndir
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line p-6 text-center text-sm text-slate-500">
          Henüz kayıtlı bir simülasyonunuz yok. Yukarıdan parametreleri seçip
          ilk simülasyonunuzu çalıştırın.
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {history.map((item) => {
            const isSelected = activeSimulationId === item.id;
            return (
              <div
                key={item.id}
                className={`flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isSelected
                    ? "border-eco bg-emerald-50/40"
                    : "border-line bg-slate-50/40 hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="flex-1 text-left cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-navy">
                      {item.classroomName}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-eco border border-emerald-200">
                      {item.scenarioLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Dış: {item.outdoorTempC}°C → İç: {item.targetIndoorTempC}°C
                    • Isıtma: {fmt(item.estimatedMonthlyHeatingKwh, 1)} kWh •
                    Elektrik: {fmt(item.estimatedMonthlyElectricKwh, 1)} kWh
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {new Date(item.createdAt).toLocaleString("tr-TR")}
                  </p>
                </button>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {item.comparison && (
                    <a
                      href={`/api/simulations/${item.id}/rapor`}
                      download
                      aria-label={`${item.classroomName} simülasyonunun PDF raporunu indir`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-eco hover:bg-emerald-50"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      PDF
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    disabled={deletingId === item.id}
                    aria-label="Simülasyonu sil"
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-danger hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deletingId === item.id ? "Siliniyor..." : "Sil"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
