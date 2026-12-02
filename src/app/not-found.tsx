import Link from "next/link";
import { Compass, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-navy">
        <Compass className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-navy">
        Sayfa Bulunamadı (404)
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Aradığınız sayfa veya dijital ikiz sınıf kaydı taşınmış ya da silinmiş olabilir.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-eco px-5 py-2.5 text-sm font-semibold text-white hover:bg-eco-dark transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Ana Sayfaya Dön
      </Link>
    </div>
  );
}
