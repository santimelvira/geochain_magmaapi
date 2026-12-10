"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  Building2,
  CheckCircle2,
  Compass,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  Navigation,
  Settings,
  ShieldAlert,
  X,
} from "lucide-react";
import type { SessionUser } from "@/types";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/map", label: "Peta GIS", icon: MapIcon },
  { href: "/hazards", label: "Hazard", icon: Activity },
  { href: "/georoute", label: "GeoRoute", icon: Navigation },
  { href: "/geotrust", label: "GeoTrust", icon: ShieldAlert },
  { href: "/verification", label: "Verifikasi", icon: CheckCircle2 },
  { href: "/infrastructure", label: "Infrastruktur", icon: Building2 },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    fetch("/api/auth/login", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: { data?: { user?: SessionUser | null } }) => {
        setUser(json.data?.user ?? null);
      })
      .catch(() => setUser(null));
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    setUser(null);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950 text-white shadow-xs">
        <div className="mx-auto flex h-15 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 xl:hidden"
              aria-label="Buka navigasi"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30">
                <Compass className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="block text-sm font-extrabold tracking-wide text-white">
                  GEOCHAIN
                </span>
                <span className="hidden text-[10px] text-slate-400 sm:block">
                  Geological Hazard &amp; Infrastructure Impact
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden items-center gap-1 xl:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-amber-500 font-semibold text-slate-950 shadow-xs"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/login"
                  className="hidden rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-right text-[11px] leading-tight hover:border-slate-700 sm:block"
                >
                  <div className="font-semibold text-white">{user.name}</div>
                  <div className="text-[10px] font-medium text-amber-400 uppercase">
                    {user.role === "verifier" ? "Verifikator Pusdalops" : "Petugas Lapangan"}
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </div>
            ) : (
              <Link
                href={`/login${pathname && pathname !== "/login" ? `?next=${encodeURIComponent(pathname)}` : ""}`}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  pathname === "/login"
                    ? "bg-amber-500 text-slate-950"
                    : "bg-blue-600 text-white hover:bg-blue-500"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Login Petugas
              </Link>
            )}
          </div>
        </div>

        {mobileOpen && (
          <nav className="border-t border-slate-800 bg-slate-950 px-4 py-3 xl:hidden">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                      active
                        ? "bg-amber-500 font-semibold text-slate-950"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-3.5 text-center text-[11px] text-slate-500">
        <div className="mx-auto max-w-7xl px-4">
          <strong>GEOCHAIN</strong> · Data kebencanaan bersumber dari{" "}
          <strong>MAGMA Indonesia, PVMBG</strong> · Peta dasar &copy; OpenStreetMap contributors ·
          Bukan kanal peringatan resmi PVMBG.
        </div>
      </footer>
    </div>
  );
}
