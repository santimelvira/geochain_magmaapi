# Kontrak Domain, API Internal & Pembagian Folder Tim GEOCHAIN

Repository dipisahkan menjadi **2 folder utama** (`frontend/` dan `backend/`) agar ketiga anggota tim dapat bekerja paralel tanpa konflik `package.json` maupun folder halaman/API.

---

## 1. Pembagian Wilayah Kerja Tim (Bebas Bentrok)

| Anggota | Branch | Folder Kerja Utama | Ruang Lingkup |
| :--- | :--- | :--- | :--- |
| **MELPI** (Frontend & UI/UX) | `frontend/melpi` | `frontend/src/app/` & `frontend/src/components/` | Halaman UI, tata letak, peta Leaflet, komponen Dashboard/GeoRoute/GeoTrust/Verifikasi. |
| **ADNAN** (Backend & API) | `backend/adnan` | `backend/src/routes/`, `backend/src/services/`, `backend/src/lib/` | Server Express, proxy & token cache API MAGMA, Overpass, ORS/OSRM, sesi autentikasi, validasi Zod. |
| **YULI** (GIS & Logika Spasial) | `gis/yuli` | `backend/src/lib/geo/spatial.ts` & `constants/attribution.ts` | Rumus spasial Turf.js (Haversine, evaluasi proksimitas fasilitas, poligon penghindaran `Verified`, peringatan rute, preset area studi). |

---

## 2. Cara Menjalankan & Skrip Otomatisasi Root (`scripts/`)

Dari root repository (`geochain_magmaapi/`), tersedia skrip otomatisasi terpusat tanpa dependensi tambahan:

```bash
# Pasang seluruh dependency backend & frontend sekaligus
npm run install:all

# Jalankan backend (:4000) & frontend (:3000) bersamaan dalam 1 terminal
npm run dev

# Sinkronkan kontrak TypeScript & konstanta dari backend/src ke frontend/src
npm run sync:contracts

# Pindai kebocoran secret + jalankan npm audit + buat docs/laporan-keamanan-dan-lisensi.md
npm run audit:compliance

# Jalankan seluruh pemeriksaan (sync check, secret & audit check, typecheck, build) sebelum PR
npm run verify
```

Atau jalankan terpisah di 2 terminal (`cd backend && npm run dev` serta `cd frontend && npm run dev`). `frontend/next.config.ts` meneruskan `/api/*` ke `http://localhost:4000/api/*` secara otomatis sehingga pemanggilan `fetch("/api/...")` dan HTTP-only session cookie bekerja tanpa masalah CORS.

---

## 3. Sumber Kontrak TypeScript Bersama

Kontrak domain identik berada di `backend/src/types/` (kanonik) dan `frontend/src/types/`:
- `common.ts`: `Coordinate`, `BoundingBox`, `DataAttribution`, `ApiEnvelope<T>`, `SessionUser`, `UserRole`.
- `magma.ts`: tipe mentah MAGMA API v2 + `NormalizedHazardEvent`, `HazardFeedPayload`, `MagmaLocationAwareness`.
- `infrastructure.ts`: `PublicFacility`, `StudyAreaPreset`, `OsmFacilitiesPayload`.
- `geotrust.ts`: `RoadConditionReport`, `VerificationStatus`, `VerificationAuditEntry`.
- `georoute.ts`: `RouteRequestInput`, `RouteCandidate`, `RouteHazardWarning`, `RoutePlanResponse`.

> Bila mengubah kontrak di `backend/src/types/`, salin pembaruannya ke `frontend/src/types/` dan sesuaikan skema Zod di `backend/src/lib/validation/schemas.ts`.

---

## 4. Kontrak Endpoint Backend (`http://localhost:4000/api`)

| Method & Path | Autentikasi | Fungsi |
| :--- | :--- | :--- |
| `GET /api/health` | Publik | Pemeriksaan status server backend. |
| `GET /api/magma` | Publik (Proxy Server) | Feed terpadu Gunung Api, Letusan (VEN), Gempa Bumi, Gerakan Tanah, & Ringkasan Status + `attribution` wajib. |
| `GET /api/magma/location?lat=&lng=` | Publik (Proxy Server) | Lookup resmi *point-in-polygon* KRB PVMBG (`/api/public/geohazard/my-location`) dengan cache 30 menit. |
| `GET /api/osm?studyAreaId=` | Publik (Proxy Server) | Fasilitas vital OpenStreetMap (Overpass + fallback lokal) diperkaya proksimitas bahaya MAGMA. |
| `POST /api/routing` | Publik (Proxy Server) | Perencanaan rute evakuasi/logistik (`OpenRouteService` `avoid_polygons` → fallback `OSRM` → fallback garis lurus). |
| `GET /api/reports` | Publik | Daftar laporan kondisi akses jalan beserta konteks spasial MAGMA & *audit trail*. |
| `POST /api/reports` | **Wajib Login (`officer` / `verifier`)** | Mencatat laporan hambatan jalan baru (status awal selalu `Pending`). |
| `POST /api/verification` | **Wajib Login (`verifier`)** | Mengubah status verifikasi laporan (`Verified` / `Needs Confirmation` / `Rejected` / `Expired`). |
| `GET / POST / DELETE /api/auth/login` | — | Cek sesi, login petugas/verifikator (HTTP-only signed cookie), dan logout. |
