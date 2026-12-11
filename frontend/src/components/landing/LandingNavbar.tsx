"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Compass, Menu, X } from "lucide-react";

const LINKS = [
  { href: "#hero", label: "Home" },
  { href: "#tentang", label: "About" },
  { href: "#fitur", label: "Features" },
  { href: "#alur-kerja", label: "How It Works" },
  { href: "#sumber-data", label: "Contact" },
] as const;

export function LandingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");

  useEffect(() => {
    const sections = LINKS.map(({ href }) =>
      document.getElementById(href.slice(1))
    ).filter((section): section is HTMLElement => section !== null);
    if (!sections.length) return;

    let frame = 0;
    const updateActiveSection = () => {
      const marker = window.innerHeight * 0.4;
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
    const observer = new IntersectionObserver(scheduleUpdate, {
      rootMargin: "-40% 0px -60% 0px",
      threshold: 0,
    });

    sections.forEach((section) => observer.observe(section));
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    updateActiveSection();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/90 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[72px] max-w-7xl items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <Link
          href="#hero"
          aria-label="GEOCHAIN, beranda"
          onClick={() => setMenuOpen(false)}
          className="flex min-w-0 shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101D35] text-white shadow-sm">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-sm font-extrabold tracking-[0.14em] text-[#101D35]">
              GEOCHAIN
            </span>
            <span className="hidden text-[9px] font-semibold tracking-[0.12em] text-slate-500 sm:block">
              EMERGENCY ACCESS INTELLIGENCE
            </span>
          </span>
        </Link>

        <nav
          aria-label="Navigasi landing page"
          className="hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex lg:gap-2"
        >
          {LINKS.map(({ href, label }) => {
            const active = activeSection === href.slice(1);
            return (
            <a
              key={href}
              href={href}
              aria-current={active ? "location" : undefined}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:px-3.5 ${
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-[#101D35]"
              }`}
            >
              {label}
            </a>
            );
          })}
        </nav>

        <Link
          href="/login"
          className="ml-auto inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#101D35] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:px-5"
        >
          <span className="hidden sm:inline">Login</span>
          <span className="sm:hidden">Sign in</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Tutup navigasi" : "Buka navigasi"}
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-navigation"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-[#101D35] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 md:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav
        id="landing-mobile-navigation"
        aria-label="Navigasi landing page"
        className={`${menuOpen ? "block" : "hidden"} border-t border-slate-200 bg-white px-4 py-3 shadow-lg md:hidden`}
      >
        <ul className="grid gap-1 sm:grid-cols-2">
          {LINKS.map(({ href, label }) => (
            <li key={href}>
              <a
                href={href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
