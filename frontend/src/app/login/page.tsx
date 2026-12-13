"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FormSkeleton, LoginSkeleton } from "@/components/shared/Skeletons";
import type { SessionUser } from "@/types";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const authUnavailable = searchParams.get("authError") === "unavailable";

  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/login", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("Session check failed");
        return r.json();
      })
      .then((json: { data?: { user?: SessionUser | null } }) => {
        setCurrentUser(json.data?.user ?? null);
      })
      .catch(() => {
        setError("Tidak dapat memeriksa sesi. Pastikan server autentikasi aktif.");
      })
      .finally(() => setChecking(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { user: SessionUser };
      };
      if (!res.ok || !json.success || !json.data?.user) {
        setError(json.error || "Email atau kata sandi tidak sesuai.");
      } else {
        setCurrentUser(json.data.user);
        router.replace("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Tidak dapat menghubungi server autentikasi GEOCHAIN.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    setCurrentUser(null);
    router.refresh();
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
      {/* Left: Clean institutional identity */}
      <div className="max-w-md text-white">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-200">
          Portal Akses Terbatas
        </p>
        <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          Ruang Operasional GEOCHAIN
        </h1>
        <p className="mt-3 text-sm leading-6 text-blue-100">
          Akses khusus petugas lapangan dan verifikator Pusdalops untuk pemetaan bahaya geologi
          serta rute evakuasi.
        </p>
      </div>

      {/* Right: Single clean focused login card */}
      <div className="w-full rounded-2xl bg-white p-7 text-[#101D35] shadow-[0_24px_60px_rgba(6,14,32,0.35)] sm:p-9">
        {checking ? (
          <div role="status" aria-label="Memeriksa sesi autentikasi" aria-busy="true">
            <span className="sr-only">Memeriksa sesi autentikasi</span>
            <FormSkeleton fields={2} />
          </div>
        ) : currentUser ? (
          <div className="space-y-5">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                Sesi Aktif
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#101D35]">{currentUser.name}</h2>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#F5F8FD] px-4 text-xs">
              <div className="flex justify-between gap-3 py-3">
                <span className="text-slate-500">Email</span>
                <strong className="font-semibold text-[#101D35]">{currentUser.email}</strong>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <span className="text-slate-500">Instansi</span>
                <strong className="font-semibold text-[#101D35]">{currentUser.agency}</strong>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <span className="text-slate-500">Peran</span>
                <strong className="font-mono uppercase text-[#173B75]">{currentUser.role}</strong>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                Buka Dashboard Operasional
              </Link>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href={currentUser.role === "verifier" ? "/verification" : "/geotrust/report"}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-[#101D35] transition hover:bg-slate-50"
                >
                  {currentUser.role === "verifier" ? "Panel Verifikasi" : "Lapor Jalan"}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Keluar Sesi
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#101D35]">
              Masuk Akun Petugas
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Gunakan email instansi dan kata sandi yang terdaftar.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Instansi
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="petugas@geochain.local"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-[#F8FAFD] px-3.5 text-sm text-[#101D35] placeholder:text-slate-400 transition focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[11px] font-medium text-[#2563EB] hover:underline"
                  >
                    {showPassword ? "Sembunyikan" : "Tampilkan"}
                  </button>
                </div>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-[#F8FAFD] px-3.5 text-sm text-[#101D35] placeholder:text-slate-400 transition focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              {(error || authUnavailable) && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  {error ?? "Server autentikasi sedang tidak tersedia. Coba beberapa saat lagi."}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {loading ? "Memverifikasi..." : "Masuk"}
              </button>
            </form>

            <p className="mt-6 border-t border-slate-200 pt-4 text-[11px] leading-5 text-slate-500">
              Sesi diamankan di server menggunakan HTTP-only signed cookie.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#0B1528] via-[#101D35] to-[#173B75] text-white">
      {/* Subtle topographic contour lines */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.08]"
        preserveAspectRatio="none"
      >
        <path
          d="M-80 720 C260 610, 540 700, 860 540 S1220 460, 1520 340"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <path
          d="M-80 780 C280 670, 560 760, 880 600 S1240 520, 1520 400"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <path
          d="M-80 840 C300 730, 580 820, 900 660 S1260 580, 1520 460"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
      </svg>

      <header className="relative z-10">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="GEOCHAIN, beranda">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="6" fill="#2563EB" />
              <path
                d="M6 16C8.6 12.6 10.8 11 13.8 11C15.4 11 16.5 11.7 17.8 12.6"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="15.8" cy="7.5" r="1.8" fill="#BFDBFE" />
            </svg>
            <span className="text-sm font-bold tracking-[0.08em] text-white">GEOCHAIN</span>
          </Link>

          <Link
            href="/"
            className="text-xs font-medium text-blue-200 transition hover:text-white"
          >
            Kembali ke beranda
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center px-4 py-10 sm:px-6 lg:px-8">
        <Suspense fallback={<LoginSkeleton />}>
          <LoginContent />
        </Suspense>
      </main>

      <footer className="relative z-10 px-4 py-5 text-center text-[11px] text-blue-200/70">
        GEOCHAIN · Sumber data kebencanaan: MAGMA Indonesia, PVMBG.
      </footer>
    </div>
  );
}
