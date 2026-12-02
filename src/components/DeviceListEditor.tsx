"use client";

import type { Dispatch, SetStateAction } from "react";
import { Monitor, Plus, Trash2 } from "lucide-react";
import { DIGITAL_DEVICE_PRESETS, type DigitalDevice } from "@/lib/constants";

interface DeviceListEditorProps {
  devices: DigitalDevice[];
  onChange: Dispatch<SetStateAction<DigitalDevice[]>>;
}

/** Sınıftaki dijital cihazların (akıllı tahta, bilgisayar vb.) dinamik listesi. */
export function DeviceListEditor({ devices, onChange }: DeviceListEditorProps) {
  function addDevice(preset?: DigitalDevice) {
    onChange((prev) => [
      ...prev,
      preset
        ? { ...preset }
        : { name: "", count: 1, watt: 100, daily_hours: 4 },
    ]);
  }

  function updateDevice(
    index: number,
    field: keyof DigitalDevice,
    value: string,
  ) {
    onChange((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        if (field === "name") return { ...item, name: value };
        const numeric = Number(value);
        return { ...item, [field]: Number.isNaN(numeric) ? 0 : numeric };
      }),
    );
  }

  function removeDevice(index: number) {
    onChange((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-navy">
          <Monitor className="h-5 w-5 text-navy" />
          <h2 className="text-base font-bold">
            Dijital Cihazlar ve Elektrik Yükü
          </h2>
        </div>
        <button
          type="button"
          onClick={() => addDevice()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-eco hover:bg-emerald-100 cursor-pointer"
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
            className="rounded-full border border-line bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-eco transition-colors cursor-pointer"
          >
            + {preset.name} ({preset.watt} W)
          </button>
        ))}
      </div>

      {devices.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line p-4 text-center text-xs text-slate-500">
          Henüz dijital cihaz eklenmedi. Yukarıdaki hazır şablonları
          kullanabilir veya &ldquo;Özel Cihaz Ekle&rdquo; butonuna
          tıklayabilirsiniz.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {devices.map((device, index) => (
            <div
              key={index}
              className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-slate-50/70 p-3.5 sm:grid-cols-12 sm:items-end"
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
                  className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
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
                    onChange={(e) =>
                      updateDevice(index, "count", e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm"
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
                    onChange={(e) =>
                      updateDevice(index, "watt", e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm"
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
                    className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => removeDevice(index)}
                  aria-label="Cihazı kaldır"
                  className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-danger hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
