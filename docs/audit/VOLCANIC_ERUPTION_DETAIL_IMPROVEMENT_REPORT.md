# Volcanic Eruption Detail Page Improvement Report — GEOCHAIN

Tanggal: 2026-12-13  
Basis repository: `geochain_magmaapi` (`main` di `a6d8a12` dengan perubahan lokal worktree yang dipertahankan; tanpa mengubah backend Adnan, logika GIS/routing Yuli, maupun kontrak API).

## 1. Perubahan Layout

Susunan halaman detail kejadian pada `/hazards/[id]` (`frontend/src/app/hazards/[id]/page.tsx`) ditata ulang menjadi 7 bagian berurutan dari atas ke bawah agar peta menjadi fokus visual utama dan responsif pada desktop, tablet, maupun mobile:

1. **Header Detail Kejadian** (`PageHeader` + tombol kembali ke Dashboard & muat ulang)
2. **Ringkasan Informasi Kejadian** (atribut inti kejadian, status aktivitas, lokasi & koordinat, waktu kejadian/pembaruan, identifier, sumber resmi, serta narasi informasi kejadian)
3. **Peta Lokasi dan Area Dampak** (`HazardDetailMap` full-width dengan kontrol layer dan legenda terstruktur)
4. **Informasi Tambahan MAGMA** *(dipindahkan ke bawah peta)*
5. **Jangkauan Abu Vulkanik (Volcanic Ash Impact)**
6. **Zona Bahaya dan Rekomendasi Kewaspadaan** (memisahkan Sebaran Abu Vulkanik, Kawasan Rawan Bencana / KRB, dan Radius Rekomendasi Aktivitas, serta dampak & kewaspadaan pendukung)
7. **Sumber Data dan Waktu Pembaruan** (`AttributionBanner` + tabel audit sumber data)

Skeleton pemuatan pada `frontend/src/app/hazards/[id]/loading.tsx` ikut disesuaikan mengikuti urutan layout baru.

## 2. Informasi MAGMA yang Dipindahkan

Card **Informasi Tambahan MAGMA** dipindahkan dari panel atas di samping peta ke section khusus di bawah **Peta Lokasi dan Area Dampak**, menampilkan seluruh field metadata yang tersedia dari payload `GET /api/magma` (`NormalizedHazardEvent.metadata` serta cross-reference status/wilayah gunung api terkait dari `feed.volcanoes` berdasarkan `volcanoCode`):

- Kode Gunung Api (`volcanoCode`)
- Elevasi Puncak (`elevationM`, dalam `mdpl`)
- Status Gunung Api Terkini & Wilayah Gunung Api (bila event letusan memiliki kecocokan `volcanoCode` pada `feed.volcanoes`)
- Indikator VONA (`hasVona`)
- Radius Rekomendasi Aktivitas (`recommendedRadiusKm`) beserta asal nilainya
- Parameter non-vulkanik jika relevan (`magnitude`, `depthKm`, `tsunamiPotential`, `vulnerability`)

## 3. Audit Field Abu Vulkanik & KRB

### Field yang Tersedia dari Integrasi Saat Ini

- **Dari `GET /api/magma` (`HazardFeedPayload`):**
  - `summary` (berasal dari `deskripsi` laporan resmi VEN): dapat memuat kalimat observasi visual tinggi kolom abu/letusan dan arah pergerakan kolom abu apabila ditulis eksplisit oleh pengamat PVMBG. `extractAshObservation` di `frontend/src/utils/hazardDetail.ts` hanya mengekstrak kutipan eksplisit tersebut dengan label **Observasi**.
  - `officialRecommendation` (berasal dari `rekomendasi` resmi VEN) & `metadata.recommendedRadiusKm` (hasil `parseRecommendedRadiusKm` pada backend atau level aktivitas gunung api): digunakan khusus untuk **Zona Rekomendasi Aktivitas Resmi**, bukan untuk sebaran abu.
  - `metadata.hasVona` (pada entri `feed.volcanoes`): menandakan apakah gunung api memiliki VONA aktif pada daftar gunung api MAGMA.
  - `publishedAt` dan `attribution`: timestamp terbit, waktu pengambilan server, sumber (`MAGMA Indonesia, PVMBG`), dan tautan portal resmi.
