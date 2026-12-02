import { Gauge, AlertTriangle, CheckCircle2 } from "lucide-react";
import { QUOTA_EXCEEDED_MESSAGE, type QuotaStatus } from "@/lib/quota";

interface QuotaBannerProps {
  quota: QuotaStatus;
}

export function QuotaBanner({ quota }: QuotaBannerProps) {
  const usedPercent = Math.min(
    100,
    Math.round((quota.used / Math.max(1, quota.limit)) * 100)
  );

  const barColor = quota.isExceeded
    ? "bg-[#DC2626]"
    : quota.remaining <= 1
      ? "bg-[#D97706]"
      : "bg-[#059669]";

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 ${
        quota.isExceeded
          ? "border-red-200 bg-red-50/80"
          : "border-[#E2E8F0] bg-white"
      }`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          {quota.isExceeded ? (
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#DC2626]" />
          ) : (
            <Gauge className="h-5 w-5 shrink-0 text-[#059669]" />
          )}
          <div>
            <p className="text-sm font-bold text-[#0F172A]">
              Bugünkü Kalan Simülasyon Hakkınız: {quota.remaining} / {quota.limit}
            </p>
            <p className="text-xs text-slate-600">
              Son 24 saatte {quota.used} simülasyon çalıştırıldı (kayan 24 saatlik pencere).
            </p>
          </div>
        </div>

        <span
          className={`inline-flex w-fit items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
            quota.isExceeded
              ? "bg-red-100 text-[#DC2626]"
              : "bg-emerald-50 text-[#059669]"
          }`}
        >
          {quota.isExceeded ? (
            "Limit Doldu (5/5)"
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {quota.remaining} Hak Aktif
            </>
          )}
        </span>
      </div>

      {/* İlerleme Çubuğu */}
      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${usedPercent}%` }}
        />
      </div>

      {quota.isExceeded && (
        <p className="mt-3 text-xs font-medium leading-relaxed text-[#DC2626]">
          {QUOTA_EXCEEDED_MESSAGE}
        </p>
      )}
    </div>
  );
}
