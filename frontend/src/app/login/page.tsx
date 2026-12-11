"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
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
        setError("Tidak dapat memeriksa sesi. Pastikan server autentikasi GEOCHAIN tersedia.");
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
        setError(json.error || "Autentikasi gagal. Periksa kembali email dan kata sandi.");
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
    <div className="mx-auto max-w-4xl py-4">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Info Peran Stakeholder */}
        <div className="space-y-4 rounded-2xl border border-blue-900 bg-gradient-to-br from-[#101D35] via-[#172B4D] to-[#1D4F91] p-6 text-white shadow-xl shadow-blue-900/10 lg:col-span-2">
          <div className="inline-flex items-center gap-2 rounded-lg bg-blue-400/15 px-2.5 py-1 text-xs font-semibold text-blue-200">
            <Lock className="h-3.5 w-3.5" />
            Akses Terautentikasi RBAC
          </div>
          <h1 className="text-xl font-bold leading-snug">
            Portal Petugas Lapangan &amp; Verifikator Pusdalops
          </h1>
          <p className="text-xs leading-relaxed text-slate-300">
            Masuk untuk mengakses dashboard operasional dan informasi geografis GEOCHAIN. Sesi
            petugas diverifikasi oleh backend dan disimpan sebagai cookie HTTP-only.
          </p>

          <div className="space-y-3 pt-2 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5">
              <div className="flex items-center gap-2 font-bold text-blue-300">
                <ShieldAlert className="h-4 w-4" />
                Peran 1: Petugas Lapangan
              </div>
              <p className="mt-1 text-[11px] leading-5 text-slate-300">
                Mencatat hambatan akses jalan, jembatan rusak, longsoran, atau timbunan abu beserta
                radius terdampak (status awal: <em>Pending</em>).
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5">
              <div className="flex items-center gap-2 font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Peran 2: Verifikator Pusdalops
              </div>
              <p className="mt-1 text-[11px] leading-5 text-slate-300">
                Meninjau laporan masuk dan menetapkan status <em>Verified</em> agar sistem GeoRoute
                mengalihkan armada dari jalan rusak.
              </p>
            </div>
          </div>
        </div>

        {/* Kartu Form Login */}
        <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-lg shadow-blue-900/5 sm:p-8 lg:col-span-3">
          {checking ? (
            <div role="status" aria-label="Memeriksa sesi autentikasi" aria-busy="true">
              <span className="sr-only">Memeriksa sesi autentikasi</span>
              <FormSkeleton fields={2} />
            </div>
          ) : currentUser ? (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Sesi Aktif
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Anda masuk sebagai {currentUser.name}
              </h2>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
                <div>
                  <span className="text-slate-500">Email:</span>{" "}
                  <strong className="text-slate-900">{currentUser.email}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Instansi:</span>{" "}
                  <strong className="text-slate-900">{currentUser.agency}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Hak Akses:</span>{" "}
                  <strong className="uppercase text-slate-900">{currentUser.role}</strong>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link
                  href="/geotrust/report"
                  className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Buka Lapor Akses Jalan
                </Link>
                {currentUser.role === "verifier" && (
                  <Link
                    href="/verification"
                    className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-600"
                  >
                    Buka Panel Verifikasi
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar Sesi
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="text-lg font-bold text-slate-900">Masuk ke Akun Petugas</h2>
              <p className="mt-1 text-xs text-slate-500">
                Gunakan kredensial petugas atau verifikator yang dikonfigurasi pada server backend.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Email Instansi
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="petugas@geochain.local"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Kata Sandi</label>
                  <div className="relative mt-1.5">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi petugas"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-700"
                      aria-label="Tampilkan kata sandi"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {(error || authUnavailable) && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                    {error ??
                      "Server autentikasi sedang tidak tersedia. Coba lagi setelah layanan pulih."}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  {loading ? "Memverifikasi Kredensial..." : "Masuk ke GEOCHAIN"}
                </button>
              </form>

              <div className="mt-5 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                Sesi disimpan menggunakan <code>HTTP-only signed cookie</code> tanpa mengekspos
                token ke penyimpanan peramban.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EAF3FF] via-[#F5F8FC] to-white text-slate-900">
      <header className="border-b border-blue-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3" aria-label="GEOCHAIN, beranda">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101D35] text-white">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-extrabold tracking-[0.12em] text-[#101D35]">
                GEOCHAIN
              </span>
              <span className="block text-[10px] font-medium text-slate-500">
                EMERGENCY ACCESS INTELLIGENCE
              </span>
            </span>
          </Link>
          <Link href="/" className="text-sm font-semibold text-slate-600 hover:text-blue-700">
            Kembali ke beranda
          </Link>
        </div>
      </header>
      <main className="mx-auto min-h-[calc(100vh-9rem)] max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Suspense
          fallback={<LoginSkeleton />}
        >
          <LoginContent />
        </Suspense>
      </main>
      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">
        GEOCHAIN · Sistem pendukung keputusan, bukan pengganti arahan resmi petugas.
      </footer>
    </div>
  );
}
