"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Pencil, RotateCcw, Save, X } from "lucide-react";

interface ReferenceRowEditorProps {
  refKey: string;
  unit: string;
  value: number;
  source: string;
  sourceUrl: string | null;
  verified: boolean;
  isDefault: boolean;
}

/** Yöneticinin tek bir referans değeri güncellediği satır içi form. */
export function ReferenceRowEditor(props: ReferenceRowEditorProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(props.value));
  const [source, setSource] = useState(props.isDefault ? "" : props.source);
  const [sourceUrl, setSourceUrl] = useState(props.isDefault ? "" : (props.sourceUrl ?? ""));
  const [verified, setVerified] = useState(props.isDefault ? true : props.verified);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(method: "PUT" | "DELETE", body?: unknown) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/reference-values/${encodeURIComponent(props.refKey)}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Kaydedilemedi.");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Sunucuya bağlanırken bir hata oluştu.");
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void send("PUT", { value: Number(value), source, sourceUrl, verified });
  }

  if (!open) {
    return (
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Pencil className="h-3.5 w-3.5" />
          Güncelle
        </button>
        {!props.isDefault && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Bu değer koddaki varsayılana döndürülsün mü?")) void send("DELETE");
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Varsayılan
          </button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-2 rounded-xl border border-line bg-slate-50 p-3">
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="text-xs font-medium text-slate-600">
          Değer ({props.unit})
          <input
            type="number"
            step="any"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm"
          />
        </label>
        <label className="text-xs font-medium text-slate-600 sm:col-span-2">
          Kaynak (ör. &ldquo;EPDK 1 Ekim 2026 tarife tablosu, resmî daire&rdquo;)
          <input
            type="text"
            required
            minLength={3}
            maxLength={300}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm"
          />
        </label>
        <label className="text-xs font-medium text-slate-600 sm:col-span-2">
          Kaynak bağlantısı (isteğe bağlı)
          <input
            type="url"
            maxLength={500}
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://"
            className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 self-end text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => setVerified(e.target.checked)}
            className="h-4 w-4 accent-eco"
          />
          Kaynaktan doğruladım
        </label>
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-lg bg-eco px-3 py-1.5 text-xs font-semibold text-white hover:bg-eco-dark disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" />
          {busy ? "Kaydediliyor..." : "Kaydet"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
          Vazgeç
        </button>
      </div>
    </form>
  );
}
