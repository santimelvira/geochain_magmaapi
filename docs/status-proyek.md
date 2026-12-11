# Status Proyek GEOCHAIN

## Status Saat Ini

### Sudah Diimplementasikan & Diverifikasi
- **Pemisahan 2 folder utama bebas konflik:**
  - `backend/` — Server Express 5 + TypeScript + Turf.js + Zod (`0` kerentanan `npm audit`, lulus `tsc --noEmit` & `npm run build`).
  - `frontend/` — Aplikasi Next.js 16 + React 19 + TypeScript + Tailwind CSS + Leaflet (`0` kerentanan `npm audit`, rewrite `/api/*` ke backend).
- **Keamanan Kredensial & Git:**
  - `.gitignore` mengisolasi `backend/.env`, `frontend/.env.local`, seluruh `node_modules/`, `.next/`, `dist/`, dan `.cache/`.
  - `backend/.env.example` dan `frontend/.env.example` tersedia tanpa nilai rahasia.
- **Kontrak Bersama (`types/` & `validation/schemas.ts`):**
  - Kontrak TypeScript terpadu untuk MAGMA API v2, fasilitas OSM, GeoTrust, Verifikasi, dan GeoRoute.
- **Layanan Backend & Proxy MAGMA:**
  - `magmaService.ts` dengan *persistent bearer token cache* (menjaga batas ≤ 1 login/jam) dan *response cache* (TTL default 120 detik) + *stale-cache fallback*.
  - Proxy server-side untuk `/api/magma`, `/api/magma/location` (KRB resmi PVMBG), `/api/osm`, `/api/routing` (ORS/OSRM), `/api/reports` (wajib login petugas), `/api/verification` (wajib login verifikator), dan `/api/auth/login` (HTTP-only signed session cookie).
- **Antarmuka Dasar Web (`frontend/`):**
  - Landing page beranda (`/`), halaman login khusus petugas & verifikator (`/login`), navigasi terpadu, `<AttributionBanner />` (`"MAGMA Indonesia, PVMBG"`, timestamp, disclaimer), komponen peta Leaflet `GeoChainMap` dengan legenda dan pembeda visual rute (`recommended_fastest` hijau solid, `alternative_clear` biru garis, `affected_damaged` merah titik + simbol `✕`), serta halaman `/dashboard`, `/map`, `/hazards`, `/georoute`, `/geotrust/report`, `/verification`, dan `/settings`.
  - Halaman operasional memakai shared horizontal top navbar dengan status rute aktif, menu responsif, akses Settings dan GeoTrust, profil sesi, serta logout; konten utama menggunakan lebar viewport yang tersedia.

### Pintu Masuk Publik & Proteksi Halaman
- Landing `/` memakai navbar publik responsif, hero peta konseptual, kartu empat kapabilitas, alur kerja visual, pengguna sasaran, dampak, CTA, sumber data, tim, dan disclaimer. Ilustrasi peta publik bukan data operasional; tidak ditampilkan statistik atau kejadian langsung rekaan.
- Bagian fitur landing menampilkan empat kapabilitas dalam panel responsif.
- Landing page memiliki indikator section vertikal tetap di sisi kanan; status aktif diobservasi dengan `IntersectionObserver`, tiap titik menavigasi ke section ber-ID stabil, dan indikator disembunyikan pada viewport sangat sempit.
- Login `/login` menggunakan endpoint backend yang sudah ada dan HTTP-only signed session cookie; tidak ada kredensial frontend.
- `src/proxy.ts` memvalidasi sesi melalui `GET /api/auth/login`, membatasi halaman selain `/` dan `/login`, dan mengarahkan pengguna yang belum masuk ke `/login`. Login berhasil mengarahkan ke `/dashboard`.
- Kontrak autentikasi backend tidak diubah. Endpoint API tetap wajib menegakkan autentikasi/perannya sendiri.

### Pengembangan Lanjutan Tim (Hari 2–3)
- **MELPI (`frontend/`):** Penyempurnaan UX halaman, filter/detail interaktif, indikator visual peta, dan responsivitas mobile.
- **ADNAN (`backend/`):** Integrasi database persisten (Supabase PostgreSQL bila dipilih), penguatan logging/error handling, dan konfigurasi `ORS_API_KEY` produksi.
- **YULI (`backend/src/lib/geo/spatial.ts`):** Kalibrasi parameter radius/koridor paparan spasial, uji skenario rute terblokir, dan validasi area studi.

### Catatan Penyelarasan Kontrak yang Ditunda
- **Status laporan GeoTrust (`VerificationStatus`):** Implementasi kontrak saat ini memakai `Pending`, `Needs Confirmation`, `Verified`, `Rejected`, `Expired`, sedangkan [PAGE_SPECIFICATION.md](PAGE_SPECIFICATION.md) menetapkan `New`, `Reviewed`, `Verified`, `Rejected`, `Expired`. Perubahan enum ini sengaja **ditunda** hingga disepakati bersama tim (Frontend, Backend, GIS) karena akan berdampak langsung pada 4 file frontend berikut:
  - `frontend/src/app/dashboard/page.tsx`
  - `frontend/src/app/verification/page.tsx`
  - `frontend/src/app/map/page.tsx`
  - `frontend/src/app/geotrust/report/page.tsx`
- **Batasan detour fallback OSRM (`routingService.ts`):** Saat menggunakan fallback OSRM, titik putar (*detour waypoint*) hanya dihitung berdasarkan penutupan `Verified` pertama (`hitClosures[0]`). Apabila terdapat dua atau lebih penutupan berdekatan pada koridor yang sama, fallback OSRM dapat gagal menemukan rute bebas hambatan meskipun kandidat detour tetap dicek ulang terhadap seluruh penutupan aktif.

Lihat detail kontrak dan cara menjalankan di [kontrak-api-dan-domain.md](kontrak-api-dan-domain.md).
