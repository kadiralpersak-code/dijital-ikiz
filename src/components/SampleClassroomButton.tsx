"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Sparkles } from "lucide-react";

export function SampleClassroomButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateSample() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/classrooms/sample", {
        method: "POST",
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Örnek sınıf eklenemedi.");
        return;
      }
      router.refresh();
    } catch {
      setError("Sunucu hatası oluştu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleCreateSample}
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-[#059669] hover:bg-emerald-100 transition-colors disabled:opacity-60 sm:w-auto cursor-pointer"
      >
        <Sparkles className="h-4 w-4" />
        {loading ? "Ekleniyor..." : "Örnek Sınıf Ekle (10-A Fen Sınıfı)"}
      </button>
      {error && <p className="mt-1.5 text-xs text-[#DC2626]">{error}</p>}
    </div>
  );
}
