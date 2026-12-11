# Dokumentasi Logika GIS, Analisis Spasial & Aturan Verifikasi GEOCHAIN
*(Modul Tanggung Jawab GIS & Logika Sistem — Yuli)*

Dokumen ini merangkum seluruh aturan domain geospasial, state machine verifikasi laporan jalan, algoritma evaluasi rute darurat, format GeoJSON, serta pengujian otomatis yang telah diimplementasikan pada GEOCHAIN.

---

## 1. Area Studi & Batas Geospasial (`backend/src/constants/attribution.ts`)

Seluruh koordinat divalidasi ketat terhadap batas wilayah Indonesia (`lat: -11.5..6.5`, `lng: 94.5..141.5`) sebagaimana ditetapkan oleh Geospatial API MAGMA Indonesia. Empat koridor area studi disediakan beserta `bbox` terkendali (bentang $\le 2.5^\circ$ untuk menjaga performa Overpass API), titik asal Posko, dan titik tujuan RS rujukan:

1. **`merapi-diy-jateng`** — Kawasan Gunung Merapi (Sleman – Magelang – Klaten): Posko Pakem $\rightarrow$ RSUD Sleman *(Gunung Api & Lahar)*.
2. **`semeru-lumajang`** — Kawasan Gunung Semeru (Lumajang – Malang): Posko Candipuro $\rightarrow$ RSUD dr. Haryoto Lumajang *(Gunung Api & Sektor Awan Panas)*.
3. **`bandung-raya`** — Kawasan Bandung Raya (Lembang – Bandung Barat): Posko Lembang $\rightarrow$ RSUP Dr. Hasan Sadikin *(Gunung Api, Sesar Gempa, & Gerakan Tanah)*.
4. **`marapi-sumbar`** — Kawasan Gunung Marapi (Agam – Tanah Datar – Bukittinggi): Posko Sungai Pua $\rightarrow$ RSUD Dr. Achmad Mochtar *(Gunung Api Sumatera)*.
5. **`padang-tsunami-longsor`** — Pesisir Kota Padang – Sitinjau Lauik: Pesisir Pantai Padang $\rightarrow$ RSUD dr. Rasidin By Pass *(Multi-Bahaya Tsunami Pesisir, Gempa Bumi Tinggi, & Tanah Longsor Perbukitan)*.

---

## 2. Analisis Spasial & Geometri Rekomendasi MAGMA (`backend/src/lib/geo/spatial.ts`)

### 2.1 Prinsip Kepatuhan Ilmiah (Bagian 8 Peraturan PVMBG)
- Status dan tingkat aktivitas gunung api (Level I Normal s.d. Level IV Awas) serta teks rekomendasi resmi PVMBG **tidak pernah diubah, ditafsirkan ulang, atau diprakirakan**.
- Kedekatan geografis (*proximity*) antara fasilitas/jalan dengan sumber kejadian geologi diperlakukan sebagai **indikasi potensi paparan pendukung keputusan**, bukan bukti bahwa jalan atau fasilitas rusak.

### 2.2 Aturan Spasial 4 Bencana Geologi Utama (Gunung Api, Gempa Bumi, Tsunami, & Gerakan Tanah/Longsor)
Seluruh 4 bencana geologi dalam cakupan MAGMA API Hackathon 2026 memiliki aturan proksimitas spesifik:
1. **Gunung Api & Letusan (`parseMagmaRecommendationGeometry`):**
   - **Radius Inti Melingkar (`coreRadiusKm`):** mengekstrak pola `radius X km` (atau fallback Level II = 3 km, Level III = 5 km, Level IV = 7 km).
   - **Poligon Kipas Sektoral (`sectors`):** memetakan 14 frasa arah mata angin Bahasa Indonesia (*Tenggara, Selatan-Barat Daya*, dst.) ke sudut azimuth kompas ($0^\circ\text{–}360^\circ$, bukaan $\pm 35^\circ$) sejauh $D_{\text{sektor}}$ km menggunakan `turf.sector`.
2. **Gempa Bumi (`estimateEarthquakeProximityKm`):** memperhitungkan magnitudo $M$ dan faktor kedalaman hiposenter (gempa dangkal $\le 70\text{ km}$ memiliki radius perhatian permukaan lebih luas dibanding gempa dalam $> 70\text{ km}$), disertai peringatan pemeriksaan jembatan/overpass pada rute.
3. **Tsunami (`detectOfficialTsunamiPotential` & `estimateTsunamiProximityKm`):** membaca status resmi `berpotensi_tsunami` dari API MAGMA (tanpa prakiraan sendiri) serta zona `tsunami` pada endpoint KRB `my-location`. Kejadian berpotensi tsunami menaikkan radius kewaspadaan koridor pesisir (65–150 km berdasarkan magnitudo) dan memberi peringatan evakuasi menjauhi jalan garis pantai menuju zona elevasi tinggi.
4. **Gerakan Tanah / Tanah Longsor (`parseLandslideVulnerabilityLevel` & `estimateGroundMovementProximityKm`):** mengekstrak kelas kerentanan resmi MAGMA (`Tinggi` $\rightarrow 6\text{ km}$, `Menengah` $\rightarrow 4\text{ km}$, `Rendah` $\rightarrow 2.5\text{ km}$, `Sangat Rendah` $\rightarrow 1.5\text{ km}$) untuk menilai kerawanan tertutupnya akses jalan perbukitan/tebing.
5. **Profil Terpadu 4 Zona KRB (`summarizeKrbLocationAwareness`):** menggabungkan hasil lookup *point-in-polygon* resmi PVMBG (`volcano` + `volcano_advisory` provisi, `earthquake`, `tsunami`, dan `ground_movement`) pada satu koordinat.

