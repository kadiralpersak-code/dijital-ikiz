"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AlertCircle, Plus, Receipt, Trash2 } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MONTH_NAMES, type FuelInfo } from "@/lib/constants";
import { fmt } from "@/lib/format";


export interface BillRow {
  id: string;
  year: number;
  month: number;
  electricKwh: number;
  fuelAmount: number;
  totalKwh: number;
  /** O ayın ölçülmüş ortalama dış sıcaklığı; yoksa bölge ortalaması kullanılmıştır */
  outdoorTempC: number | null;
  /** Modelin aynı ay için tahmini; yaz tatilinde null */
  modelKwh: number | null;
}

interface BillHistoryProps {
  classroomId: string;
  fuel: FuelInfo | null;
  bills: BillRow[];
  hasLocation: boolean;
  weatherFailed: boolean;
}

export function BillHistory({
  classroomId,
  fuel,
  bills,
  hasLocation,
  weatherFailed,
}: BillHistoryProps) {
  const router = useRouter();
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [electricKwh, setElectricKwh] = useState("");
  const [fuelAmount, setFuelAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/classrooms/${classroomId}/bills`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: Number(year),
          month: Number(month),
          electricKwh: Number(electricKwh),
          fuelAmount: fuel ? Number(fuelAmount || 0) : 0,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Fatura kaydedilemedi.");
        return;
      }
      setElectricKwh("");
      setFuelAmount("");
      router.refresh();
    } catch {
      setError("Sunucuya bağlanırken bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(billId: string) {
    if (!window.confirm("Bu fatura kaydını silmek istediğinize emin misiniz?")) return;
    setDeletingId(billId);
    try {
      const response = await fetch(`/api/classrooms/${classroomId}/bills/${billId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Fatura silinemedi.");
        return;
      }
      router.refresh();
    } catch {
      setError("Silme işlemi sırasında bir hata oluştu.");
    } finally {
      setDeletingId(null);
    }
  }

  const chartData = bills.map((b) => ({
    name: `${MONTH_NAMES[b.month - 1].slice(0, 3)} ${String(b.year).slice(2)}`,
    Gerçek: b.totalKwh,
    Model: b.modelKwh,
  }));

  const comparable = bills.filter((b) => b.modelKwh !== null && b.modelKwh > 0);
  const avgDeviation =
    comparable.length > 0
      ? comparable.reduce(
          (sum, b) => sum + ((b.totalKwh - (b.modelKwh as number)) / (b.modelKwh as number)) * 100,
          0
        ) / comparable.length
      : null;

  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <div className="flex items-center gap-2 text-navy">
        <Receipt className="h-5 w-5 text-eco" />
        <h2 className="text-base font-bold">Aylık Fatura Geçmişi</h2>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Her ayın faturasını girerek dijital ikizin ay ay ne kadar isabetli olduğunu görün.
        Model tahmini 21 °C hedefle ve{" "}
        {hasLocation
          ? "sınıfın konumunda o ay ölçülen ortalama dış sıcaklıkla"
          : "iklim bölgesinin uzun yıllar ortalamasıyla (gerçek ölçüm için sınıfa il ekleyin)"}{" "}
        hesaplanır; simülasyon hakkı harcamaz.
        {hasLocation && " Hava verisi: Open-Meteo.com (CC BY 4.0)."}
      </p>

      {weatherFailed && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-warn-dark">
          Hava durumu servisine şu anda ulaşılamadı; model çizgisi bölge ortalamasıyla çizildi.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5 sm:items-end">
        <div>
          <label htmlFor="billMonth" className="block text-xs font-medium text-slate-600">
            Ay
          </label>
          <select
            id="billMonth"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm"
          >
            {MONTH_NAMES.map((name, i) => (
              <option key={name} value={String(i + 1)}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="billYear" className="block text-xs font-medium text-slate-600">
            Yıl
          </label>
          <input
            id="billYear"
            type="number"
            min="2015"
            max="2100"
            required
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="billElectric" className="block text-xs font-medium text-slate-600">
            Elektrik (kWh)
          </label>
          <input
            id="billElectric"
            type="number"
            min="0"
            step="any"
            required
            value={electricKwh}
            onChange={(e) => setElectricKwh(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 text-sm"
          />
        </div>
        {fuel ? (
          <div>
            <label htmlFor="billFuel" className="block text-xs font-medium text-slate-600">
              {fuel.label} ({fuel.unit})
            </label>
            <input
              id="billFuel"
              type="number"
              min="0"
              step="any"
              required
              value={fuelAmount}
              onChange={(e) => setFuelAmount(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 text-sm"
            />
          </div>
        ) : (
          <div className="hidden sm:block" />
        )}
        <button
          type="submit"
          disabled={saving}
          className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-eco px-3 py-2 text-sm font-semibold text-white hover:bg-eco-dark disabled:opacity-60 sm:col-span-1 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {saving ? "Kaydediliyor..." : "Faturayı Ekle"}
        </button>
      </form>

      {bills.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line p-4 text-center text-xs text-slate-500">
          Henüz fatura eklenmedi. Aynı ayı tekrar eklerseniz mevcut kayıt güncellenir.
        </p>
      ) : (
        <>
          {avgDeviation !== null && (
            <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
              {comparable.length} aylık ortalama sapma:{" "}
              <strong
                className={
                  avgDeviation >= 25
                    ? "text-danger"
                    : avgDeviation >= 10
                      ? "text-warn"
                      : "text-eco"
                }
              >
                %{avgDeviation > 0 ? "+" : ""}
                {avgDeviation.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}
              </strong>{" "}
              (gerçek fatura − model)
            </p>
          )}

          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#0F172A" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748B" }} />
                <Tooltip formatter={(value) => [`${fmt(Number(value), 1)} kWh`, ""]} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Gerçek" name="Gerçek fatura" fill="#0F172A" radius={[6, 6, 0, 0]} />
                <Line
                  dataKey="Model"
                  name="Dijital ikiz tahmini"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <ul className="mt-4 divide-y divide-line text-sm">
            {[...bills].reverse().map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-semibold text-navy">
                    {MONTH_NAMES[b.month - 1]} {b.year}
                  </p>
                  <p className="text-xs text-slate-500">
                    Elektrik {b.electricKwh.toLocaleString("tr-TR")} kWh
                    {fuel && ` • ${fuel.label} ${b.fuelAmount.toLocaleString("tr-TR")} ${fuel.unit}`}{" "}
                    • Toplam {b.totalKwh.toLocaleString("tr-TR", { maximumFractionDigits: 0 })} kWh
                    {b.modelKwh !== null &&
                      ` • Model ${b.modelKwh.toLocaleString("tr-TR", { maximumFractionDigits: 0 })} kWh`}
                    {b.modelKwh === null && " • Yaz tatili (model tahmini yok)"}
                    {b.modelKwh !== null &&
                      (b.outdoorTempC !== null
                        ? ` • Dış ort. ${fmt(b.outdoorTempC, 1)} °C (ölçüm)`
                        : " • Dış sıcaklık: bölge ortalaması")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(b.id)}
                  disabled={deletingId === b.id}
                  aria-label={`${MONTH_NAMES[b.month - 1]} ${b.year} faturasını sil`}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-danger hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === b.id ? "Siliniyor..." : "Sil"}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
