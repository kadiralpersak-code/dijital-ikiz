import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { getCurrentSession } from "@/lib/auth";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "EkoSınıf İkiz — Okul Enerji ve Isı Kaybı Dijital İkiz Platformu",
  description:
    "Öğretmen ve öğrenciler için sınıf bazlı ısı kaybı, elektrik tüketimi, karbon ayak izi ve tasarruf senaryosu dijital ikiz platformu.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSession();

  return (
    <html lang="tr" className={inter.variable}>
      <body className="min-h-screen bg-[#F8FAFC] font-sans text-[#0F172A] antialiased flex flex-col">
        <Navbar
          user={
            session
              ? { fullName: session.fullName, email: session.email }
              : null
          }
        />
        <main className="flex-1 w-full">{children}</main>
        <footer className="border-t border-[#E2E8F0] bg-white mt-12 print:hidden">
          <div className="mx-auto max-w-6xl px-4 py-6 text-center text-xs text-slate-500 sm:flex sm:items-center sm:justify-between sm:text-left">
            <p>© {new Date().getFullYear()} EkoSınıf İkiz — Okul Enerji ve Isı Kaybı Dijital İkiz Platformu</p>
            <p className="mt-1 sm:mt-0">
              Fen Bilimleri, Bilişim, Coğrafya ve STEM eğitimi için geliştirilmiştir.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
