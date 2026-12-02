"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import type { HeatingStyle, LampType, WindowType } from "@prisma/client";
import {
  Plus,
  Trash2,
  Save,
  AlertCircle,
  Monitor,
  Lightbulb,
  Flame,
  Maximize2,
  Gauge,
} from "lucide-react";
import {
  DIGITAL_DEVICE_PRESETS,
  HEATING_STYLE_LABELS,
  LAMP_TYPE_LABELS,
  WINDOW_TYPE_LABELS,
  type DigitalDevice,
} from "@/lib/constants";

export interface ClassroomFormInitialData {
  id?: string;
  name: string;
  areaM2: number;
  ceilingHeightM: number;
  windowCount: number;
  singleWindowAreaM2: number;
  windowType: WindowType;
  heatingStyle: HeatingStyle;
  lampCount: number;
  lampType: LampType;
  lampDailyHours: number;
  digitalDevices: DigitalDevice[];
  actualMonthlyEnergyKwh: number;
}

interface ClassroomFormProps {
  mode: "create" | "edit";
  initialData?: ClassroomFormInitialData;
}

const DEFAULT_DATA: ClassroomFormInitialData = {
  name: "",
  areaM2: 50,
  ceilingHeightM: 3.0,
  windowCount: 4,
  singleWindowAreaM2: 2.0,
  windowType: "CIFT_CAM",
  heatingStyle: "DOGALGAZ_KAZAN",
  lampCount: 10,
  lampType: "FLORESAN",
  lampDailyHours: 7,
  digitalDevices: [{ name: "Akıllı Tahta", count: 1, watt: 250, daily_hours: 6 }],
  actualMonthlyEnergyKwh: 650,
};

