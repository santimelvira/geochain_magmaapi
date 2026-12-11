# Panduan Pengembangan

Dokumen ini merangkum struktur scaffold, alur kerja tim, panduan setup, dan ide pengembangan lanjutan GEOCHAIN. Repository saat ini belum memiliki aplikasi yang dapat dijalankan.

## Struktur Repository (2 Folder Utama: `frontend/` & `backend/`)

Repository dipisahkan menjadi dua folder utama agar pengembangan paralel oleh tim (Melpi, Adnan, Yuli) tidak saling bertabrakan:

```text
geochain_magmaapi/
├── README.md
├── .gitignore
├── docs/                           # Dokumentasi arsitektur, kontrak API, & linimasa
├── backend/                        # Server Backend API, Proxy MAGMA, & Mesin Spasial (Port 4000)
│   ├── .env.example                # Contoh konfigurasi backend (kredensial MAGMA hanya di backend/.env)
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                # Entry point Express API Server
│       ├── config/env.ts           # Validasi environment variabel server
│       ├── constants/              # Atribusi resmi MAGMA & preset area studi
│       ├── lib/
│       │   ├── auth/session.ts     # Sesi HTTP-only cookie & RBAC petugas/verifikator
│       │   ├── cache/fileCache.ts  # Persistent token & response cache
│       │   ├── geo/spatial.ts      # Modul GIS Turf.js (proksimitas, avoid_polygons, peringatan rute)
│       │   └── validation/         # Skema validasi runtime Zod
│       ├── routes/apiRouter.ts     # Endpoint /api/magma, /api/osm, /api/routing, /api/reports, /api/verification
│       ├── services/               # Integrasi MAGMA, Overpass OSM, OpenRouteService/OSRM, & penyimpanan laporan
│       └── types/                  # Kontrak TypeScript kanonik bersama
└── frontend/                       # Aplikasi Web UI Next.js + React + Leaflet (Port 3000)
    ├── .env.example                # Contoh konfigurasi frontend (BACKEND_INTERNAL_URL)
    ├── next.config.ts              # Rewrite proxy /api/* -> backend + security headers
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── app/                    # Landing publik (/), login (/login), dan halaman UI operasional
        ├── proxy.ts                # Validasi sesi backend dan redirect halaman operasional
        ├── components/             # Layout, AttributionBanner, & GeoChainMap (Leaflet)
        ├── constants/              # Konstanta tampilan & atribusi
        └── types/                  # Kontrak TypeScript antarmuka (sinkron dengan backend)
```

Lihat detail kontrak endpoint dan pembagian folder per anggota di [kontrak-api-dan-domain.md](kontrak-api-dan-domain.md).

## Alur Kerja Pengembangan

- Bekerja pada branch terpisah per anggota atau fitur untuk mengurangi konflik.
- Menyepakati kontrak TypeScript/domain dan API bersama sebelum implementasi paralel.
- Mengambil perubahan terbaru dari branch dasar sebelum mulai bekerja.
- Membuat commit kecil yang mudah ditinjau.
- Menggunakan pull request dan tinjauan rekan sebelum merge jika alur repository memungkinkan.
- Menguji alur yang terdampak sebelum menandai pekerjaan selesai.

Contoh branch:

- `frontend/melpi`
- `backend/adnan`
- `gis/yuli`

Contoh pesan commit:

- `feat: implement interactive map`
- `feat: integrate MAGMA API`
- `feat: implement alternative routing`
- `fix: improve road verification logic`
- `docs: update project README`

## Instalasi, Konfigurasi & Cara Menjalankan

1. **Clone repository:**
   ```bash
   git clone https://github.com/santimelvira/geochain_magmaapi.git
   cd geochain_magmaapi
   ```

2. **Pasang seluruh dependency (`backend/` dan `frontend/`):**
   ```bash
   npm run install:all
   ```

3. **Siapkan konfigurasi environment lokal (jangan pernah meng-commit `.env` / `.env.local`):**
   - Salin `backend/.env.example` menjadi `backend/.env`, lalu isi `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, `AUTH_SESSION_SECRET`, kredensial akun petugas/verifikator, serta opsional `ORS_API_KEY`.
   - Salin `frontend/.env.example` menjadi `frontend/.env.local` (default `BACKEND_INTERNAL_URL=http://localhost:4000`).

4. **Jalankan server pengembangan:**
   - **Cara 1 (1 Terminal dari root — direkomendasikan):**
     ```bash
     npm run dev
     ```
     Otomatis menyalakan `backend` di `http://localhost:4000` dan `frontend` di `http://localhost:3000`.
   - **Cara 2 (2 Terminal terpisah):**
     - Terminal 1: `cd backend && npm run dev`
     - Terminal 2: `cd frontend && npm run dev`

5. **Buka aplikasi:** akses `http://localhost:3000` di browser.

6. **Perintah kualitas & kepatuhan sebelum Pull Request (dari root):**
   - `npm run sync:contracts` — menyinkronkan kontrak `types/` & konstanta dari `backend` ke `frontend`.
   - `npm run audit:compliance` — memindai kebocoran secret, menjalankan `npm audit`, dan memperbarui `docs/laporan-keamanan-dan-lisensi.md`.
   - `npm run verify` — menjalankan seluruh pemeriksaan (`check:contracts`, `audit:compliance`, `typecheck`, dan `build` kedua folder).

## Pengembangan Selanjutnya

Pengembangan berikut dapat dipertimbangkan setelah MVP dan batasan sumber data dikonfirmasi:

- Mengintegrasikan feed resmi penutupan jalan dan status infrastruktur.
- Menambahkan notifikasi kejadian dan pemantauan kebaruan data.
- Meningkatkan validasi silang laporan masyarakat dan penanganan duplikasi.
- Mengembangkan analisis jaringan jalan dan aksesibilitas.
- Mengembangkan pertukaran data dengan instansi penanggulangan bencana.
- Mengevaluasi profil perutean untuk karakteristik kendaraan darurat.
- Menyimpan riwayat rute dan menganalisis kinerja rute.
- Menambahkan autentikasi, peran reviewer, dan kebijakan database jika alur kerja pengguna persisten diterapkan.
