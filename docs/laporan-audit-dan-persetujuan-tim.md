# Laporan Audit & Checklist Persetujuan Tim — GEOCHAIN

**Tanggal:** 13 Desember 2026  
**Ruang Lingkup:** Audit struktur repositori, verifikasi keamanan & build, validasi data NTT (MAGMA + OSM + OSRM), serta evaluasi dan implementasi **8 Poin Catatan Revisi & Pengembangan GEOCHAIN**.

---

## 1. Ringkasan Status Verifikasi Teknis

| Pemeriksaan | Hasil | Keterangan |
|---|---|---|
| Kontrak TypeScript (`backend/` ↔ `frontend/`) | **LULUS** | Sinkron melalui `npm run check:contracts` |
| Unit Test GIS, Spasial, Elevasi & Backend | **22 / 22 LULUS** | Termasuk uji DEM lereng, deduplikasi OSM, dan preset NTT/Jatim |
| Pemindaian Kebocoran Secret | **0 Kebocoran** | 95 file dipindai, kredensial hanya di `backend/.env` |
| Audit Keamanan Dependensi (`npm audit`) | **0 High / Critical** | Berlaku untuk `backend/` dan `frontend/` |
| Build & Typecheck Backend (`tsc`) | **LULUS** | `backend/dist` terbangun bersih |
| Build & Typecheck Frontend (`next build` + `tsc`) | **LULUS** | 14 rute termasuk `/icon.svg`, tanpa error |

---

## 2. Validasi & Status Eksekusi 8 Poin Catatan Revisi Teman

| No | Poin Catatan Revisi | Status | Penyesuaian & Kepatuhan Ilmiah |
|---|---|---|---|
| **1** | **Deteksi Otomatis Jalan Berpotensi Terdampak** | **Sudah Diterapkan** | Setiap rute dievaluasi otomatis terhadap proksimitas bencana MAGMA, laporan awal, dan lereng DEM, menghasilkan badge `Potensi Dampak` (*Rendah / Sedang / Tinggi*). **Tidak** mengklaim jalan otomatis rusak/tertutup tanpa bukti lapangan. |
| **2** | **Integrasi Data Elevasi / DEM** | **Sudah Diterapkan** | Terintegrasi dengan **Open-Meteo Elevation API (Copernicus DEM 90m)** di `backend/src/services/elevationService.ts` untuk menghitung elevasi min/maks (`mdpl`), kemiringan lereng maks (`%`), serta segmen curam (`>= 15%`) dan sangat curam (`>= 25%`). Fallback aman (`null`) jika offline. |
| **3** | **Warning Otomatis Tanpa Menunggu Validasi Manual** | **Sudah Diterapkan (Hybrid Aman)** | Laporan `Pending`, proksimitas bencana, dan lereng curam **langsung muncul sebagai warning otomatis** tanpa menunggu verifikasi. Namun **verifikasi (`Verified`) tetap dipertahankan** khusus untuk pemblokiran rute otomatis (`avoid_polygons`) demi keselamatan operasi. |
| **4** | **Rekomendasi 3 Alternatif Rute + Pilihan Operasional** | **Sudah Diterapkan** | Backend mengembalikan hingga **3 rute nyata** (ORS `target_count: 3` & OSRM `alternatives=3` + probe koridor tengah). UI GeoRoute menampilkan 3 kartu berdampingan (`xl:grid-cols-3`) lengkap dengan 6 metrik (jarak, waktu, jumlah warning, DEM elevasi/lereng, potensi dampak, alasan trade-off) + tombol **Pilih Sebagai Rute Operasional** yang menyorot rute terpilih di peta. |
| **5** | **Tooltip Gunung Api + Gempa & Pergeseran Tanah** | **Sudah Diterapkan (Sesuai Data MAGMA)** | Hover marker menampilkan tooltip nama, status resmi, dan wilayah. Klik marker menampilkan popup lengkap (status resmi, elevasi puncak, waktu pembaruan, sumber MAGMA) + kotak **Aktivitas Geologi Sekitar (≤ 150 km)** berisi jumlah gempa bumi (beserta magnitudo terbaru) dan gerakan tanah resmi MAGMA. *(Tidak merekayasa data seismogram VA/VB atau tiltmeter yang tidak ada di MAGMA Open API v2.)* |
| **6** | **Penjelasan Radius & Zona KRB I, II, III** | **Sudah Diterapkan (Sesuai Data MAGMA)** | Lingkaran radius gunung api memiliki tooltip & popup yang menegaskan itu adalah **Radius Rekomendasi Larangan Aktivitas Resmi PVMBG** (bukan lingkaran magma/abu). Panel *Pemeriksaan lokasi* di `/map` menjelaskan perbedaan **KRB I, II, dan III** serta memanggil endpoint resmi `my-location` MAGMA saat klik titik peta. |
| **7** | **Validasi & Anti-Duplikat Data Fasilitas Publik** | **Sudah Diterapkan** | Ditambahkan deduplikasi spasial (`<= 120 m` per kategori / `<= 400 m` nama sama) di `osmService.ts` (menggabungkan node & way OSM yang sama dengan mempertahankan nama terlengkap), mirror Overpass `overpass.kumi.systems`, filter **Pos Kepolisian**, serta banner status sumber data yang membedakan **Live OpenStreetMap** vs **Fallback Lokal**. |
| **8** | **Pengujian pada Area Spesifik (NTT & Jawa Timur)** | **Sudah Diterapkan** | Ditambahkan area studi default **NTT (`lewotobi-florestimur-ntt`)** melengkapi 5 area studi sebelumnya (termasuk `semeru-lumajang` Jawa Timur), filter per provinsi yang tersinkron otomatis dengan area studi, serta panel **Hasil Evaluasi Data Terfilter** di `/map`. |

