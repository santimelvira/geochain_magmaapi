# Spesifikasi Halaman GEOCHAIN

Dokumen ini menjadi acuan halaman aplikasi GEOCHAIN bagi tim frontend, backend, dan GIS. Dokumen dibuat berdasarkan spesifikasi produk dan scaffold repository saat ini.

> **Cakupan halaman:** Dokumen ini menetapkan enam halaman operasional. Landing page publik (`/`) dan login (`/login`) adalah pintu masuk aplikasi, bukan halaman operasional tambahan. Status implementasi aktual dicatat di [status-proyek.md](status-proyek.md).

> **Batasan halaman operasional:** Jangan menambahkan Hazard Monitor atau Verification Center sebagai halaman/menu operasional tersendiri. Informasi bencana ditampilkan pada Dashboard dan Disaster Map; pemeriksaan laporan dilakukan di GeoTrust. Rute `/infrastructure` termasuk enam halaman operasional yang ditetapkan.

## Daftar Isi

- [Gambaran Produk](#gambaran-produk)
- [Prinsip Umum Halaman](#prinsip-umum-halaman)
- [Pintu Masuk Publik dan Autentikasi](#pintu-masuk-publik-dan-autentikasi)
- [Spesifikasi Halaman](#spesifikasi-halaman)
  - [Dashboard / Command Center](#1-dashboard--command-center)
  - [Disaster Map](#2-disaster-map)
  - [GeoRoute / Emergency Routing](#3-georoute--emergency-routing)
  - [GeoTrust Reports](#4-geotrust-reports)
  - [Infrastructure](#5-infrastructure)
  - [Settings](#6-settings)
- [Komponen Global](#komponen-global)
- [Struktur Navigasi](#struktur-navigasi)
- [Alur Data Antarhalaman](#alur-data-antarhalaman)
- [Pembagian Tanggung Jawab Tim](#pembagian-tanggung-jawab-tim)
- [Linimasa Pengembangan Tiga Hari](#linimasa-pengembangan-tiga-hari)
- [Prioritas Pengembangan Halaman](#prioritas-pengembangan-halaman)
- [Ketergantungan dan Keputusan yang Perlu Diselaraskan](#ketergantungan-dan-keputusan-yang-perlu-diselaraskan)

## Gambaran Produk

GEOCHAIN (**Geological Hazard & Community Infrastructure Impact Intelligence**) dirancang sebagai platform berbasis Geographic Information System (GIS) untuk membantu petugas tanggap darurat memperoleh informasi kondisi geografis, memantau akses jalan menuju lokasi bencana, serta mempertimbangkan rute alternatif ketika jalur utama mengalami gangguan.

Target pengguna meliputi BNPB/BPBD, pemadam kebakaran, tim SAR, ambulans dan layanan medis darurat, serta instansi terkait penanganan bencana. Fokus produk adalah **emergency response route intelligence**.

> **From Hazard Intelligence to Emergency Action.**

## Prinsip Umum Halaman

- Bahasa antarmuka yang direncanakan adalah Bahasa Indonesia; nama fitur dan status teknis dapat dipertahankan bila diperlukan.
- Tampilkan sumber dan waktu pembaruan data jika tersedia.
- Bedakan data aktual, data demo, laporan belum diverifikasi, dan kondisi yang belum diketahui.
- Kedekatan terhadap kejadian bencana bukan bukti kerusakan jalan.
- Hanya laporan berstatus **Verified** yang boleh menjadi dasar penghindaran jalan otomatis.
- Jangan menyatakan rute 100% aman atau membuat geometri rute palsu ketika layanan routing gagal.
- Sediakan state loading, kosong, dan error untuk data yang bergantung pada layanan eksternal.
- Gunakan skeleton yang mengikuti layout aktual untuk pemuatan rute dan bagian data yang masih menunggu; pertahankan navbar, konten statis, serta state error/kosong, dan hormati pengaturan reduced motion.
- Gunakan layout responsif; peta, informasi rute, status, dan tindakan harus tetap terbaca.

## Pintu Masuk Publik dan Autentikasi

Landing page dan login dapat diakses tanpa sesi. Halaman operasional memerlukan sesi petugas yang valid.

| Route | Akses | Perilaku |
|---|---|---|
| `/` | Publik | Landing page GEOCHAIN; aksi login menuju `/login`, sedangkan aksi jelajah menuju bagian fitur publik. |
| `/login` | Publik | Form autentikasi menggunakan kontrak backend `GET/POST/DELETE /api/auth/login` dan HTTP-only signed session cookie. |
| Halaman operasional | Sesi valid | Permintaan tanpa sesi dialihkan ke `/login`; setelah login, pengguna diarahkan ke `/dashboard`. |
| `/login` dengan sesi valid | Sesi valid | Dialihkan ke `/dashboard`. |

Pemeriksaan akses halaman harus memvalidasi sesi terhadap endpoint backend yang ada. Jangan mengubah format cookie, JWT/sesi, kredensial, atau kontrak endpoint tanpa koordinasi dan persetujuan pemilik backend (Adnan). Proteksi halaman tidak menggantikan pemeriksaan autentikasi dan peran pada endpoint backend.

Landing page menjelaskan GEOCHAIN, empat kapabilitas inti, alur kerja, pengguna sasaran, manfaat yang dituju, sumber data, tim, dan keterbatasan. Gunakan navbar publik responsif dengan Home, About, Features, How It Works, Contact, dan Login; hero menampilkan ilustrasi geografis konseptual. Visual peta pemasaran harus ditandai sebagai ilustrasi, bukan data kejadian aktual. Jangan menampilkan angka operasional seolah-olah data aktual pada halaman publik. Pertahankan perpaduan section terang dan navy, kartu responsif, transisi gradien di belakang konten, dan jangan gunakan visual orbital besar.

Bagian kapabilitas menampilkan empat fitur dalam panel responsif. Navigasi section landing menampilkan indikator vertikal berbentuk titik tetap di sisi kanan viewport pada layar yang cukup lebar. Titik mengikuti section aktif, dapat diklik untuk scroll ke ID section terkait, dan disembunyikan pada viewport sangat sempit agar tidak mengganggu konten. Transisi indikator menghormati `prefers-reduced-motion`.

## Spesifikasi Halaman

### 1. Dashboard / Command Center

**Route:** `/dashboard`  
**Prioritas:** P0 — target Hari 1  
**Status:** Planned

#### Tujuan

Menjadi halaman utama untuk memberikan gambaran ringkas situasi bencana dan kondisi akses infrastruktur.

#### Komponen dan konten

| Bagian | Informasi |
|---|---|
| Statistik ringkasan | Total kejadian bencana, total laporan kondisi jalan, total laporan terverifikasi, dan total akses jalan yang perlu diperiksa. |
| Ikhtisar bencana | Kejadian terbaru dari MAGMA jika tersedia: jenis, lokasi, waktu kejadian, dan sumber informasi. |
| Ikhtisar peta | Ringkasan lokasi bencana, jaringan jalan, fasilitas publik, dan titik laporan kondisi jalan. |
| Laporan jalan terbaru | Nama petugas pelapor, lokasi, kategori gangguan, waktu laporan, dan status. |
| Ringkasan infrastruktur | Jumlah fasilitas kesehatan, pos pemadam kebakaran, dan fasilitas SAR jika tersedia. |

#### Interaksi

- Statistik dapat diklik untuk membuka halaman relevan, misalnya laporan ke GeoTrust atau fasilitas ke Infrastructure.
- Kejadian dapat dipilih untuk melihat detailnya pada konteks peta.
- Laporan dapat dipilih untuk membuka detail laporan pada GeoTrust.
- Peta ringkasan dapat diklik untuk membuka Disaster Map.

#### Aturan

- Statistik dihitung dari data yang tersedia; jangan menampilkan angka simulasi sebagai data aktual.
- Bila menggunakan dataset demo, beri label simulasi dengan jelas.
- Jika data sumber tidak tersedia, tampilkan state kosong/error dan waktu pembaruan bila dapat diketahui.

### 2. Disaster Map

**Route:** `/map`  
**Prioritas:** P0 — target Hari 1  
**Status:** Planned

#### Tujuan

Menampilkan informasi geografis penting dalam satu peta interaktif.

#### Komponen dan konten

| Komponen | Kebutuhan |
|---|---|
| Peta interaktif | Direncanakan menggunakan Leaflet/React Leaflet dan OpenStreetMap sebagai basemap, dengan dukungan zoom dan pan. |
| Layer peta | Hazard Events, Road Network, Public Infrastructure, dan Road Condition Reports. |
| Filter | Jenis kejadian, kategori fasilitas, kondisi jalan, dan status laporan. |
| Legenda | Penjelasan visual untuk setiap jenis marker dan layer. |
| Detail objek | Nama, kategori, lokasi, koordinat, waktu data jika tersedia, dan sumber data. |

#### Interaksi

- Mengaktifkan atau menonaktifkan layer.
- Memfilter data berdasarkan kategori.
- Memilih marker untuk membuka popup atau detail.
- Mengarahkan pengguna ke GeoRoute dengan lokasi terpilih jika memungkinkan.

#### Aturan

- Batasi query Overpass pada area studi yang telah ditentukan.
- Berikan atribusi OpenStreetMap sesuai ketentuan layanan yang dipakai.
- Jangan menganggap kejadian bencana sebagai bukti jalan di sekitarnya rusak.
- Bedakan laporan yang belum diverifikasi dari penutupan terverifikasi.

### 3. GeoRoute / Emergency Routing

**Route:** `/georoute`  
**Prioritas:** P0 — target Hari 2  
**Status:** Planned

#### Tujuan

Membantu petugas menentukan rute menuju lokasi bencana atau fasilitas tujuan dan meninjau alternatif ketika jalur utama memiliki gangguan yang dilaporkan.

#### Komponen dan konten

| Bagian | Kebutuhan |
|---|---|
| Panel input rute | Input titik awal dan tujuan, pemilihan lokasi dari peta, pemilihan fasilitas tujuan jika tersedia, dan tombol hitung rute. |
| Visualisasi rute | Menampilkan rute utama dan alternatif yang benar-benar dikembalikan layanan; gunakan gaya visual berbeda dan tampilkan lokasi laporan gangguan. |
| Informasi rute | Jarak, estimasi durasi, status rute, kondisi jalan yang diketahui, sumber, dan waktu pembaruan data. |
| Rekomendasi alternatif | Perbandingan jarak dan durasi, segmen yang dihindari, dan alasan rekomendasi. |
| Peringatan | Laporan jalan tertutup/rusak, kondisi belum diketahui, kegagalan routing, atau data yang sudah lama. |

#### Interaksi

- Memilih titik awal dan tujuan, termasuk melalui peta.
- Meminta kalkulasi rute.
- Membandingkan rute utama dan alternatif yang tersedia.
- Melihat detail segmen jalan.
- Kembali ke Disaster Map.

#### Aturan keselamatan dan kebenaran data

- Hanya laporan **Verified** yang boleh menjadi dasar penghindaran otomatis.
- Laporan baru atau belum diperiksa hanya menjadi peringatan.
- Kedekatan dengan titik bencana bukan bukti jalan rusak.
- Jangan menyebut rute 100% aman.
- Jangan membuat geometri rute palsu ketika API gagal; sampaikan kegagalan secara jelas.
- Jika layanan tidak mengembalikan alternatif, jelaskan bahwa alternatif tidak tersedia.

### 4. GeoTrust Reports

**Route:** `/geotrust`  
**Prioritas:** P0 — target Hari 2  
**Status:** Planned

#### Tujuan

Menjadi pusat pengelolaan laporan kondisi jalan dari petugas lapangan, termasuk pemeriksaan dan pembaruan status laporan.

#### Formulir laporan

| Field | Ketentuan |
|---|---|
| Nama petugas pelapor | Wajib diisi. |
| Nama instansi atau tim | Wajib diisi. |
| Kategori kondisi jalan | Wajib dipilih. |
| Nama jalan atau lokasi | Diisi sesuai informasi lokasi yang tersedia. |
| Titik koordinat | Lokasi wajib tersedia; koordinat manual, jika digunakan, harus valid. |
| Deskripsi kondisi jalan | Wajib diisi. |
| Waktu pelaporan | Wajib direkam/ditampilkan. |
| Foto dokumentasi | Opsional. Kebijakan penyimpanan dan akses belum ditetapkan. |

Kategori laporan:

- Normal.
- Damaged Road.
- Road Blocked.
- Restricted Access.
- Potential Landslide Obstruction.

Tindakan formulir: **Submit Report** dan **Reset Form**. Setelah berhasil dikirim, laporan baru masuk dengan status awal New dan belum dianggap terverifikasi.

#### Daftar laporan terbaru

Tampilkan nama petugas, instansi, lokasi jalan, kategori kondisi, waktu pelaporan, dan status laporan. Urutkan dari yang terbaru.

Bagian **New Reports** harus mudah dikenali:

- Laporan terbaru ditempatkan paling atas.
- Gunakan badge/label `NEW`, bukan hanya warna.
- Tampilkan waktu laporan dan jumlah laporan baru.
- Laporan baru dapat dibuka untuk melihat detail.

#### Detail laporan

Saat laporan dipilih, tampilkan identitas petugas, instansi, lokasi, koordinat, kategori, deskripsi lengkap, foto jika ada, waktu pelaporan, dan status.

#### Status dan alur pemeriksaan

| Status | Makna |
|---|---|
| New | Laporan baru masuk dan belum diperiksa. |
| Reviewed | Laporan sedang atau sudah ditinjau. |
| Verified | Laporan telah dikonfirmasi. |
| Rejected | Laporan ditolak. |
| Expired | Laporan melewati masa berlaku. |

Pembaruan status dilakukan dalam konteks GeoTrust; tidak dibuat halaman Verification Center terpisah. Hanya status **Verified** dapat menjadi dasar penghindaran jalan otomatis. Status lainnya bukan bukti penutupan.

### 5. Infrastructure

**Route:** `/infrastructure`  
**Prioritas:** P1 — target Hari 3  
**Status:** Planned

#### Tujuan

Menampilkan fasilitas publik yang dapat mendukung penanganan bencana.

#### Konten

Kategori fasilitas yang direncanakan:

- Rumah sakit.
- Puskesmas.
- Pos pemadam kebakaran.
- Fasilitas SAR jika tersedia.

Daftar fasilitas menampilkan nama, kategori, lokasi, koordinat jika tersedia, dan sumber data.

#### Peta dan interaksi

- Menampilkan marker fasilitas dan popup detail.
- Mencari fasilitas.
- Memfilter berdasarkan kategori.
- Membuka detail fasilitas.
- Memilih fasilitas sebagai tujuan di GeoRoute jika integrasi halaman memungkinkan.

#### Aturan

- Data dapat berasal dari OpenStreetMap melalui Overpass jika integrasi tersedia.
- Jangan membuat fasilitas fiktif seolah-olah data aktual.
- Tampilkan sumber dan waktu data jika tersedia.

### 6. Settings

**Route:** `/settings`  
**Prioritas:** P2 — target Hari 3 jika waktu memungkinkan  
**Status:** Planned

#### Tujuan dan konten

Menyediakan pengaturan dasar aplikasi:

- Informasi profil pengguna.
- Pengaturan akun jika autentikasi tersedia.
- Pengaturan area studi.
- Informasi sumber data.
- Informasi versi aplikasi.

Untuk MVP, halaman ini dapat dibuat sederhana dan bukan prioritas utama. Jangan menampilkan pengaturan akun yang tidak didukung autentikasi.

## Komponen Global

Seluruh komponen di bawah berstatus Planned.

| Komponen | Fungsi | Halaman penggunaan |
|---|---|---|
| Top Navigation Bar | Navigasi horizontal Dashboard, Disaster Map, GeoRoute, GeoTrust, Infrastructure, serta akses Settings, laporan, dan profil. Menu berubah menjadi navigasi ringkas pada layar tablet dan mobile. | Semua halaman operasional |
| Page Header | Judul halaman dan konteks ringkas. | Semua halaman |
| Summary Statistic Card | Menampilkan metrik yang bersumber dari data tersedia. | Dashboard |
| Map Component | Basemap, kontrol peta, dan layer geografis. | Dashboard, Disaster Map, GeoRoute, Infrastructure |
| Map Marker | Menandai kejadian, fasilitas, laporan, atau titik rute. | Halaman yang memakai peta |
| Map Legend | Menjelaskan simbol dan warna layer. | Disaster Map, GeoRoute, dan peta terkait |
| Filter Component | Memilih kategori/status data yang ditampilkan. | Disaster Map, Infrastructure, GeoTrust |
| Status Badge | Menampilkan status laporan secara tekstual dan visual. | Dashboard, GeoTrust, Disaster Map |
| Report Card | Ringkasan laporan dan akses ke detailnya. | Dashboard, GeoTrust |
| Detail Drawer | Detail objek/laporan tanpa berpindah konteks jika memungkinkan. | Disaster Map, GeoRoute, GeoTrust, Infrastructure |
| Loading State | Menandakan data sedang dimuat. | Semua halaman berbasis data |
| Empty State | Menjelaskan bahwa belum ada data untuk ditampilkan. | Dashboard, Disaster Map, GeoRoute, GeoTrust, Infrastructure |
| Error State | Menjelaskan kegagalan sumber atau permintaan dan tindakan yang dapat dilakukan. | Semua halaman berbasis data |
| Confirmation Dialog | Meminta konfirmasi untuk tindakan yang mengubah atau menghapus data. | GeoTrust dan tindakan yang memerlukan konfirmasi |

## Struktur Navigasi

Gunakan navbar horizontal berikut tanpa menambahkan halaman Hazard Monitor atau Verification Center.

```text
Dashboard       /dashboard
Disaster Map    /map
GeoRoute        /georoute
GeoTrust        /geotrust
Infrastructure  /infrastructure
Settings        /settings
```

Navbar digunakan secara konsisten pada seluruh halaman operasional, menandai rute aktif, dan beralih ke menu ringkas pada tablet/mobile. Akses laporan dan Settings tersedia pada area aksi navbar; profil menampilkan pengguna aktif dan aksi logout. Tidak ada panel navigasi sidebar persisten. Sebelum navigasi operasional, alur publik adalah `/` → `/login` → `/dashboard`. Landing page tidak menautkan pengguna tanpa sesi langsung ke halaman operasional. Informasi kejadian bencana disajikan melalui Dashboard dan Disaster Map. Laporan serta pemeriksaannya dikelola melalui GeoTrust.

## Alur Data Antarhalaman

### Alur data

```mermaid
flowchart TD
  MAGMA[MAGMA API<br/>kejadian geologi]
  OSM[OpenStreetMap / Overpass<br/>jalan dan fasilitas]
  Dashboard[Dashboard<br/>/dashboard]
  Map[Disaster Map<br/>/map]
  Trust[GeoTrust Reports<br/>/geotrust]
  Review[Peninjauan laporan<br/>di dalam GeoTrust]
  Route[GeoRoute<br/>/georoute]
  Infra[Infrastructure<br/>/infrastructure]

  MAGMA --> Dashboard
  MAGMA --> Map
  OSM --> Dashboard
  OSM --> Map
  OSM --> Infra
  Trust -->|laporan baru dan status| Dashboard
  Trust -->|titik laporan| Map
  Trust --> Review
  Review -->|hanya laporan Verified| Route
  Map -->|lokasi terpilih| Route
  Infra -->|fasilitas terpilih| Route
  Route -->|hasil dan ringkasan| Dashboard
```

### Alur navigasi

```mermaid
flowchart LR
  Dashboard["Dashboard<br/>/dashboard"]
  Map["Disaster Map<br/>/map"]
  Route["GeoRoute<br/>/georoute"]
  Trust["GeoTrust Reports<br/>/geotrust"]
  Infra["Infrastructure<br/>/infrastructure"]
  Settings["Settings<br/>/settings"]

  Dashboard <--> Map
  Dashboard <--> Trust
  Dashboard <--> Infra
  Map --> Route
  Trust --> Route
  Infra --> Route
  Dashboard --> Settings
  Map --> Settings
  Route --> Settings
  Trust --> Settings
  Infra --> Settings
```

Panah menunjukkan navigasi atau pemindahan konteks yang direncanakan. Navigasi aktual hanya boleh tersedia jika alur dan data tujuan didukung.

## Pembagian Tanggung Jawab Tim

| Anggota | Tanggung jawab utama | Kolaborasi |
|---|---|---|
| **MELPI — Frontend Developer & UI/UX** | Dashboard, UI Disaster Map, GeoRoute, GeoTrust Reports, Infrastructure, Settings, komponen global, desain responsif, dan integrasi frontend. | Menyepakati kontrak API dengan Adnan dan berkoordinasi dengan Yuli mengenai simbol, status, serta alur peta. |
| **ADNAN — Backend Developer** | Integrasi MAGMA, Overpass, dan OpenRouteService; pengembangan API; database jika digunakan; API laporan; validasi data; dan integrasi backend. | Menyediakan bentuk data dan status yang konsisten bagi frontend; menyelaraskan aturan data spasial/verifikasi dengan Yuli. |
| **YULI — GIS & Logika Sistem** | Analisis spasial, pemrosesan data geografis, GeoJSON, logika kondisi jalan, status/verifikasi laporan, logika rute alternatif dan penghindaran, serta pengujian GIS. | Menetapkan aturan domain bersama Adnan dan memvalidasi penyajian hasil pada peta bersama Melpi. |

## Linimasa Pengembangan Tiga Hari

Jadwal ini adalah target perencanaan, bukan pernyataan bahwa deliverable sudah tersedia.

| Hari | Fokus | MELPI | ADNAN | YULI | Target akhir |
|---|---|---|---|---|---|
| **Hari 1 — Fondasi** | Kerangka aplikasi, dashboard, dan sumber data awal. | Dashboard, navbar, kerangka Disaster Map, komponen UI global. | Setup backend, integrasi MAGMA dan Overpass jika endpoint tersedia, endpoint data. | Area studi, struktur data geospasial, GeoJSON, dasar analisis spasial. | Dashboard dan peta dasar dapat menampilkan data yang tersedia; data demo harus diberi label. |
| **Hari 2 — Fitur Inti** | Routing dan alur laporan. | UI GeoRoute, GeoTrust Reports, formulir, New Report Highlight, detail laporan. | Integrasi OpenRouteService, API laporan, database jika dipilih, integrasi API ke frontend. | Analisis spasial, logika status laporan, aturan laporan terverifikasi, logika rute alternatif. | Pengguna dapat meminta rute dan mengirim laporan; laporan terbaru terlihat dengan status yang jelas. |
| **Hari 3 — Integrasi dan Finalisasi** | Stabilitas, pengujian, dan demo. | UI Infrastructure, integrasi halaman, responsivitas, perbaikan bug UI. | Pengujian API, penanganan error, integrasi akhir, konfigurasi environment. | Pengujian GIS, rute, logika laporan, dan dukungan end-to-end. | Semua anggota menguji alur demo, memperbaiki bug kritis, melengkapi dokumentasi, dan menyiapkan presentasi. |

## Prioritas Pengembangan Halaman

| Prioritas | Halaman | Target |
|---|---|---|
| P0 | Dashboard | Hari 1 |
| P0 | Disaster Map | Hari 1 |
| P0 | GeoRoute | Hari 2 |
| P0 | GeoTrust Reports | Hari 2 |
| P1 | Infrastructure | Hari 3 |
| P2 | Settings | Hari 3 jika waktu memungkinkan |

## Ketergantungan dan Keputusan yang Perlu Diselaraskan

1. **Status laporan:** Dokumen [arsitektur](arsitektur.md) saat ini menyebut `Pending`, `Needs Confirmation`, `Verified`, `Rejected`, dan `Expired`, sedangkan spesifikasi halaman GeoTrust ini menggunakan `New`, `Reviewed`, `Verified`, `Rejected`, dan `Expired`. Tim harus menyepakati satu enum domain dan pemetaan UI sebelum implementasi. Dalam dokumen halaman ini, istilah status GeoTrust mengikuti spesifikasi halaman.
2. **Halaman Infrastructure:** Rute `/infrastructure` diminta dalam spesifikasi produk tetapi belum tercermin sebagai direktori halaman pada scaffold. Tambahkan atau sesuaikan struktur hanya saat implementasi disetujui.
3. **Peran verifikasi:** Pemeriksaan laporan dilakukan di `/geotrust`; autentikasi dan izin reviewer belum ditetapkan.
4. **Sumber data:** Endpoint MAGMA, cakupan Overpass, ketersediaan routing alternatif, dan masukan penghindaran perlu diverifikasi sebelum menjanjikan fungsi tertentu.
5. **Status penerapan:** Seluruh fitur di dokumen ini berstatus Planned sampai tersedia implementasi dan pengujian yang membuktikannya.
