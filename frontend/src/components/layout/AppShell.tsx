"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Building2,
  Compass,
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

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/map", label: "Disaster Map", icon: MapIcon },
    ],
  },
  {
    label: "Emergency Operations",
    items: [
      { href: "/georoute", label: "GeoRoute", icon: Navigation },
      { href: "/geotrust", label: "GeoTrust Reports", icon: ShieldAlert },
      { href: "/infrastructure", label: "Infrastructure", icon: Building2 },
    ],
  },
  {
    label: "System",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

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

  const pageTitle =
    NAV_GROUPS.flatMap((group) => group.items).find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )?.label ?? "GEOCHAIN";

  if (pathname === "/" || pathname === "/login") return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FB] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:hidden"
              aria-label={mobileOpen ? "Tutup navigasi" : "Buka navigasi"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
            </button>
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101D35] text-white shadow-sm">
                <Compass aria-hidden="true" className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="block text-sm font-extrabold tracking-[0.12em] text-[#101D35]">
                  GEOCHAIN
                </span>
                <span className="hidden text-[10px] font-medium text-slate-500 sm:block">
                  EMERGENCY ACCESS INTELLIGENCE
                </span>
              </div>
            </Link>
          </div>

          <div className="hidden min-w-0 flex-1 px-6 lg:block">
            <p className="truncate text-sm font-semibold text-slate-800">{pageTitle}</p>
            <p className="text-[11px] text-slate-500">Sistem pendukung keputusan tanggap darurat</p>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/login"
                  className="hidden rounded-lg px-2.5 py-1 text-right text-[11px] leading-tight hover:bg-slate-50 sm:block"
                >
                  <div className="font-semibold text-slate-900">{user.name}</div>
                  <div className="text-[10px] font-medium uppercase text-blue-700">
                    {user.role === "verifier" ? "Verifikator Pusdalops" : "Petugas Lapangan"}
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <LogIn aria-hidden="true" className="h-3.5 w-3.5" />
                Login Petugas
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="relative flex flex-1">
        {mobileOpen && (
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-x-0 bottom-0 top-16 z-40 bg-slate-950/40 lg:hidden"
          />
        )}
        <aside
          aria-label="Navigasi utama"
          className={`fixed bottom-0 left-0 top-16 z-50 w-72 overflow-y-auto bg-[#101D35] px-4 py-5 text-white shadow-xl transition-transform lg:sticky lg:top-16 lg:z-20 lg:h-[calc(100vh-4rem)] lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <nav className="space-y-7">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  {group.label}
                </p>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active =
                      pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                            active
                              ? "bg-blue-600 text-white shadow-sm"
                              : "text-slate-300 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-xs font-semibold text-white">Informasi operasional</p>
            <p className="mt-1.5 text-[11px] leading-5 text-slate-300">
              GEOCHAIN mendukung keputusan petugas. Kondisi akses perlu diverifikasi di lapangan.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>

      <footer className="border-t border-slate-200 bg-white py-3.5 text-center text-[11px] leading-5 text-slate-500">
        <div className="px-4">
          <strong>GEOCHAIN</strong> · Data kebencanaan: <strong>MAGMA Indonesia, PVMBG</strong> ·
          Peta dasar &copy; OpenStreetMap contributors · Bukan kanal peringatan resmi PVMBG.
        </div>
      </footer>
    </div>
  );
}
