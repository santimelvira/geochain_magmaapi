"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "hero", label: "Beranda" },
  { id: "tentang", label: "Tentang GEOCHAIN" },
  { id: "fitur", label: "Fitur" },
  { id: "alur-kerja", label: "Alur kerja" },
  { id: "pengguna", label: "Pengguna" },
  { id: "dampak", label: "Dampak" },
  { id: "sumber-data", label: "Sumber data dan tim" },
] as const;

export function LandingSectionIndicator() {
  const [activeSection, setActiveSection] = useState<string>(SECTIONS[0].id);
  const isDarkSection = activeSection === "pengguna" || activeSection === "sumber-data";

  useEffect(() => {
    const sections = SECTIONS.map(({ id }) => document.getElementById(id)).filter(
      (section): section is HTMLElement => section !== null
    );
    if (!sections.length) return;

    let animationFrame = 0;
    const updateActiveSection = () => {
      const position = window.innerHeight * 0.45;
      const atPageEnd =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (atPageEnd) {
        setActiveSection(sections[sections.length - 1].id);
        return;
      }

      const activeSection = sections.reduce<{ id: string; distance: number }>(
        (closest, section) => {
          const bounds = section.getBoundingClientRect();
          const distance =
            position < bounds.top
              ? bounds.top - position
              : position > bounds.bottom
                ? position - bounds.bottom
                : 0;
          return distance < closest.distance
            ? { id: section.id, distance }
            : closest;
        },
        { id: SECTIONS[0].id, distance: Number.POSITIVE_INFINITY }
      );

      setActiveSection(activeSection.id);
    };
    const scheduleUpdate = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(updateActiveSection);
    };
    const observer = new IntersectionObserver(
      scheduleUpdate,
      {
        rootMargin: "-34% 0px -64% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    updateActiveSection();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      cancelAnimationFrame(animationFrame);
    };
  }, []);

  function navigateToSection(id: string) {
    const section = document.getElementById(id);
    if (!section) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "center",
    });
  }

  return (
    <nav
      aria-label="Navigasi section landing page"
      className={`landing-section-indicator${isDarkSection ? " landing-section-indicator--dark" : ""}`}
    >
      {SECTIONS.map(({ id, label }) => {
        const active = activeSection === id;
        return (
          <button
            key={id}
            type="button"
            aria-label={`Ke section: ${label}`}
            aria-current={active ? "location" : undefined}
            onClick={() => navigateToSection(id)}
            className={`landing-section-dot${active ? " landing-section-dot--active" : ""}`}
          >
            <span className="landing-section-dot__circle" aria-hidden="true" />
          </button>
        );
      })}
    </nav>
  );
}