---

## 3. Verifikasi Data Sumber & 3 Rute Nyata pada Seluruh 6 Area Studi

Seluruh **6 area studi** kini telah dilengkapi skenario uji jalan **`Verified` (`✕`) + `Pending` (`!`)** pada segmen jalan nyata yang bercabang, serta diuji langsung terhadap data **MAGMA Indonesia (PVMBG)**, **OSRM Routing**, dan **OpenStreetMap Overpass** (dengan mirror `overpass.kumi.systems` + fallback transparan bila Overpass sedang sibuk/HTTP 502):

| Area Studi | Provinsi | MAGMA (≤ 100 km) | 3 Rute Nyata Terverifikasi (Hijau · Biru · Merah) | Skenario `✕` & `!` |
|---|---|---|---|---|
| **`lewotobi-florestimur-ntt`** *(Default)* | Nusa Tenggara Timur | 17 gunung api + 1 gempa M 5.3 se-NTT (4 gunung Level II Waspada) | Hijau `63.11 km / 46 mnt` · Biru `77.54 km / 88 mnt` · Merah `66.01 km / 53 mnt` | Lengkap (`✕` + `!`) |
| **`merapi-diy-jateng`** | DI Yogyakarta & Jawa Tengah | 4 gunung api (G. Merapi **Level III Siaga**, Dieng, Sumbing, Sundoro) | Hijau `17.83 km / 19 mnt` · Biru `17.39 km / 22 mnt` · Merah `15.36 km / 17 mnt` | Lengkap (`✕` + `!`) |
| **`semeru-lumajang`** | Jawa Timur | 11 kejadian (G. Bromo Level II, Semeru, Arjuno-Welirang, Kelud, Lamongan, dll.) | Hijau `32.36 km / 37 mnt` · Biru `30.99 km / 43 mnt` · Merah `30.82 km / 24 mnt` | Lengkap (`✕` + `!`) |
| **`bandung-raya`** | Jawa Barat | 12 kejadian (Tangkuban Parahu, Gede, Guntur, Galunggung, Ciremai, dll.) | Hijau `14.05 km / 15 mnt` · Biru `24.01 km / 30 mnt` · Merah `18.72 km / 30 mnt` | Lengkap (`✕` + `!`) |
| **`marapi-sumbar`** | Sumatera Barat | 6 kejadian (G. Marapi **Level II Waspada**, Talang, Tandikat, Gerakan Tanah Solok) | Hijau `11.44 km / 15 mnt` · Biru `18.26 km / 25 mnt` · Merah `14.52 km / 23 mnt` | Lengkap (`✕` + `!`) |
| **`padang-tsunami-longsor`** | Sumatera Barat | 6 kejadian (multi-bahaya pesisir, gempa, & gerakan tanah) | Hijau `11.84 km / 12 mnt` · Biru `13.78 km / 20 mnt` · Merah `14.46 km / 14 mnt` | Lengkap (`✕` + `!`) |

