import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";

export default async function PanelPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/giris");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-[#0F172A]">
          Hoş geldiniz, {session.fullName}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          EkoSınıf İkiz kontrol paneliniz hazır. Sınıflarınızı ve enerji simülasyonlarınızı buradan yönetebilirsiniz.
        </p>
      </div>
    </div>
  );
}
