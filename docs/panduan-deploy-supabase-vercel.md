# Panduan Deploy GEOCHAIN ke Supabase (PostgreSQL) & Vercel

Dokumen ini menjelaskan langkah-langkah menyambungkan database **Supabase PostgreSQL** dan melakukan deployment **GEOCHAIN** (monorepo `backend/` + `frontend/`) ke **Vercel** secara aman dan patuh terhadap ketentuan teknis **MAGMA API Hackathon 2026**.

---

## 1. Arsitektur Produksi (Supabase + 2 Project Vercel)

```
Browser (User / Petugas / Verifikator)
   │
   ▼ HTTPS
Vercel Project #1: frontend/ (Next.js 16)
   │  next.config.ts rewrite: /api/* ──► BACKEND_INTERNAL_URL/api/*
   ▼ HTTPS (server-side proxy, cookie tetap same-origin)
Vercel Project #2: backend/ (Express 5 Serverless Function via api/index.ts)
   ├──► Supabase PostgreSQL (via `pg` + DATABASE_URL)
   │       • public.geochain_kv_cache     (Bearer token MAGMA + cache API)
   │       • public.geochain_road_reports (Laporan GeoTrust + audit trail)
   └──► Upstream API (MAGMA Open API v2, Overpass OSM, OpenRouteService)
```

