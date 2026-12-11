"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Building2,
  Compass,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Navigation,
  Settings,
  ShieldAlert,
  UserRound,
  X,
} from "lucide-react";
import type { SessionUser } from "@/types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/map", label: "Disaster Map", icon: MapIcon },
  { href: "/georoute", label: "GeoRoute", icon: Navigation },
  { href: "/geotrust", label: "GeoTrust", icon: ShieldAlert },
  { href: "/infrastructure", label: "Infrastructure", icon: Building2 },
] as const;

function isActiveRoute(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    if (pathname === "/" || pathname === "/login") return;
    const controller = new AbortController();
    fetch("/api/auth/login", { cache: "no-store", signal: controller.signal })
      .then((r) => r.json())
      .then((json: { data?: { user?: SessionUser | null } }) => {
        setUser(json.data?.user ?? null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUser(null);
      });
    return () => controller.abort();
  }, [pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    setUser(null);
    router.refresh();
  }

  if (pathname === "/" || pathname === "/login") return <>{children}</>;

  const profileLabel = user
    ? `${user.name} · ${user.role === "verifier" ? "Verifikator Pusdalops" : "Petugas Lapangan"}`
    : "Profil petugas";

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FB] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex min-h-16 w-full items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 xl:hidden"
            aria-label={mobileOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={mobileOpen}
            aria-controls="authenticated-mobile-navigation"
          >
            {mobileOpen ? (
              <X aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Menu aria-hidden="true" className="h-5 w-5" />
            )}
          </button>

          <Link
            href="/dashboard"
            className="flex min-w-0 shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 sm:gap-3"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#101D35] text-white">
              <Compass aria-hidden="true" className="h-[18px] w-[18px]" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-extrabold tracking-[0.12em] text-[#101D35]">
                GEOCHAIN
              </span>
              <span className="hidden text-[9px] font-medium tracking-wide text-slate-500 sm:block">
                EMERGENCY ACCESS INTELLIGENCE
              </span>
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden min-w-0 flex-1 items-center justify-center gap-1 xl:flex"
          >
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActiveRoute(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-[#101D35]"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto hidden shrink-0 items-center gap-2 xl:flex">
            <Link
              href="/geotrust"
              aria-label="Buka laporan GeoTrust"
              title="Laporan GeoTrust"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-[#101D35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Bell aria-hidden="true" className="h-[18px] w-[18px]" />
            </Link>
            <Link
              href="/settings"
              aria-label="Pengaturan"
              title="Pengaturan"
              aria-current={isActiveRoute(pathname, "/settings") ? "page" : undefined}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isActiveRoute(pathname, "/settings")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#101D35]"
              }`}
            >
              <Settings aria-hidden="true" className="h-[18px] w-[18px]" />
            </Link>

            <div
              aria-label={profileLabel}
              title={profileLabel}
              className="ml-1 flex min-w-0 max-w-48 items-center gap-2 border-l border-slate-200 pl-3"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#101D35] text-xs font-bold text-white">
                {user?.name.trim().charAt(0).toUpperCase() || (
                  <UserRound aria-hidden="true" className="h-4 w-4" />
                )}
              </span>
              {user && (
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-xs font-semibold text-slate-800">
                    {user.name}
                  </span>
                  <span className="block truncate text-[10px] text-slate-500">
                    {user.role === "verifier" ? "Verifikator Pusdalops" : "Petugas Lapangan"}
                  </span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-[#101D35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              Keluar
            </button>
          </div>
        </div>

        <nav
          id="authenticated-mobile-navigation"
          aria-label="Navigasi utama"
          className={`${mobileOpen ? "block" : "hidden"} border-t border-slate-200 bg-white px-4 py-3 shadow-lg sm:px-6 xl:hidden`}
        >
            <ul className="grid gap-1 sm:grid-cols-2">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = isActiveRoute(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                        active
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-700 hover:bg-slate-50 hover:text-[#101D35]"
                      }`}
                    >
                      <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                      {label}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  href="/settings"
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActiveRoute(pathname, "/settings") ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    isActiveRoute(pathname, "/settings")
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-700 hover:bg-slate-50 hover:text-[#101D35]"
                  }`}
                >
                  <Settings aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                  Pengaturan
                </Link>
              </li>
            </ul>

            <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#101D35] text-xs font-bold text-white">
                  {user?.name.trim().charAt(0).toUpperCase() || (
                    <UserRound aria-hidden="true" className="h-4 w-4" />
                  )}
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-sm font-semibold text-slate-800">
                    {user?.name ?? "Petugas GEOCHAIN"}
                  </span>
                  {user && (
                    <span className="block truncate text-xs text-slate-500">
                      {user.role === "verifier" ? "Verifikator Pusdalops" : "Petugas Lapangan"}
                    </span>
                  )}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href="/geotrust"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Buka laporan GeoTrust"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Bell aria-hidden="true" className="h-[18px] w-[18px]" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <LogOut aria-hidden="true" className="h-4 w-4" />
                  Keluar
                </button>
              </div>
            </div>
        </nav>
      </header>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-10 2xl:px-12">
        <div className="w-full">{children}</div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-3.5 text-center text-[11px] leading-5 text-slate-500">
        <div className="px-4">
          <strong>GEOCHAIN</strong> · Data kebencanaan: <strong>MAGMA Indonesia, PVMBG</strong> ·
          Peta dasar &copy; OpenStreetMap contributors · Bukan kanal peringatan resmi PVMBG.
        </div>
      </footer>
    </div>
  );
}