- **Dari `GET /api/magma/location?lat=&lng=` (`MagmaLocationAwareness`):**
  - Wilayah administratif pada titik koordinat (`kab_kota`, `provinsi`).
  - Hasil *point-in-polygon* KRB Gunung Api (`volcano.namobj`, `volcano.remark`, `volcano.indga`) dan overlay pemodelan provisi (`volcano_advisory` bila ada, ditandai sebagai pemodelan provisi).

### Field yang Belum Tersedia

- **Detail VONA terstruktur (`GET /api/v2/volcano/vona`):** tipe `MagmaVonaRaw` (`cu_code`, `vas`, `vch_summit`, `vch_asl`, `remarks`, `location`) sudah ada di `types/magma.ts`, namun belum diambil maupun diekspos oleh `backend/src/services/magmaService.ts` pada `GET /api/magma`.
- **Jarak/jangkauan sebaran abu horizontal, arah angin prakiraan terpisah, daftar wilayah administratif terdampak abu, dan geometri/poligon sebaran abu vulkanik:** tidak tersedia pada kontrak `NormalizedHazardEvent`.
- **Geometri poligon KRB I, KRB II, dan KRB III:** endpoint `/api/magma/location` hanya mengembalikan hasil uji *point-in-polygon* untuk satu titik koordinat, bukan poligon batas zona KRB I/II/III untuk dirender di peta (layer GeoServer WMS `/api/public/geohazard/map-layer/wms` belum diintegrasikan di backend).
- **Field mentah VEN tambahan (`foto`, `pelapor`, `local_date`, `local_time`, `time_zone`):** tidak diteruskan pada `NormalizedHazardEvent`.

Untuk seluruh field yang belum tersedia, UI menampilkan status eksplisit seperti `"Data jangkauan abu vulkanik belum tersedia"` atau keterangan bahwa layer spasial belum tersedia tanpa membuat data simulasi maupun geometri asumsi.

## 4. Sumber Data yang Digunakan

1. `GET /api/magma` — Feed kebencanaan resmi MAGMA Indonesia, PVMBG (`HazardFeedPayload` + `DataAttribution`).
2. `GET /api/magma/location?lat=&lng=` — Lookup *point-in-polygon* KRB resmi MAGMA Geospatial API pada koordinat kejadian.
3. OpenStreetMap (`tile.openstreetmap.org`) — Basemap peta Leaflet.

## 5. Layer Peta yang Ditampilkan

Pada `frontend/src/components/map/HazardDetailMap.tsx`:

- **Layer aktif (hanya dari data valid aktual):**
  1. **Lokasi Gunung Api / Titik Kejadian** (*Data Titik Resmi*): marker koordinat resmi dengan warna sesuai tingkat aktivitas/kategori dan popup atribut kejadian.
  2. **Radius Rekomendasi Aktivitas** (*Zona Rekomendasi Resmi*): hanya dirender bila `recommendedRadiusKm` bernilai positif valid dari sumber resmi; menggunakan garis putus-putus merah dengan catatan eksplisit bahwa lingkaran tersebut bukan radius abu dan bukan poligon KRB.
  3. **Titik Konteks KRB & Administratif** (*Point Lookup KRB Resmi*): hanya dirender bila `/api/magma/location` mengembalikan konteks wilayah/KRB pada koordinat titik pusat.
- **Kontrol Layer & Legenda:**
  - Checkbox kontrol layer interaktif disediakan ketika lebih dari satu layer spasial tersedia.
  - Legenda menampilkan nama layer, klasifikasi data (*Data Titik Resmi*, *Zona Rekomendasi Resmi*, *Point Lookup KRB Resmi*, *Belum Tersedia Secara Spasial*), sumber data, dan waktu pembaruan untuk masing-masing layer secara terpisah.
  - Apabila tidak ada layer dampak spasial (`recommendedRadiusKm` null dan konteks KRB tidak tersedia), peta hanya menampilkan titik kejadian beserta keterangan bahwa layer dampak spasial belum tersedia.
  - Tidak ada poligon abu atau poligon KRB fiktif yang digambar.

## 6. Perubahan File

