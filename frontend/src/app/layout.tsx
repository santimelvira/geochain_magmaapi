import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "GEOCHAIN — Geological Hazard & Community Infrastructure Impact Intelligence",
  description:
    "Platform GIS pendukung keputusan tanggap darurat berbasis MAGMA Indonesia (PVMBG) dan OpenStreetMap untuk evakuasi warga serta distribusi bantuan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