### 2.3 Klasifikasi Proksimitas Fasilitas Publik (`evaluateFacilityExposure`)
Setiap fasilitas kesehatan, pos pemadam, sekolah, dan posko dari OpenStreetMap dievaluasi terhadap kejadian aktif MAGMA:
- `high_proximity`: berada di dalam `coreRadiusKm` **atau** di dalam poligon sektor arah rekomendasi (`inDirectionalSector`).
- `watch`: berada di luar zona inti tetapi masih dalam zona pantau (`watchThresholdKm`).
- `clear`: berada di luar seluruh ambang proksimitas kejadian aktif.

---

## 3. State Machine Verifikasi & Deteksi Duplikasi (`backend/src/lib/geo/verificationRules.ts`)

```mermaid
stateDiagram-v2
    [*] --> Pending: Laporan Baru Petugas
    Pending --> NeedsConfirmation: Ditinjau (Reviewed)
    Pending --> Verified: Dikonfirmasi Pusdalops
    Pending --> Rejected: Ditolak
    Pending --> Expired: Melewati Masa Berlaku
    NeedsConfirmation --> Verified: Bukti Lapangan Valid
    NeedsConfirmation --> Rejected: Tidak Terbukti
    NeedsConfirmation --> Expired: Melewati Masa Berlaku
    Verified --> NeedsConfirmation: Tinjau Ulang Kondisi
    Verified --> Expired: Jalan Dibuka / Habis Masa Berlaku
    Verified --> Rejected: Dicabut Verifikator
    Rejected --> NeedsConfirmation: Buka Ulang Pemeriksaan
    Expired --> [*]
```

### Aturan Pengaman Verifikasi
1. **Larangan Lompatan Ilegal:** Laporan berstatus `Rejected` tidak dapat lompat langsung ke `Verified` (wajib melalui `Needs Confirmation`), dan laporan `Expired` bersifat terminal (harus mengirim laporan baru dengan kondisi & waktu terkini).
2. **Kedaluwarsa Otomatis:** Setiap pembacaan daftar laporan memeriksa `expiresAt`; laporan yang melewati batas waktu otomatis berubah menjadi `Expired` dan dikeluarkan dari penghindaran rute.
3. **Deteksi Penguatan / Duplikasi Spasial (`findNearbyActiveReports`):** Laporan baru yang berjarak $\le 250\text{ meter}$ dari laporan aktif lain dalam jendela 6 jam otomatis diberi catatan konteks spasial bagi verifikator Pusdalops.

---

## 4. Logika Penghindaran Jalur Rusak & Perbandingan Rute (`routingService.ts` & `spatial.ts`)

1. **Syarat Tunggal Penghindaran Otomatis (`isEligibleForRouteAvoidance`):**
   Hanya laporan yang memenuhi **ketiga syarat** berikut secara bersamaan yang diubah menjadi GeoJSON `MultiPolygon` (`buildAvoidMultiPolygon`):
   - `status === "Verified"`
   - `Date.parse(expiresAt) > now` (belum kedaluwarsa)
   - Koordinat valid di wilayah Indonesia
2. **Perlakuan Laporan Belum Terverifikasi (`Pending` / `Needs Confirmation`):**
   **Tidak pernah** memblokir jalan atau memicu penghindaran rute otomatis; hanya muncul sebagai peringatan (`unverified_report`, tingkat `warning`) pada rincian koridor rute.
3. **Pembedaan Visual 3 Kategori Rute:**
   - `recommended_fastest` (**Hijau Solid Tebal**): rute jalan tercepat yang tidak memotong penutupan jalan `Verified`.
   - `alternative_clear` (**Biru Garis Putus**): koridor jalan alternatif cadangan yang juga bebas penutupan `Verified`.
   - `affected_damaged` (**Merah Titik-Titik + Simbol `✕`**): jalur langsung yang memotong zona jalan rusak/tertutup `Verified` (`findIntersectingVerifiedClosures`), ditampilkan sebagai pembanding visual jalur yang wajib dihindari.
4. **Larangan Geometri Rute Palsu:**
   Apabila layanan routing eksternal (OpenRouteService maupun OSRM) sama-sama gagal dihubungi, sistem **tidak membuat garis lurus palsu**, melainkan mengembalikan status error `502` yang transparan agar petugas tidak tersesat oleh geometri jalan tiruan.

---

## 5. Layer GeoJSON Standar RFC 7946 (`backend/src/lib/geo/geojson.ts` & `GET /api/geo/analysis`)

Endpoint `GET /api/geo/analysis?studyAreaId=<id>` menyediakan keluaran `FeatureCollection` berstandar `EPSG:4326` (`[longitude, latitude]`):
- `layers.hazards`: titik kejadian resmi MAGMA + poligon sektor arah indikatif.
- `layers.facilities`: titik fasilitas publik OSM beserta atribut `exposureLevel`.
- `layers.roadReports`: titik seluruh laporan jalan + poligon `verified_closure_polygon` khusus laporan `Verified` aktif.
- `layers.avoidMultiPolygon`: geometri `MultiPolygon` siap pakai untuk mesin routing.

---

## 6. Pengujian Otomatis (`backend/tests/gis-logic.test.ts`)

Jalankan seluruh 10 skenario *unit test* GIS & logika verifikasi dari root repository:

```bash
npm test
```

Atau jalankan rangkaian verifikasi penuh (sinkronisasi kontrak, *unit test* GIS, pemindaian *secret*, `npm audit`, `typecheck`, dan `build` kedua folder):

```bash
npm run verify
```
