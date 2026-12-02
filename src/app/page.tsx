import Link from "next/link";
import {
  Leaf,
  ThermometerSnowflake,
  Zap,
  Sparkles,
  ArrowRight,
  School,
  BarChart3,
  ShieldCheck,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getCurrentSession();

  return (
    <div className="w-full">
      {/* Hero Bölümü */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-[#059669]">
              <Leaf className="h-3.5 w-3.5" />
              Okul Enerji ve Isı Kaybı Dijital İkiz Platformu
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl">
              Sınıfınızın Enerji İkizini Oluşturun,{" "}
              <span className="text-[#059669]">Gizli Kayıpları Keşfedin</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              EkoSınıf İkiz; Fen Bilimleri, Bilişim, Coğrafya ve STEM dersleri için
              tasarlanmış interaktif bir dijital ikiz platformudur. Sınıfınızın cam
              türü, yalıtım, ısınma stili, aydınlatma ve dijital cihaz yüklerini
              modelleyerek gerçek enerji tüketimiyle karşılaştırın.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {session ? (
                <Link
                  href="/panel"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#047857] transition-colors sm:w-auto"
                >
                  Kontrol Paneline Git
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/kayit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#047857] transition-colors sm:w-auto"
                  >
                    Ücretsiz Hesap Oluştur
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/giris"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-6 py-3.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors sm:w-auto"
                  >
                    Giriş Yap
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Özellikler */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#0F172A] sm:text-3xl">
            Teorik Fizikten Gerçek Okul Verisine
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Öğrenciler enerji dönüşümü ve ısı yalıtımını kendi sınıflarının verileriyle somutlaştırır.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
              <School className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#0F172A]">
              Dijital İkiz Sınıf Modeli
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Sınıf alanı, tavan yüksekliği, cam sayısı ve türü (Tek Cam, Çift Cam,
              Isıcam), ısınma sistemi, lambalar ve akıllı tahta gibi cihazları tek formda tanımlayın.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
              <ThermometerSnowflake className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#0F172A]">
              Gizli Isı Kaybı ve Sapma Analizi
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              İletim ve havalandırma ısı kayıplarını deterministik fizik formülleriyle
              hesaplayın; gerçek sayaç/fatura verisiyle kıyaslayarak yalıtım kaçaklarını tespit edin.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#0F172A]">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#0F172A]">
              &ldquo;Ne Olurdu?&rdquo; Tasarruf Senaryoları
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Tek tıkla floresanları LED&apos;e, tek camı Isıcam&apos;a çevirin veya hedef sıcaklığı
              2°C düşürün; aylık kWh ve yıllık CO₂ tasarrufunu grafiklerle karşılaştırın.
            </p>
          </div>
        </div>

        {/* Alt Bilgi Bandı */}
        <div className="mt-10 grid grid-cols-1 gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <Zap className="h-5 w-5 shrink-0 text-[#059669]" />
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">Anlık Fizik Motoru</p>
              <p className="text-xs text-slate-500">Sunucu tarafında deterministik hesaplama</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <BarChart3 className="h-5 w-5 shrink-0 text-[#059669]" />
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">Etkileşimli Grafikler</p>
              <p className="text-xs text-slate-500">Isı kaybı dağılımı ve senaryo kıyası</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#059669]" />
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">Adil Günlük Kota</p>
              <p className="text-xs text-slate-500">Kullanıcı başı günlük 5 simülasyon hakkı</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
