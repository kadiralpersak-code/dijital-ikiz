import { redirect } from "next/navigation";
import { AlertTriangle, BadgeCheck, CircleDashed, ExternalLink, Library } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { getResolvedReferences } from "@/lib/referenceStore";
import {
  REFERENCE_CATEGORY_LABELS,
  STALE_AFTER_DAYS,
  type ReferenceCategory,
} from "@/lib/referenceValues";
import { ReferenceRowEditor } from "@/components/ReferenceRowEditor";

export const metadata = { title: "Referans Değerler — EkoSınıf İkiz" };

function dateTr(d: Date) {
  return d.toLocaleDateString("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" });
}

export default async function ReferansPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/giris?yonlendir=/referans");

  const refs = await getResolvedReferences();
  const admin = isAdminEmail(session.email);
  const staleCount = refs.filter((r) => r.isStale).length;
  const unverifiedCount = refs.filter((r) => !r.verified).length;
  const categories = Object.keys(REFERENCE_CATEGORY_LABELS) as ReferenceCategory[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-eco">
          <Library className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-navy">Referans Değerler</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Maliyet, karbon ve yatırım hesaplarında kullanılan fiyatlar, emisyon katsayıları ve
            ortalama cihaz güçleri. Her değerin kaynağı ve son güncelleme tarihi açıkça gösterilir.
            {admin
              ? " Yönetici olarak değerleri güncelleyebilirsiniz."
              : " Değerleri yalnızca yöneticiler güncelleyebilir."}
          </p>
        </div>
      </div>

      {(staleCount > 0 || unverifiedCount > 0) && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-warn-dark">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {unverifiedCount > 0 &&
              `${unverifiedCount} değer henüz bir kaynaktan doğrulanmadı (yaklaşık). `}
            {staleCount > 0 &&
              `${staleCount} değer ${STALE_AFTER_DAYS} günden eski; güncellenmesi önerilir. `}
            {admin
              ? "Resmî tarifelerden ve faturalardan doğrulayıp güncelleyin."
              : "Okulunuzun yöneticisine iletebilirsiniz."}
          </p>
        </div>
      )}

      {categories.map((cat) => (
        <section key={cat} className="mt-6 rounded-2xl border border-line bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-navy">{REFERENCE_CATEGORY_LABELS[cat]}</h2>
          <ul className="mt-3 divide-y divide-line">
            {refs
              .filter((r) => r.category === cat)
              .map((r) => (
                <li key={r.key} className="py-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy">{r.label}</p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {r.source}
                        {r.sourceUrl && (
                          <>
                            {" "}
                            <a
                              href={r.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 font-semibold text-eco hover:underline"
                            >
                              Kaynak
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </>
                        )}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span>
                          {r.isDefault ? "Varsayılan, " : ""}
                          {dateTr(r.updatedAt)}
                          {r.updatedBy ? ` • ${r.updatedBy}` : ""}
                        </span>
                        {r.verified ? (
                          <span className="inline-flex items-center gap-1 text-eco">
                            <BadgeCheck className="h-3.5 w-3.5" /> Doğrulandı
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-warn">
                            <CircleDashed className="h-3.5 w-3.5" /> Yaklaşık
                          </span>
                        )}
                        {r.isStale && <span className="text-danger">Güncellenmeli</span>}
                      </p>
                    </div>
                    <p className="shrink-0 text-lg font-bold text-navy sm:text-right">
                      {r.value.toLocaleString("tr-TR", { maximumFractionDigits: 3 })}{" "}
                      <span className="text-xs font-medium text-slate-500">{r.unit}</span>
                    </p>
                  </div>
                  {admin && (
                    <div className="mt-2">
                      <ReferenceRowEditor
                        refKey={r.key}
                        unit={r.unit}
                        value={r.value}
                        source={r.source}
                        sourceUrl={r.sourceUrl}
                        verified={r.verified}
                        isDefault={r.isDefault}
                      />
                    </div>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