| File | Jenis | Keterangan |
|---|---|---|
| `frontend/src/utils/hazardDetail.ts` | Ditambahkan | Helper ekstraksi observasi teks abu VEN secara konservatif, resolusi radius rekomendasi & wilayah administratif, serta pembentuk daftar metadata MAGMA. |
| `frontend/src/components/map/HazardDetailMap.tsx` | Ditambahkan | Komponen peta detail kejadian berbasis Leaflet + OSM dengan kontrol layer, popup terpisah, dan legenda lengkap dengan sumber serta timestamp. |
| `frontend/src/app/hazards/[id]/page.tsx` | Diubah | Penataan ulang ke 7 section, pemindahan Informasi Tambahan MAGMA ke bawah peta, penambahan section Jangkauan Abu Vulkanik, pemisahan 3 zona dampak (Abu, KRB, Radius Rekomendasi), integrasi `/api/magma/location`, dan tabel Sumber Data. |
| `frontend/src/app/hazards/[id]/loading.tsx` | Diubah | Menyesuaikan skeleton loading dengan urutan layout terbaru. |
| `docs/audit/VOLCANIC_ERUPTION_DETAIL_IMPROVEMENT_REPORT.md` | Ditambahkan | Laporan audit, implementasi, dan hasil pengujian peningkatan halaman detail kejadian. |

## 7. Hasil Pengujian

| Pemeriksaan | Hasil | Catatan |
|---|---|---|
| `npx tsc --noEmit` (di `frontend/`) | **PASS** | Exit code 0 setelah perbaikan akhir. |
| `npm run lint` (di `frontend/`) | **PASS** | ESLint 9 (`eslint .`) selesai tanpa error dan tanpa warning. |
| `npx next build --webpack` (di `frontend/`) | **PASS** | Build produksi Next.js 16.5.1 berhasil pada percobaan setelah kegagalan `EPERM mkdir` sementara di sandbox Windows; seluruh 13 rute termasuk `/hazards/[id]` (`ƒ`) dan `/dashboard` terkompilasi. |
| `npm run build` (Turbopack default) | **Tidak diulang setelah edit terakhir** | Pada eksekusi sebelumnya di lingkungan sandbox/Windows ini gagal pada worker PostCSS dengan `connect EACCES 127.0.0.1:51736`; kompilasi produksi diverifikasi dengan `npx next build --webpack`. |
| `node scripts/sync-contracts.mjs --check` | **PASS** | Kontrak TypeScript backend dan frontend sinkron. |
| `git diff --check` | **PASS** | Tidak ada whitespace error atau conflict marker. |
| Uji visual & klik browser dengan data MAGMA live | **BELUM DIUJI (runtime)** | Rute `/dashboard` dan `/hazards/[id]` terproteksi sesi login pada `proxy.ts` dan belum ada sesi akun uji yang digunakan dalam sesi ini. |

## 8. Kebutuhan Koordinasi dengan Adnan atau Yuli

1. **Koordinasi dengan Adnan (Backend & API Contract):**
   - Pengambilan dan normalisasi endpoint `GET /api/v2/volcano/vona` (`MagmaVonaRaw`) ke dalam `GET /api/magma` atau endpoint detail kejadian agar data VONA (`cu_code`, `vas`, `vch_summit`, `vch_asl`, `remarks`) tersedia secara terstruktur.
   - Penambahan field terstruktur untuk detail VEN (`foto`, `pelapor`, `local_date`, `local_time`, `time_zone`) jika diperlukan oleh halaman detail.
   - Integrasi atau proxy layer resmi WMS PVMBG (`/api/public/geohazard/map-layer/wms`) apabila poligon KRB I/II/III akan ditampilkan langsung di peta.
2. **Koordinasi dengan Yuli (GIS & Validasi Geometri):**
   - Validasi dan penyusunan geometri resmi zona KRB I/II/III (jika bersumber dari layer GeoJSON/WMS resmi PVMBG) serta aturan visualisasi poligon/sektor arah bahaya dari `rekomendasi` atau VONA tanpa membuat asumsi radius abu.
   - Penyelerasan klasifikasi observasi vs prakiraan vs zona resmi antara modul peta detail dan analisis spasial GeoRoute.