export function ClassroomForm({ mode, initialData }: ClassroomFormProps) {
  const router = useRouter();
  const data = initialData ?? DEFAULT_DATA;

  const [name, setName] = useState(data.name);
  const [areaM2, setAreaM2] = useState(String(data.areaM2));
  const [ceilingHeightM, setCeilingHeightM] = useState(String(data.ceilingHeightM));
  const [windowCount, setWindowCount] = useState(String(data.windowCount));
  const [singleWindowAreaM2, setSingleWindowAreaM2] = useState(
    String(data.singleWindowAreaM2)
  );
  const [windowType, setWindowType] = useState<WindowType>(data.windowType);
  const [heatingStyle, setHeatingStyle] = useState<HeatingStyle>(data.heatingStyle);
  const [lampCount, setLampCount] = useState(String(data.lampCount));
  const [lampType, setLampType] = useState<LampType>(data.lampType);
  const [lampDailyHours, setLampDailyHours] = useState(String(data.lampDailyHours));
  const [digitalDevices, setDigitalDevices] = useState<DigitalDevice[]>(
    data.digitalDevices.length > 0 ? data.digitalDevices : []
  );
  const [actualMonthlyEnergyKwh, setActualMonthlyEnergyKwh] = useState(
    String(data.actualMonthlyEnergyKwh)
  );

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function addDevice(preset?: DigitalDevice) {
    setDigitalDevices((prev) => [
      ...prev,
      preset
        ? { ...preset }
        : { name: "", count: 1, watt: 100, daily_hours: 4 },
    ]);
  }

  function updateDevice(
    index: number,
    field: keyof DigitalDevice,
    value: string
  ) {
    setDigitalDevices((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        if (field === "name") return { ...item, name: value };
        const numeric = Number(value);
        return { ...item, [field]: Number.isNaN(numeric) ? 0 : numeric };
      })
    );
  }

  function removeDevice(index: number) {
    setDigitalDevices((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        name,
        areaM2: Number(areaM2),
        ceilingHeightM: Number(ceilingHeightM),
        windowCount: Number(windowCount),
        singleWindowAreaM2: Number(singleWindowAreaM2),
        windowType,
        heatingStyle,
        lampCount: Number(lampCount),
        lampType,
        lampDailyHours: Number(lampDailyHours),
        digitalDevices,
        actualMonthlyEnergyKwh: Number(actualMonthlyEnergyKwh),
      };

      const url =
        mode === "edit" && data.id
          ? `/api/classrooms/${data.id}`
          : "/api/classrooms";
      const method = mode === "edit" ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Sınıf kaydedilemedi. Alanları kontrol edin.");
        return;
      }

      router.push("/panel");
      router.refresh();
    } catch {
      setError("Sunucuya bağlanırken bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!data.id) return;
    const confirmed = window.confirm(
      "Bu sınıfı ve bağlı simülasyon kayıtlarını silmek istediğinize emin misiniz? (Günlük kullanım kotanız etkilenmez.)"
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/classrooms/${data.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result.error || "Sınıf silinemedi.");
        return;
      }
      router.push("/panel");
      router.refresh();
    } catch {
      setError("Silme işlemi sırasında bir hata oluştu.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Fiziksel Boyutlar ve Pencere */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <Maximize2 className="h-5 w-5 text-[#059669]" />
          <h2 className="text-base font-bold">Fiziksel Boyutlar ve Cam Özellikleri</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="block text-sm font-medium text-[#0F172A]">
              Sınıf Adı
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: 10-A Fen Sınıfı"
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label htmlFor="areaM2" className="block text-sm font-medium text-[#0F172A]">
              Sınıf Büyüklüğü (m²)
            </label>
            <input
              id="areaM2"
              type="number"
              step="0.5"
              min="10"
              max="1000"
              required
              value={areaM2}
              onChange={(e) => setAreaM2(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="ceilingHeightM"
              className="block text-sm font-medium text-[#0F172A]"
            >
              Tavan Yüksekliği (m)
            </label>
            <input
              id="ceilingHeightM"
              type="number"
              step="0.1"
              min="2.0"
              max="8.0"
              required
              value={ceilingHeightM}
              onChange={(e) => setCeilingHeightM(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="windowCount"
              className="block text-sm font-medium text-[#0F172A]"
            >
              Cam / Pencere Sayısı
            </label>
            <input
              id="windowCount"
              type="number"
              min="0"
              max="40"
              required
              value={windowCount}
              onChange={(e) => setWindowCount(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="singleWindowAreaM2"
              className="block text-sm font-medium text-[#0F172A]"
            >
              Tek Pencere Alanı (m²)
            </label>
            <input
              id="singleWindowAreaM2"
              type="number"
              step="0.1"
              min="0.2"
              max="20"
              required
              value={singleWindowAreaM2}
              onChange={(e) => setSingleWindowAreaM2(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="windowType"
              className="block text-sm font-medium text-[#0F172A]"
            >
              Cam Türü
            </label>
            <select
              id="windowType"
              value={windowType}
              onChange={(e) => setWindowType(e.target.value as WindowType)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {(Object.keys(WINDOW_TYPE_LABELS) as WindowType[]).map((key) => (
                <option key={key} value={key}>
                  {WINDOW_TYPE_LABELS[key].label} — {WINDOW_TYPE_LABELS[key].description}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 2. Isınma ve Aydınlatma */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <Flame className="h-5 w-5 text-[#D97706]" />
          <h2 className="text-base font-bold">Isınma Stili ve Aydınlatma</h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="heatingStyle"
              className="block text-sm font-medium text-[#0F172A]"
            >
              Isınma Stili
            </label>
            <select
              id="heatingStyle"
              value={heatingStyle}
              onChange={(e) => setHeatingStyle(e.target.value as HeatingStyle)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {(Object.keys(HEATING_STYLE_LABELS) as HeatingStyle[]).map((key) => (
                <option key={key} value={key}>
                  {HEATING_STYLE_LABELS[key].label} —{" "}
                  {HEATING_STYLE_LABELS[key].description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="lampType"
              className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A]"
            >
              <Lightbulb className="h-4 w-4 text-[#D97706]" />
              Lamba Türü
            </label>
            <select
              id="lampType"
              value={lampType}
              onChange={(e) => setLampType(e.target.value as LampType)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {(Object.keys(LAMP_TYPE_LABELS) as LampType[]).map((key) => (
                <option key={key} value={key}>
                  {LAMP_TYPE_LABELS[key].label} ({LAMP_TYPE_LABELS[key].description})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lampCount"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Lamba Adedi
              </label>
              <input
                id="lampCount"
                type="number"
                min="0"
                max="100"
                required
                value={lampCount}
                onChange={(e) => setLampCount(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="lampDailyHours"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Günlük Saat
              </label>
              <input
                id="lampDailyHours"
                type="number"
                step="0.5"
                min="0"
                max="24"
                required
                value={lampDailyHours}
                onChange={(e) => setLampDailyHours(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Dijital Cihazlar */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-[#0F172A]">
            <Monitor className="h-5 w-5 text-[#0F172A]" />
            <h2 className="text-base font-bold">Dijital Cihazlar ve Elektrik Yükü</h2>
          </div>
          <button
            type="button"
            onClick={() => addDevice()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#059669] hover:bg-emerald-100 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Özel Cihaz Ekle
          </button>
        </div>

        {/* Hızlı Şablonlar */}
        <div className="mt-3 flex flex-wrap gap-2">
          {DIGITAL_DEVICE_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => addDevice(preset)}
              className="rounded-full border border-[#E2E8F0] bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#059669] transition-colors cursor-pointer"
            >
              + {preset.name} ({preset.watt} W)
            </button>
          ))}
        </div>

        {digitalDevices.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-[#E2E8F0] p-4 text-center text-xs text-slate-500">
            Henüz dijital cihaz eklenmedi. Yukarıdaki hazır şablonları kullanabilir veya
            &ldquo;Özel Cihaz Ekle&rdquo; butonuna tıklayabilirsiniz.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {digitalDevices.map((device, index) => (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-slate-50/70 p-3.5 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-600">
                    Cihaz Adı
                  </label>
                  <input
                    type="text"
                    required
                    value={device.name}
                    onChange={(e) => updateDevice(index, "name", e.target.value)}
                    placeholder="Örn: Akıllı Tahta"
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:col-span-7">
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Adet
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={device.count}
                      onChange={(e) => updateDevice(index, "count", e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Güç (W)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      required
                      value={device.watt}
                      onChange={(e) => updateDevice(index, "watt", e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Saat/Gün
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.1"
                      max="24"
                      required
                      value={device.daily_hours}
                      onChange={(e) =>
                        updateDevice(index, "daily_hours", e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeDevice(index)}
                    aria-label="Cihazı kaldır"
                    className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Gerçek Aylık Tüketim */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <Gauge className="h-5 w-5 text-[#059669]" />
          <h2 className="text-base font-bold">Gerçek Sayaç / Fatura Tüketimi</h2>
        </div>
        <div className="mt-4">
          <label
            htmlFor="actualMonthlyEnergyKwh"
            className="block text-sm font-medium text-[#0F172A]"
          >
            Gerçek Aylık Toplam Enerji Tüketimi (kWh)
          </label>
          <input
            id="actualMonthlyEnergyKwh"
            type="number"
            step="1"
            min="0"
            max="100000"
            required
            value={actualMonthlyEnergyKwh}
            onChange={(e) => setActualMonthlyEnergyKwh(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm sm:max-w-xs focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Okul faturanızın sınıf başına düşen aylık toplam (ısınma + elektrik) kWh
            değerini girin. Simülasyon motoru teorik hesapla kıyaslayarak gizli kayıpları raporlar.
          </p>
        </div>
      </section>

      {/* Aksiyon Butonları */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        {mode === "edit" && data.id ? (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-[#DC2626] hover:bg-red-100 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? "Siliniyor..." : "Sınıfı Sil"}
          </button>
        ) : (
          <div />
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#047857] transition-colors disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving
            ? "Kaydediliyor..."
            : mode === "edit"
              ? "Değişiklikleri Kaydet"
              : "Sınıf İkizini Oluştur"}
        </button>
      </div>
    </form>
  );
}
