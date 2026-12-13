"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, LogOut, Menu, Settings, UserRound, X } from "lucide-react";
import type { SessionUser } from "@/types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/map", label: "Peta Bencana" },
  { href: "/hazards", label: "Kejadian" },
  { href: "/georoute", label: "GeoRoute" },
  { href: "/geotrust", label: "GeoTrust" },
  { href: "/infrastructure", label: "Infrastruktur" },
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

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    setUser(null);
    router.replace("/login");
    router.refresh();
  }

  if (pathname === "/" || pathname === "/login") return <>{children}</>;

  const profileLabel = user
    ? `${user.name} · ${user.role === "verifier" ? "Verifikator Pusdalops" : "Petugas Lapangan"}`
    : "Profil petugas";

  return (
    <div className="app-shell flex min-h-screen flex-col bg-[#F5F7FB] text-[#101D35]">
      <header className="sticky top-0 z-40 border-b border-blue-100 bg-white/95 shadow-sm shadow-blue-900/5 backdrop-blur">
        <div className="mx-auto flex min-h-16 w-full items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="6" fill="#101D35" />
              <path
                d="M6 16C8.6 12.6 10.8 11 13.8 11C15.4 11 16.5 11.7 17.8 12.6"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="15.8" cy="7.5" r="1.8" fill="#60A5FA" />
            </svg>
            <span className="leading-tight">
              <span className="block text-sm font-extrabold tracking-[0.1em] text-[#101D35]">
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
                  className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    active
                      ? "bg-[#EEF4FC] text-[#2563EB]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#101D35]"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
            {user?.role === "verifier" && (
              <>
                <Link
                  href="/dispatch"
                  aria-current={isActiveRoute(pathname, "/dispatch") ? "page" : undefined}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    isActiveRoute(pathname, "/dispatch")
                      ? "bg-[#EEF4FC] text-[#2563EB]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#101D35]"
                  }`}
                >
                  Distribusi Dinas
                </Link>
                <Link
                  href="/verification"
                  aria-current={isActiveRoute(pathname, "/verification") ? "page" : undefined}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    isActiveRoute(pathname, "/verification")
                      ? "bg-[#EEF4FC] text-[#2563EB]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#101D35]"
                  }`}
                >
                  Verifikasi
                </Link>
              </>
            )}
          </nav>

          <div className="ml-auto hidden shrink-0 items-center gap-2 xl:flex">
            <Link
              href="/geotrust"
              aria-label="Buka laporan GeoTrust"
              title="Laporan GeoTrust"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-[#101D35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <Bell aria-hidden="true" className="h-[18px] w-[18px]" />
            </Link>
            <Link
              href="/settings"
              aria-label="Pengaturan"
              title="Pengaturan"
              aria-current={isActiveRoute(pathname, "/settings") ? "page" : undefined}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                isActiveRoute(pathname, "/settings")
                  ? "bg-[#EEF4FC] text-[#2563EB]"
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
                  <span className="block truncate text-xs font-semibold text-[#101D35]">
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
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-[#101D35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              Keluar
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={mobileOpen}
            aria-controls="authenticated-mobile-navigation"
            className="ml-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-[#101D35] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] xl:hidden"
          >
            {mobileOpen ? (
              <X aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Menu aria-hidden="true" className="h-4 w-4" />
            )}
            <span>{mobileOpen ? "Tutup" : "Menu"}</span>
          </button>
        </div>

        <nav
          id="authenticated-mobile-navigation"
          aria-label="Navigasi seluler"
          className={`${mobileOpen ? "block" : "hidden"} border-t border-slate-200 bg-white px-4 py-3 shadow-lg sm:px-6 xl:hidden`}
        >
          <ul className="grid gap-1 sm:grid-cols-2">
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActiveRoute(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-10 items-center rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#EEF4FC] text-[#2563EB]"
                        : "text-slate-700 hover:bg-slate-100 hover:text-[#101D35]"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
            {user?.role === "verifier" && (
              <>
                <li>
                  <Link
                    href="/dispatch"
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActiveRoute(pathname, "/dispatch") ? "page" : undefined}
                    className={`flex min-h-10 items-center rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      isActiveRoute(pathname, "/dispatch")
                        ? "bg-[#EEF4FC] text-[#2563EB]"
                        : "text-slate-700 hover:bg-slate-100 hover:text-[#101D35]"
                    }`}
                  >
                    Distribusi Dinas
                  </Link>
                </li>
                <li>
                  <Link
                    href="/verification"
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActiveRoute(pathname, "/verification") ? "page" : undefined}
                    className={`flex min-h-10 items-center rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      isActiveRoute(pathname, "/verification")
                        ? "bg-[#EEF4FC] text-[#2563EB]"
                        : "text-slate-700 hover:bg-slate-100 hover:text-[#101D35]"
                    }`}
                  >
                    Verifikasi
                  </Link>
                </li>
              </>
            )}
            <li>
              <Link
                href="/settings"
                onClick={() => setMobileOpen(false)}
                aria-current={isActiveRoute(pathname, "/settings") ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  isActiveRoute(pathname, "/settings")
                    ? "bg-[#EEF4FC] text-[#2563EB]"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#101D35]"
                }`}
              >
                Pengaturan
              </Link>
            </li>
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-xs">
            <span className="truncate font-semibold text-[#101D35]">{profileLabel}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
            >
              <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </nav>
      </header>

      <main className="app-content min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-10 2xl:px-12">
        <div className="w-full">{children}</div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-2.5 text-center text-[11px] text-slate-500">
        <div className="px-4">
          <strong className="text-[#101D35]">GEOCHAIN</strong> · Data kebencanaan:{" "}
          <strong className="text-[#101D35]">MAGMA Indonesia, PVMBG</strong> · Basemap &copy;
          OpenStreetMap contributors · Bukan kanal peringatan resmi PVMBG.
        </div>
      </footer>
    </div>
  );
}
