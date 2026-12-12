"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dispatch", label: "Distribusi Dinas" },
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

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    setUser(null);
    router.replace("/login");
    router.refresh();
  }

  if (pathname === "/" || pathname === "/login") return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC] text-[#101D35]">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 w-full items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="5" fill="#101D35" />
              <path
                d="M6 16C8.6 12.6 10.8 11 13.8 11C15.4 11 16.5 11.7 17.8 12.6"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="15.8" cy="7.5" r="1.8" fill="#60A5FA" />
            </svg>
            <span className="text-sm font-bold tracking-[0.08em] text-[#101D35]">GEOCHAIN</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden min-w-0 flex-1 items-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActiveRoute(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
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
              <Link
                href="/verification"
                aria-current={isActiveRoute(pathname, "/verification") ? "page" : undefined}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActiveRoute(pathname, "/verification")
                    ? "bg-[#EEF4FC] text-[#2563EB]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#101D35]"
                }`}
              >
                Verifikasi
              </Link>
            )}
          </nav>

          <div className="ml-auto hidden shrink-0 items-center gap-3 lg:flex">
            <Link
              href="/settings"
              aria-current={isActiveRoute(pathname, "/settings") ? "page" : undefined}
              className={`text-xs font-semibold transition-colors ${
                isActiveRoute(pathname, "/settings")
                  ? "text-[#2563EB]"
                  : "text-slate-600 hover:text-[#101D35]"
              }`}
            >
              Pengaturan
            </Link>

            {user && (
              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#101D35] text-[11px] font-bold text-white">
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
                <span className="max-w-36 leading-tight">
                  <span className="block truncate text-xs font-semibold text-[#101D35]">
                    {user.name}
                  </span>
                  <span className="block truncate text-[10px] text-slate-500">
                    {user.role === "verifier" ? "Verifikator" : "Petugas"}
                  </span>
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-[#101D35]"
            >
              Keluar
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={mobileOpen}
            aria-controls="authenticated-mobile-navigation"
            className="ml-auto inline-flex h-8 items-center justify-center rounded-md border border-slate-300 px-3 text-xs font-semibold text-[#101D35] hover:bg-slate-50 lg:hidden"
          >
            {mobileOpen ? "Tutup" : "Menu"}
          </button>
        </div>

        <nav
          id="authenticated-mobile-navigation"
          aria-label="Navigasi seluler"
          className={`${mobileOpen ? "block" : "hidden"} border-t border-slate-200 bg-white px-4 py-3 lg:hidden`}
        >
          <ul className="grid gap-1 sm:grid-cols-2">
            {NAV_ITEMS.map(({ href, label }) => {
              const active = isActiveRoute(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-md px-3 py-2 text-xs font-semibold ${
                      active
                        ? "bg-[#EEF4FC] text-[#2563EB]"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
            {user?.role === "verifier" && (
              <li>
                <Link
                  href="/verification"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-md px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Verifikasi
                </Link>
              </li>
            )}
            <li>
              <Link
                href="/settings"
                onClick={() => setMobileOpen(false)}
                className="block rounded-md px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Pengaturan
              </Link>
            </li>
          </ul>
          <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs">
            <span className="truncate font-semibold text-[#101D35]">
              {user ? `${user.name} (${user.role})` : "Petugas GEOCHAIN"}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-slate-300 px-3 py-1 font-semibold text-slate-700"
            >
              Keluar
            </button>
          </div>
        </nav>
      </header>

      <main className="min-w-0 flex-1 px-4 py-3.5 sm:px-6 lg:px-8">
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