**Kenapa arsitektur ini penting untuk MAGMA API Hackathon 2026?**
1. **Melindungi batas login MAGMA (maks. 1 login sukses/jam):** Pada Vercel Serverless, filesystem bersifat *ephemeral* (hilang saat cold start). Dengan menyimpan `magma_bearer_token` dan snapshot feed di tabel `public.geochain_kv_cache` (PostgreSQL), semua instance serverless berbagi token yang sama tanpa pernah memicu login berulang.
2. **Kepatuhan Open-Source (Bagian 10 Peraturan):** Backend menggunakan driver standar **`pg` (lisensi MIT)** dan SQL PostgreSQL standar (`backend/supabase/schema.sql`), sehingga jika nantinya diadopsi oleh PVMBG/BPBD, database dapat dipindahkan ke server PostgreSQL internal instansi tanpa *vendor lock-in*.
3. **Keamanan Kredensial & Cookie:** `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, dan `DATABASE_URL` hanya berada di **Vercel Project Backend**. Frontend Next.js meneruskan `/api/*` melalui `rewrites` sehingga cookie sesi `HttpOnly` tetap berstatus *same-origin*.

---

## 2. Langkah 1 — Setup Database di Supabase

1. Masuk ke [https://supabase.com/dashboard](https://supabase.com/dashboard) dan buat project baru (disarankan region **Southeast Asia (Singapore)** agar latensi dari Indonesia rendah).
2. Buka menu **SQL Editor** → **New query**.
3. Salin seluruh isi file `backend/supabase/schema.sql` lalu jalankan (**Run**).
   - Ini akan membuat dua tabel:
     - `public.geochain_kv_cache` (cache token MAGMA & feed API)
     - `public.geochain_road_reports` (laporan hambatan jalan GeoTrust & audit trail)
   - Kedua tabel sudah mengaktifkan **Row Level Security (RLS)** tanpa policy anonim, sehingga hanya koneksi backend PostgreSQL (`DATABASE_URL`) yang dapat mengaksesnya.
4. Buka menu **Connect** (atau **Project Settings → Database → Connection string**), pilih tab **Connection Pooler** (**Transaction Pooler** port `6543` atau **Session Pooler**), lalu salin URI:
   ```text
   postgresql://postgres.<project-ref>:<PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
   ```
   > **Tips:** Jika password mengandung karakter khusus (`@`, `#`, `/`, `?`), encode dengan URL-encoding.

*(Opsional untuk uji lokal)*: Tempel `DATABASE_URL=...` ke `backend/.env` lokal lalu jalankan `npm run dev`. Jika `DATABASE_URL` dikosongkan di lokal, backend otomatis memakai fallback file `.cache/` seperti biasa.

---

## 3. Langkah 2 — Deploy Backend ke Vercel

1. Masuk ke [https://vercel.com/new](https://vercel.com/new) dan impor repository GitHub `geochain_magmaapi`.
2. Pada pengaturan project:
   - **Project Name:** misalnya `geochain-backend`
   - **Root Directory:** pilih **`backend`**
   - **Framework Preset:** Other (otomatis mendeteksi `backend/api/index.ts` dan `backend/vercel.json`)
3. Tambahkan **Environment Variables** berikut di Vercel (untuk Production & Preview):

| Variabel | Wajib | Contoh / Keterangan |
|---|---|---|
| `DATABASE_URL` | **Ya** | Connection string Pooler Supabase dari Langkah 1 |
| `MAGMA_APP_ID` | **Ya** | App ID resmi MAGMA API Hackathon 2026 |
| `MAGMA_SECRET_KEY` | **Ya** | Secret Key resmi MAGMA API Hackathon 2026 |
| `AUTH_SESSION_SECRET` | **Ya** | String acak **minimal 32 karakter** (wajib di `NODE_ENV=production`) |
| `TRUST_PROXY` | **Ya** | `true` (agar rate-limiter membaca IP klien asli di balik proxy Vercel) |
| `FRONTEND_ORIGIN` | **Ya** | Sementara isi `http://localhost:3000`, nanti perbarui ke URL Vercel frontend |
| `MAGMA_CACHE_TTL_SECONDS` | Opsional | `120` (minimal `30`, patuh larangan polling < 3 detik) |
| `OFFICER_DEMO_EMAIL` | **Ya** | `petugas@geochain.local` |
| `OFFICER_DEMO_PASSWORD` | **Ya** | Kata sandi akun Petugas Lapangan |
| `VERIFIER_DEMO_EMAIL` | **Ya** | `verifikator@geochain.local` |
| `VERIFIER_DEMO_PASSWORD` | **Ya** | Kata sandi akun Verifikator Pusdalops |
| `ORS_API_KEY` | Opsional | API Key OpenRouteService (jika ada, untuk GeoRoute live + `avoid_polygons`) |

4. Klik **Deploy** dan catat domain produksinya, misalnya:
   `https://geochain-backend.vercel.app`
5. Verifikasi endpoint health di browser:
   `https://geochain-backend.vercel.app/api/health`
   Pastikan respons JSON menampilkan `"status": "ok"` dan `"storage": "postgresql"`.

---

## 4. Langkah 3 — Deploy Frontend ke Vercel

1. Buka [https://vercel.com/new](https://vercel.com/new) lagi dan impor repository yang sama (`geochain_magmaapi`).
2. Pada pengaturan project:
   - **Project Name:** misalnya `geochain-web`
   - **Root Directory:** pilih **`frontend`**
   - **Framework Preset:** Next.js (terdeteksi otomatis)
3. Tambahkan **Environment Variable**:

| Variabel | Wajib | Nilai |
|---|---|---|
| `BACKEND_INTERNAL_URL` | **Ya** | `https://geochain-backend.vercel.app` (URL backend dari Langkah 2, tanpa `/` di akhir) |

4. Klik **Deploy** dan catat URL frontend, misalnya:
   `https://geochain-web.vercel.app`
5. **Kembali ke Vercel Project Backend** → Settings → Environment Variables:
   - Ubah `FRONTEND_ORIGIN` menjadi `https://geochain-web.vercel.app`
   - Lakukan **Redeploy** pada backend agar konfigurasi CORS aktif untuk domain frontend.

---

## 5. Checklist Verifikasi Pasca-Deploy

- [ ] `GET https://<frontend>/api/health` → `200 OK`, `"storage": "postgresql"`.
- [ ] `GET https://<frontend>/api/magma` → data 4 bencana muncul; cek di Supabase Table Editor bahwa `geochain_kv_cache` berisi `magma_bearer_token` dan `magma_hazard_feed_v3`.
- [ ] Login sebagai `petugas@geochain.local` di `/login`, buat 1 laporan di `/geotrust/report` → cek di Supabase Table Editor bahwa baris baru masuk ke `geochain_road_reports`.
- [ ] Login sebagai `verifikator@geochain.local`, verifikasi laporan di `/verification` → status berubah menjadi `Verified` dan muncul di `/georoute` sebagai zona penghindaran (*avoid polygon*).
- [ ] Pastikan tidak ada kredensial (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, `DATABASE_URL`) di tab DevTools Network/Sources browser.
