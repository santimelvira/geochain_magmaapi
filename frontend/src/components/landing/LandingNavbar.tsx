"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "#ringkasan", label: "Ringkasan" },
  { href: "#bahaya", label: "Cakupan Bahaya" },
  { href: "#modul", label: "Modul" },
  { href: "#tata-kelola", label: "Tata Kelola" },
  { href: "#instansi", label: "Instansi" },
] as const;

export function LandingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("ringkasan");

  useEffect(() => {
    const sections = LINKS.map(({ href }) =>
      document.getElementById(href.slice(1))
    ).filter((section): section is HTMLElement => section !== null);
    if (!sections.length) return;

    let frame = 0;
    const updateActiveSection = () => {
      const marker = window.innerHeight * 0.35;
      const atPageEnd =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (atPageEnd) {
        setActiveSection(sections[sections.length - 1].id);
        return;
      }

      const closest = sections.reduce<{ id: string; distance: number }>(
        (current, section) => {
          const bounds = section.getBoundingClientRect();
          const distance =
            marker < bounds.top
              ? bounds.top - marker
              : marker > bounds.bottom
                ? marker - bounds.bottom
                : 0;
          return distance < current.distance
            ? { id: section.id, distance }
            : current;
        },
        { id: sections[0].id, distance: Number.POSITIVE_INFINITY }
      );
      setActiveSection(closest.id);
    };

    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateActiveSection);
    };

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    updateActiveSection();
    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="bg-[#0B1528] text-blue-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px] sm:px-6 lg:px-8">
          <span>
            Sistem Pendukung Keputusan Kebencanaan Geologi ·{" "}
            <strong className="font-semibold text-white">MAGMA Indonesia (PVMBG)</strong>
          </span>
          <a
            href="https://magma.esdm.go.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-blue-200 hover:text-white hover:underline"
          >
            magma.esdm.go.id ↗
          </a>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="#ringkasan"
          aria-label="GEOCHAIN, beranda"
          onClick={() => setMenuOpen(false)}
          className="flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <rect width="24" height="24" rx="6" fill="#101D35" />
            <path
              d="M6 16C8.6 12.6 10.8 11 13.8 11C15.4 11 16.5 11.7 17.8 12.6"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="15.8" cy="7.5" r="1.8" fill="#60A5FA" />
          </svg>
          <span className="text-[15px] font-bold tracking-[0.08em] text-[#101D35]">
            GEOCHAIN
          </span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-6 md:flex"
        >
          {LINKS.map(({ href, label }) => {
            const active = activeSection === href.slice(1);
            return (
              <a
                key={href}
                href={href}
                aria-current={active ? "location" : undefined}
                className={`text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] ${
                  active
                    ? "font-semibold text-[#2563EB]"
                    : "font-medium text-slate-700 hover:text-[#101D35]"
                }`}
              >
                {label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#2563EB] px-4 text-[13px] font-semibold text-white transition hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            Masuk Petugas
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-navigation"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-[#101D35] hover:bg-slate-50 md:hidden"
          >
            {menuOpen ? "Tutup" : "Menu"}
          </button>
        </div>
      </div>

      <nav
        id="landing-mobile-navigation"
        aria-label="Navigasi seluler"
        className={`${menuOpen ? "block" : "hidden"} border-t border-slate-200 bg-white px-4 py-3 md:hidden`}
      >
        <ul className="space-y-1">
          {LINKS.map(({ href, label }) => (
            <li key={href}>
              <a
                href={href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-[#EEF4FC] hover:text-[#101D35]"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
