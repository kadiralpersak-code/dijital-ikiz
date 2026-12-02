import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { ClassroomForm } from "@/components/ClassroomForm";
import { getModelParameters } from "@/lib/referenceStore";

export default async function YeniSinifPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/giris");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href="/panel"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" />
        Panele Dön
      </Link>

      <div className="mt-4">
        <h1 className="text-2xl font-bold text-navy">
          Yeni Dijital İkiz Sınıf Oluştur
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Sınıfınızın fiziksel boyutlarını, cam ve ısınma özelliklerini, aydınlatma ve
          dijital cihazlarını girerek dijital ikiz modelini oluşturun.
        </p>
      </div>

      <div className="mt-6">
        <ClassroomForm mode="create" devicePresets={(await getModelParameters()).devicePresets} />
      </div>
    </div>
  );
}
