# GEOCHAIN

**Geological Hazard & Community Infrastructure Impact Intelligence**

> **Dari Intelijen Bencana Menuju Aksi Tanggap Darurat.**

GEOCHAIN direncanakan sebagai platform pendukung keputusan berbasis GIS untuk membantu tim tanggap darurat menilai akses menuju lokasi bencana dan mempertimbangkan rute alternatif berdasarkan informasi bencana serta laporan kondisi jalan yang telah diverifikasi.

> **Status proyek:** Pondasi aplikasi telah diimplementasikan dalam 2 folder terpisah (`frontend/` dan `backend/`) beserta kontrak TypeScript bersama, proxy server-side API MAGMA ber-cache persisten, sesi autentikasi petugas/verifikator, dan antarmuka dasar GIS. Rincian status tersedia di [docs/status-proyek.md](docs/status-proyek.md) dan panduan pembagian kerja di [docs/kontrak-api-dan-domain.md](docs/kontrak-api-dan-domain.md).

## Dokumentasi

Dokumentasi proyek dipisahkan berdasarkan topik:

- [Arsitektur, fitur, teknologi, dan batasan sistem](docs/arsitektur.md)
- [Logika GIS, analisis spasial, state machine verifikasi, & pengujian](docs/logika-gis-dan-verifikasi.md)
- [Panduan pengembangan, struktur repository, dan setup](docs/pengembangan.md)
- [Kontrak domain TypeScript, API internal, dan skrip otomatisasi](docs/kontrak-api-dan-domain.md)
- [Pembagian tanggung jawab tim dan linimasa tiga hari](docs/tim-dan-linimasa.md)
- [Status implementasi proyek](docs/status-proyek.md)
- [Laporan audit keamanan dependensi & lisensi open-source](docs/laporan-keamanan-dan-lisensi.md)
- [Laporan audit teknis, validasi 8 poin revisi & persetujuan tim](docs/laporan-audit-dan-persetujuan-tim.md)

## Cara Menjalankan Proyek (Quick Start)

Prasyarat: **Node.js >= 20** dan **npm**.

```bash
# 1. Clone repository & masuk ke folder proyek
git clone https://github.com/santimelvira/geochain_magmaapi.git
cd geochain_magmaapi

# 2. Pasang dependency backend dan frontend sekaligus
npm run install:all

# 3. Siapkan environment variable (JANGAN pernah commit file .env!)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# Lalu isi MAGMA_APP_ID, MAGMA_SECRET_KEY, dan AUTH_SESSION_SECRET pada backend/.env

# 4. Jalankan backend (:4000) & frontend (:3000) bersamaan dari 1 terminal
npm run dev
```

Buka **`http://localhost:3000`** di browser (backend API berjalan di `http://localhost:4000/api` dan diteruskan otomatis lewat proxy Next.js).

> **Opsi 2 Terminal Terpisah:** Jalankan `cd backend && npm run dev` di Terminal 1, serta `cd frontend && npm run dev` di Terminal 2.
> **Verifikasi Sebelum Pull Request:** Jalankan `npm run verify` di root untuk mengecek sinkronisasi kontrak tipe, pemindaian kebocoran secret, `npm audit`, `typecheck`, dan `build`.

## Gambaran Singkat

GEOCHAIN ditujukan untuk BNPB/BPBD, pemadam kebakaran, tim SAR, ambulans dan layanan medis darurat, serta instansi terkait. Sistem dirancang untuk menyatukan informasi kejadian geologi resmi MAGMA Indonesia, jaringan jalan dan fasilitas publik OpenStreetMap, laporan gangguan akses terautentikasi, dan perencanaan rute darurat.

GEOCHAIN adalah sistem pendukung keputusan, bukan kanal peringatan resmi PVMBG dan bukan pengganti arahan petugas di lapangan. Kedekatan jalan dengan kejadian geologi tidak membuktikan bahwa jalan rusak; laporan yang belum diverifikasi tidak diperlakukan sebagai penutupan terkonfirmasi.
