# GEOCHAIN

**Geological Hazard & Community Infrastructure Impact Intelligence**

> **Dari Intelijen Bencana Menuju Aksi Tanggap Darurat.**

GEOCHAIN direncanakan sebagai platform pendukung keputusan berbasis GIS untuk membantu tim tanggap darurat menilai akses menuju lokasi bencana dan mempertimbangkan rute alternatif ketika terdapat laporan gangguan jalan yang telah diverifikasi.

> **Status proyek:** Saat ini repository baru berisi scaffold. Isinya adalah README ini dan direktori proyek yang masih kosong. Source code aplikasi, manifest dependency, konfigurasi runtime, integrasi API, database, dan pengujian belum diimplementasikan atau diverifikasi. Fitur dan teknologi yang dijelaskan di bawah merupakan rencana, bukan klaim bahwa aplikasi sudah berfungsi.

## Daftar Isi

- [Gambaran Umum Proyek](#gambaran-umum-proyek)
- [Permasalahan dan Tujuan](#permasalahan-dan-tujuan)
- [Arsitektur Sistem](#arsitektur-sistem)
- [Fitur yang Direncanakan](#fitur-yang-direncanakan)
- [Teknologi](#teknologi)
- [Struktur Repository](#struktur-repository)
- [Tanggung Jawab Tim](#tanggung-jawab-tim)
- [Linimasa Pengembangan Tiga Hari](#linimasa-pengembangan-tiga-hari)
- [Alur Kerja Pengembangan](#alur-kerja-pengembangan)
- [Instalasi dan Konfigurasi](#instalasi-dan-konfigurasi)
- [Batasan Sistem](#batasan-sistem)
- [Pengembangan Selanjutnya](#pengembangan-selanjutnya)
- [Status Saat Ini dan Informasi yang Belum Tersedia](#status-saat-ini-dan-informasi-yang-belum-tersedia)

## Gambaran Umum Proyek

GEOCHAIN dirancang untuk menyatukan informasi kejadian geologi, peta jalan dan fasilitas publik, laporan kondisi jalan dari masyarakat, serta hasil perutean dalam satu tampilan operasional. Target penggunanya mencakup:

- BNPB dan BPBD.
- Pemadam kebakaran dan tim penyelamat.
- Tim Search and Rescue (SAR).
- Ambulans dan layanan medis darurat.
- Organisasi lain yang berwenang dalam penanganan bencana.

Tujuannya adalah mendukung pengambilan keputusan petugas terkait akses dan pilihan rute. GEOCHAIN merupakan alat pendukung keputusan; sistem ini tidak menggantikan arahan resmi maupun penilaian langsung di lapangan.

## Permasalahan dan Tujuan

Informasi bencana dan kondisi akses jalan dapat tersebar di berbagai sumber. Jalan dapat terganggu saat terjadi bencana geologi, sedangkan laporan masyarakat mungkin belum lengkap atau belum diverifikasi. Petugas memerlukan cara untuk melihat informasi yang tersedia secara terpadu dan membedakan kondisi terkonfirmasi, peringatan, serta kondisi yang belum diketahui.

Tujuan yang direncanakan:

1. Menampilkan informasi kejadian geologi dari sumber resmi jika tersedia.
2. Memetakan jalan dan fasilitas publik yang relevan di area studi terpilih.
3. Menerima laporan kondisi jalan dan menampilkan status verifikasinya.
4. Meminta rute dan rute alternatif dari penyedia layanan perutean.
5. Menggunakan hanya penutupan jalan terverifikasi sebagai dasar penghindaran otomatis, jika didukung layanan.
6. Menjelaskan sumber dan kebaruan data serta dasar rekomendasi rute.

## Arsitektur Sistem

Diagram berikut menggambarkan **arsitektur yang diusulkan**, bukan komponen yang saat ini sudah diterapkan atau digunakan. Detail integrasi perlu dikonfirmasi selama pengembangan berdasarkan isi repository dan penyedia layanan yang dipilih.

```mermaid
flowchart LR
  User[Petugas tanggap darurat]
  UI[Lapisan presentasi<br/>Next.js, React, TypeScript, Tailwind CSS]
  Map[Lapisan peta<br/>Leaflet / React Leaflet / OpenStreetMap]
  API[Lapisan Backend API<br/>Next.js Route Handlers, jika dipilih]
  Spatial[Analisis spasial<br/>Turf.js, jika dipilih]
  MAGMA[MAGMA Indonesia]
  OSM[Overpass API / OpenStreetMap]
  ORS[OpenRouteService]
  DB[Supabase PostgreSQL<br/>opsional dan belum dikonfigurasi]

  User --> UI
  UI --> Map
  UI --> API
  API --> MAGMA
  API --> OSM
  API --> ORS
  API --> Spatial
  API -. penyimpanan opsional .-> DB
  MAGMA --> API
  OSM --> API
  ORS --> API
  API --> UI
```

### Alur Data yang Direncanakan

1. Backend meminta informasi kejadian geologi dari MAGMA jika endpoint yang sesuai telah dikonfirmasi dan tersedia.
2. Backend meminta data jalan dan fasilitas dalam batas area yang wajar dari OpenStreetMap/Overpass, dengan memperhatikan kebijakan dan ketersediaan layanan.
3. Aplikasi menampilkan data beserta sumbernya pada peta interaktif.
4. Pengguna memilih titik awal dan tujuan.
5. Backend meminta hasil rute dari layanan perutean yang dipilih.
6. Sistem memeriksa laporan kondisi jalan yang relevan beserta status verifikasinya.
7. Jika didukung layanan, informasi penutupan jalan yang telah diverifikasi dapat digunakan untuk meminta rute alternatif.
8. Antarmuka menampilkan geometri rute, jarak, durasi, sumber, kebaruan data, dan penjelasan.

Kedekatan geografis terhadap suatu kejadian bukan bukti bahwa jalan rusak atau tidak dapat dilalui. Jika kedekatan spasial ditampilkan, hasilnya harus disebut sebagai potensi paparan atau perkiraan, bukan sebagai kondisi jalan yang telah terkonfirmasi.

## Fitur yang Direncanakan

Semua fitur di bawah berstatus **Direncanakan**; belum ada yang diimplementasikan dalam scaffold repository saat ini.

| Fitur | Kemampuan yang dituju | Status |
|---|---|---|
| Hazard Monitor | Menampilkan kejadian geologi, waktu, kategori, dan atribusi sumber dari sumber data yang terverifikasi. | Direncanakan |
| Peta GIS Interaktif | Menampilkan penanda kejadian, jalan, fasilitas, dan laporan pada peta interaktif. | Direncanakan |
| GeoRoute | Meminta rute utama dan alternatif serta menampilkan detail dan peringatannya. | Direncanakan |
| GeoTrust | Mengirim laporan tentang jalan tertutup, kerusakan, hambatan akses, dan gangguan lainnya. | Direncanakan |
| Verifikasi Laporan | Meninjau laporan dengan status Pending, Needs Confirmation, Verified, Rejected, atau Expired. | Direncanakan |
| Dashboard Tanggap Darurat | Merangkum kejadian, fasilitas, laporan, status verifikasi, dan aktivitas perutean yang tersedia. | Direncanakan |

Laporan yang belum diverifikasi harus tetap ditampilkan sebagai peringatan dan tidak boleh otomatis dianggap sebagai penutupan terkonfirmasi. Penutupan terverifikasi hanya dapat dipertimbangkan sebagai dasar penghindaran rute jika penyedia layanan mendukung masukan yang diperlukan.

## Teknologi

Tabel berikut mencerminkan teknologi yang diusulkan untuk proyek. **Belum ada dependency atau integrasi yang tersedia**, sehingga seluruh entri ditandai sesuai status sebenarnya.

| Teknologi | Tujuan penggunaan | Status implementasi |
|---|---|---|
| Next.js | Aplikasi web dan, jika dipilih, API sisi server. | Direncanakan; manifest package dan source code belum ada |
| React | Antarmuka pengguna. | Direncanakan; manifest package dan source code belum ada |
| TypeScript | Tipe aplikasi dan domain. | Direncanakan; konfigurasi TypeScript dan source code belum ada |
| Tailwind CSS | Gaya dan tata letak responsif. | Direncanakan; konfigurasi atau manifest dependency belum ada |
| shadcn/ui | Komponen antarmuka yang dapat digunakan kembali, jika dipilih. | Direncanakan; belum dipasang |
| Leaflet / React Leaflet | Peta interaktif. | Direncanakan; belum dipasang |
| OpenStreetMap | Tile peta dan sumber data geografis. | Direncanakan; belum terintegrasi |
| Overpass API | Query terbatas untuk jalan dan fasilitas OSM. | Direncanakan; belum terintegrasi |
| MAGMA API | Informasi kejadian geologi, setelah endpoint diverifikasi. | Direncanakan; detail endpoint dan akses belum dikonfirmasi |
| OpenRouteService API | Permintaan rute dan rute alternatif. | Direncanakan; belum terintegrasi |
| Turf.js | Perhitungan spasial. | Direncanakan; belum dipasang |
| Supabase PostgreSQL | Penyimpanan laporan dan verifikasi secara opsional. | Direncanakan/opsional; belum dikonfigurasi |
| Zod | Validasi runtime untuk data eksternal dan data yang dikirim pengguna. | Direncanakan; belum dipasang |
| Recharts | Grafik dashboard, jika diperlukan. | Direncanakan; belum dipasang |
| Lucide React | Ikon antarmuka. | Direncanakan; belum dipasang |

## Struktur Repository

Direktori berikut tersedia dalam scaffold saat ini. Semuanya masih kosong; keterangan menjelaskan kegunaan yang direncanakan, bukan implementasi yang sudah ada.

```text
geochain_magmaapi/
├── README.md
├── public/                         # Aset statis yang direncanakan
├── src/
│   ├── app/                        # Rute dan layout Next.js yang direncanakan
│   │   ├── api/
│   │   │   ├── magma/              # Handler MAGMA yang direncanakan
│   │   │   ├── osm/                # Handler OSM/Overpass yang direncanakan
│   │   │   ├── reports/            # Handler laporan jalan yang direncanakan
│   │   │   ├── routing/            # Handler perutean yang direncanakan
│   │   │   └── verification/       # Handler verifikasi yang direncanakan
│   │   ├── dashboard/              # Halaman dashboard yang direncanakan
│   │   ├── georoute/               # Halaman perencanaan rute yang direncanakan
│   │   ├── geotrust/
│   │   │   └── report/             # Halaman pengiriman laporan yang direncanakan
│   │   ├── hazards/                # Halaman daftar/detail bahaya yang direncanakan
│   │   ├── map/                    # Halaman peta yang direncanakan
│   │   ├── settings/               # Halaman pengaturan yang direncanakan
│   │   └── verification/           # Halaman peninjauan yang direncanakan
│   ├── components/
│   │   ├── dashboard/              # Komponen dashboard yang direncanakan
│   │   ├── georoute/               # Komponen rute yang direncanakan
│   │   ├── geotrust/               # Komponen laporan yang direncanakan
│   │   ├── hazards/                # Komponen informasi bahaya yang direncanakan
│   │   ├── layout/                 # Layout dan navigasi bersama yang direncanakan
│   │   ├── map/                    # Komponen peta yang direncanakan
│   │   └── ui/                     # Komponen antarmuka umum yang direncanakan
│   ├── config/                     # Konfigurasi aplikasi yang direncanakan
│   ├── constants/                  # Konstanta bersama yang direncanakan
│   ├── hooks/                      # React hooks yang direncanakan
│   ├── lib/
│   │   ├── database/               # Client/helper database yang direncanakan
│   │   ├── geo/                    # Utilitas geospasial yang direncanakan
│   │   ├── utils/                  # Utilitas umum yang direncanakan
│   │   └── validation/             # Schema dan validasi yang direncanakan
│   ├── services/                   # Layanan API eksternal/bisnis yang direncanakan
│   └── types/                      # Tipe TypeScript bersama yang direncanakan
└── tests/
    ├── e2e/                        # Pengujian end-to-end yang direncanakan
    ├── integration/                # Pengujian integrasi yang direncanakan
    └── unit/                       # Pengujian unit yang direncanakan
```

Saat ini belum tersedia `package.json`, konfigurasi TypeScript, contoh environment, entry point aplikasi, maupun konfigurasi pengujian.

## Tanggung Jawab Tim

Pembagian berikut diusulkan untuk tim yang terdiri dari tiga orang. Setiap alur kerja memiliki penanggung jawab utama; kolaborasi lintas anggota dicantumkan untuk mengurangi pekerjaan yang tumpang tindih.

| Anggota | Tanggung jawab utama | Kolaborasi |
|---|---|---|
| **MELPI — Frontend Developer & UI/UX** | Desain UI, layout, navigasi, halaman responsif, tampilan peta, antarmuka GeoRoute/GeoTrust/peninjauan, dan pengujian UI. | Mengintegrasikan kontrak API dari Adnan; menyelaraskan data peta dan makna status dengan Yuli. |
| **ADNAN — Backend Developer** | Lapisan API/layanan, integrasi MAGMA/Overpass/ORS, validasi request/response, endpoint laporan, penyimpanan jika dipilih, pengelolaan secret, error, dan caching. | Menyediakan kontrak API bertipe untuk Melpi; meminta Yuli menetapkan masukan spasial dan aturan verifikasi sebelum implementasi. |
| **YULI — GIS, Analisis Spasial & Logika Sistem** | Penentuan area studi, format data geografis, aturan analisis spasial, alur verifikasi laporan, logika penghindaran penutupan, serta peninjauan hasil rute. | Menyampaikan kebutuhan kepada Adnan untuk implementasi API/layanan; memvalidasi peta dan alur kerja bersama Melpi. |

**Kontrak bersama:** Yuli bertanggung jawab atas makna domain untuk paparan spasial dan verifikasi laporan; Adnan bertanggung jawab atas implementasi sisi server dan kontrak API; Melpi bertanggung jawab atas penyajian status dan penjelasan kepada pengguna. Ketiganya meninjau tipe bersama sebelum integrasi.

## Linimasa Pengembangan Tiga Hari

Jadwal ini merupakan usulan untuk hackathon. Repository saat ini belum berisi kode aplikasi yang dapat dijalankan.

| Hari | Fokus | MELPI | ADNAN | YULI | Hasil utama |
|---|---|---|---|---|---|
| **Hari 1** | Fondasi dan integrasi awal | Menentukan arah UI, kerangka navigasi, tampilan awal dashboard, dan kerangka komponen peta. | Menyiapkan konfigurasi proyek serta menyelidiki/mengimplementasikan integrasi data pertama yang telah dikonfirmasi. | Memilih area studi, menentukan bentuk data geografis, memeriksa data jalan/fasilitas, dan menetapkan aturan spasial awal. | Scaffold dapat dijalankan dan fondasi peta/dashboard tersedia; data bersumber jika akses penyedia tersedia, atau data demo diberi label dengan jelas. |
| **Hari 2** | Fitur inti dan logika sistem | Membuat GeoRoute, pengiriman laporan, daftar laporan, dan antarmuka verifikasi berdasarkan kontrak yang disepakati. | Mengimplementasikan layanan routing dan laporan, validasi, penanganan error, serta penyimpanan jika sudah dikonfigurasi. | Menetapkan transisi status verifikasi dan aturan penghindaran penutupan; menguji asumsi spasial dan hasil rute. | Permintaan rute dan alur laporan terhubung end-to-end; rute alternatif ditampilkan hanya jika layanan dan data mendukung. |
| **Hari 3** | Integrasi, pengujian, dan finalisasi | Menyelesaikan responsivitas, integrasi halaman, dan perbaikan bug antarmuka. | Memverifikasi konfigurasi API, perlindungan secret, validasi respons, dan penanganan error penyedia. | Menguji verifikasi, kedaluwarsa, logika spasial, dan skenario jalan terblokir; membantu validasi end-to-end. | Alur inti siap didemonstrasikan, keterbatasan terdokumentasi, dan tidak ada masalah kritis yang menghambat demo. |

Pada Hari 3, semua anggota ikut menguji end-to-end, menyiapkan demo, dan memperbarui dokumentasi. Jangan menyatakan hasil pekerjaan selesai sebelum diuji.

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

## Instalasi dan Konfigurasi

### Kondisi saat ini

Repository belum memiliki `package.json`, lockfile, entry point aplikasi, maupun konfigurasi environment. Karena itu, dependency belum dapat dipasang dan perintah server pengembangan belum dapat diverifikasi. File `.env.example` belum disediakan karena belum ada layanan terimplementasi yang menetapkan variabel apa saja yang diperlukan.

### Setelah scaffold aplikasi dibuat

1. Clone repository menggunakan URL repository tim:

   ```bash
   git clone <repository-url>
   cd geochain_magmaapi
   ```

2. Pasang dependency menggunakan package manager dan lockfile yang disimpan oleh tim.
3. Buat `.env.local` setelah layanan yang terintegrasi dan variabel yang dibutuhkan dikonfirmasi. Jangan pernah meng-commit secret.
4. Jalankan server pengembangan menggunakan script yang didefinisikan di `package.json`.
5. Buka URL lokal yang ditampilkan oleh server pengembangan.

Langkah-langkah tersebut merupakan panduan untuk tahap berikutnya dan belum diuji pada scaffold saat ini.

## Batasan Sistem

- Kejadian geologi atau kedekatan terhadapnya tidak membuktikan bahwa jalan rusak.
- Laporan masyarakat yang belum diverifikasi bukan penutupan resmi dan tidak boleh memicu penghindaran rute secara paksa.
- Kondisi jalan yang belum diketahui harus tetap ditampilkan sebagai unknown/tidak diketahui.
- Rekomendasi rute bergantung pada ketersediaan penyedia layanan serta kualitas dan kebaruan data.
- Estimasi waktu dari penyedia routing bukan jaminan waktu tempuh kendaraan darurat.
- Perilaku penghindaran bergantung pada kemampuan penyedia layanan dan geometri penutupan yang valid.
- GEOCHAIN merupakan sistem pendukung keputusan, bukan pengganti penilaian atau arahan resmi petugas.
- Tidak ada rute yang boleh disebut “100% aman.”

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

## Status Saat Ini dan Informasi yang Belum Tersedia

### Sudah tersedia dan diverifikasi

- Scaffold direktori repository (`src/`, `public/`, dan subdirektori `tests/`).
- README proyek ini.

Belum ada perilaku aplikasi yang diimplementasikan atau diuji.

### Belum diimplementasikan

- Aplikasi Next.js dan route halaman.
- Dependency, konfigurasi TypeScript/Tailwind, dan script.
- Integrasi MAGMA, Overpass, atau OpenRouteService.
- Peta interaktif, routing, pengiriman laporan, verifikasi, dan dashboard.
- Skema database, autentikasi, dan kebijakan akses.
- Pengujian unit, integrasi, atau end-to-end.
- `.env.example` dan konfigurasi deployment.

### Informasi yang perlu dikonfirmasi

- URL repository resmi dan package manager.
- Endpoint MAGMA yang dipilih, format respons, ketersediaan, autentikasi, dan batas penggunaan.
- Paket/limit OpenRouteService serta format request alternatif/penghindaran yang didukung.
- Area studi dan batas query Overpass.
- Apakah Supabase dan autentikasi pengguna akan digunakan; jika ya, peran reviewer dan kebijakan aksesnya.
- Penanganan dan masa penyimpanan foto bukti, jika fitur unggah disertakan.
- Data demo yang boleh digunakan dan cara memberi label padanya.
- Penanggung jawab akhir kontrak API/domain bersama serta ketersediaan jadwal MELPI, ADNAN, dan YULI.