> [!NOTE]
> **Catatan Operasional Overpass API:** Server publik `overpass-api.de` terkadang mengalami antrean / HTTP 502 saat diminta beruntun. GEOCHAIN kini memiliki mirror fallback `overpass.kumi.systems`, cache lokal 6 jam, deduplikasi spasial (`<= 120 m` per kategori / `<= 400 m` nama sama), serta banner status sumber yang membedakan secara jujur antara **Live OpenStreetMap** vs **Fallback Lokal**.

---

## 4. Transparansi API Eksternal di Luar MAGMA API

| Layanan | Status | Kegunaan | Keterangan |
|---|---|---|---|
| **OpenStreetMap Tiles & Overpass API** | Sudah ada sejak awal | Basemap peta & fasilitas publik | Open data (ODbL 1.0), gratis |
| **OpenRouteService / OSRM** | Sudah ada sejak awal | Perhitungan rute & alternatif jalan | Open-source, gratis |
| **Open-Meteo Elevation API (Copernicus DEM 90m)** | **Baru ditambahkan (Poin 2)** | Profil elevasi & kemiringan lereng rute | Open data, gratis, tanpa API key, satu domain dengan `OPEN_METEO_API_URL` yang sudah ada di `.env.example` |

---

## 5. Checklist Persetujuan untuk Teman / Tim

Berikut poin-poin yang perlu disepakati bersama teman/tim (**Setuju / Tidak Setuju**):

> [!IMPORTANT]
> **A. Keputusan Utama yang Disarankan untuk DISETUJUI**
> 1. **Tetap mempertahankan verifikasi (`Verified`) untuk blokir rute otomatis**, sementara warning awal (`Pending`, proksimitas bencana, lereng DEM) tetap tampil otomatis tanpa menunggu validasi. *(Menghapus verifikasi sepenuhnya tidak disarankan karena berisiko salah mengalihkan ambulans/SAR akibat laporan keliru.)*
> 2. **Penggunaan Open-Meteo Elevation API (Copernicus DEM 90m)** untuk analisis elevasi & kemiringan lereng (Poin 2). *(Jika ingin 100% tanpa DEM, dapat dinonaktifkan dengan mudah.)*
> 3. **Tetap jujur pada cakupan resmi MAGMA Open API v2** untuk Poin 5 & 6 (tidak mengarang data seismik vulkanik VA/VB maupun poligon penuh KRB I/II/III yang memang tidak disediakan endpoint publik MAGMA).
> 4. **Area studi default di NTT (`lewotobi-florestimur-ntt`)** bersama 5 koridor lain (total 6 area studi, termasuk Jawa Timur `semeru-lumajang`).

> [!NOTE]
> **B. Keputusan Opsional (Perapian Sebelum Pengumpulan)**
> 5. **Pembersihan file sisa di folder root** (`.next/`, `node_modules/`, `tsconfig.tsbuildinfo`, `.env`, `.env.local` duplikat di root) agar struktur repositori bersih.
> 6. **Nasib 2 rute lama (`/hazards` dan `/verification`):** apakah dihapus/di-redirect ke `/map` & `/geotrust` agar 100% sesuai `PAGE_SPECIFICATION.md` (6 halaman operasional), atau dibiarkan sebagai rute tersembunyi.
> 7. **Pengisian `ORS_API_KEY` (opsional):** saat ini kosong dan memakai fallback OSRM (yang sudah berjalan lancar), tetapi mengisi API key gratis OpenRouteService akan meningkatkan akurasi `avoid_polygons` untuk banyak penutupan sekaligus.
> 8. **Penyelarasan enum status GeoTrust (`Pending`/`Needs Confirmation` vs `New`/`Reviewed`):** saat ini masih memakai enum kontrak lama agar tidak memicu konflik lintas tim.
