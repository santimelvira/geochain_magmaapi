# Laporan Pemindaian Keamanan Dependensi & Inventaris Lisensi Open-Source

> Dihasilkan otomatis oleh `scripts/audit-and-compliance.mjs` pada `2026-12-12T15:43:19.219Z` untuk memenuhi **Bagian 6.5**, **Bagian 7.2**, dan **Bagian 10.7** *Peraturan & Ketentuan Teknis MAGMA API Hackathon 2026*.

## 1. Hasil Pemindaian Kebocoran Kredensial (Secret Scan)

- **Berkas Repository Dipindai:** 106 berkas (mengecualikan `.env` lokal yang di-ignore Git)
- **Temuan Kredensial / Token Bocor:** **0 temuan**
- **Perlindungan `.gitignore`:** `backend/.env`, `frontend/.env.local`, dan `**/.cache/` terisolasi dari Git.

## 2. Hasil Pemindaian Kerentanan Dependensi (`npm audit`)

| Modul | Critical | High | Moderate | Low | Total Kerentanan |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `backend/` | 0 | 0 | 0 | 0 | **0** |
| `frontend/` | 0 | 0 | 0 | 0 | **0** |

## 3. Daftar Komponen Perangkat Lunak & Lisensi Open-Source

| Workspace | Nama Paket | Versi Terpasang | Kategori | Lisensi | Sumber |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `backend` | `@turf/turf` | `7.5.1` | runtime | `MIT` | git://github.com/Turfjs/turf |
| `backend` | `dotenv` | `16.6.1` | runtime | `BSD-2-Clause` | git://github.com/motdotla/dotenv |
| `backend` | `express` | `5.3.0` | runtime | `MIT` | expressjs/express |
| `backend` | `pg` | `8.23.1` | runtime | `MIT` | git://github.com/brianc/node-postgres |
| `backend` | `zod` | `4.6.7` | runtime | `MIT` | https://github.com/colinhacks/zod |
| `backend` | `@types/express` | `5.0.6` | dev | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `backend` | `@types/node` | `22.20.8` | dev | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `backend` | `@types/pg` | `8.23.1` | dev | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `backend` | `tsx` | `4.23.15` | dev | `MIT` | privatenumber/tsx |
| `backend` | `typescript` | `5.9.3` | dev | `Apache-2.0` | https://github.com/microsoft/TypeScript |
| `frontend` | `leaflet` | `1.9.4` | runtime | `BSD-2-Clause` | git://github.com/Leaflet/Leaflet |
| `frontend` | `lucide-react` | `0.511.0` | runtime | `ISC` | https://github.com/lucide-icons/lucide |
| `frontend` | `next` | `16.5.1` | runtime | `MIT` | vercel/next.js |
| `frontend` | `react` | `19.3.1` | runtime | `MIT` | https://github.com/react/react |
| `frontend` | `react-dom` | `19.3.1` | runtime | `MIT` | https://github.com/react/react |
| `frontend` | `@tailwindcss/postcss` | `4.3.5` | dev | `MIT` | https://github.com/tailwindlabs/tailwindcss |
| `frontend` | `@types/leaflet` | `1.9.23` | dev | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `frontend` | `@types/node` | `22.20.8` | dev | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `frontend` | `@types/react` | `19.3.3` | dev | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `frontend` | `@types/react-dom` | `19.3.0` | dev | `MIT` | https://github.com/DefinitelyTyped/DefinitelyTyped |
| `frontend` | `tailwindcss` | `4.3.5` | dev | `MIT` | https://github.com/tailwindlabs/tailwindcss |
| `frontend` | `typescript` | `5.9.3` | dev | `Apache-2.0` | https://github.com/microsoft/TypeScript |

## 4. Layanan Data & Geospasial Eksternal Terbuka

| Layanan | Peran pada GEOCHAIN | Lisensi / Ketentuan |
| :--- | :--- | :--- |
| **MAGMA Indonesia Open API v2 (PVMBG)** | Sumber resmi data gunung api, letusan, gempa bumi, gerakan tanah, & lookup KRB | Resmi PVMBG – Badan Geologi – Kementerian ESDM |
| **OpenStreetMap & Overpass API** | Peta dasar (base tiles) & data fasilitas publik (RS, puskesmas, posko) | ODbL 1.0 (Open Data Commons Open Database License) |
| **OpenRouteService / OSRM** | Mesin perutean jalan & penghindaran area penutupan terverifikasi | Apache-2.0 / BSD-2-Clause |
