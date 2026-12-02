"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Leaf,
  LayoutDashboard,
  School,
  Flame,
  LogOut,
  Menu,
  X,
  LogIn,
  UserPlus,
} from "lucide-react";

interface NavbarProps {
  user: {
    fullName: string;
    email: string;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = [
    { href: "/panel", label: "Panel", icon: LayoutDashboard },
    { href: "/siniflar/yeni", label: "Yeni Sınıf", icon: School },
    { href: "/simulasyon", label: "Simülasyon", icon: Flame },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setMobileOpen(false);
      router.push("/giris");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href={user ? "/panel" : "/"}
          className="flex items-center gap-2.5 text-[#0F172A] hover:opacity-90 transition-opacity"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">
              EkoSınıf İkiz
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Okul Enerji Dijital İkizi
            </span>
          </div>
        </Link>

        {/* Masaüstü Menü */}
        <nav className="hidden items-center gap-1 md:flex">
          {user ? (
            <>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/panel" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-emerald-50 text-[#059669]"
                        : "text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}

              <div className="ml-3 flex items-center gap-3 border-l border-[#E2E8F0] pl-4">
                <div className="text-right leading-tight">
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {user.fullName}
                  </p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#DC2626] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{loggingOut ? "Çıkılıyor..." : "Çıkış Yap"}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/giris"
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <LogIn className="h-4 w-4" />
                Giriş Yap
              </Link>
              <Link
                href="/kayit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857] transition-colors shadow-sm"
              >
                <UserPlus className="h-4 w-4" />
                Kayıt Ol
              </Link>
            </div>
          )}
        </nav>

        {/* Mobil Menü Butonu */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Menüyü aç veya kapat"
          className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-slate-700 hover:bg-slate-50 md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobil Açılır Menü */}
      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-3 md:hidden">
          {user ? (
            <div className="space-y-2">
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-sm font-semibold text-[#0F172A]">
                  {user.fullName}
                </p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <div className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        active
                          ? "bg-emerald-50 text-[#059669]"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-[#DC2626] hover:bg-red-100 disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Çıkış yapılıyor..." : "Çıkış Yap"}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                href="/giris"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-slate-700"
              >
                <LogIn className="h-4 w-4" />
                Giriş Yap
              </Link>
              <Link
                href="/kayit"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-lg bg-[#059669] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <UserPlus className="h-4 w-4" />
                Kayıt Ol
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
