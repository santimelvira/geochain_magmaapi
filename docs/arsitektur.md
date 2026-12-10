# Arsitektur dan Ruang Lingkup GEOCHAIN

Dokumen ini menjelaskan rancangan arsitektur, fitur yang direncanakan, teknologi yang diusulkan, serta batasan GEOCHAIN. Semua komponen di sini masih berupa rencana dan belum diimplementasikan dalam repository.

## Permasalahan dan Tujuan

Informasi bencana dan kondisi akses jalan dapat tersebar di berbagai sumber. Jalan dapat terganggu saat terjadi bencana geologi, sementara laporan masyarakat mungkin belum lengkap atau belum diverifikasi. Petugas memerlukan cara untuk melihat informasi yang tersedia secara terpadu dan membedakan kondisi terkonfirmasi, peringatan, serta kondisi yang belum diketahui.

Tujuan yang direncanakan:

1. Menampilkan informasi kejadian geologi dari sumber resmi jika tersedia.
2. Memetakan jalan dan fasilitas publik yang relevan di area studi terpilih.
3. Menerima laporan kondisi jalan dan menampilkan status verifikasinya.
4. Meminta rute dan rute alternatif dari penyedia layanan routing.
5. Menggunakan hanya penutupan jalan terverifikasi sebagai dasar penghindaran otomatis, jika didukung layanan.
6. Menjelaskan sumber dan kebaruan data serta dasar rekomendasi rute.

## Diagram Arsitektur

Diagram berikut adalah arsitektur yang diusulkan, bukan gambaran implementasi yang sudah berjalan. Detail integrasi perlu dikonfirmasi berdasarkan penyedia layanan yang dipilih.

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

## Alur Data yang Direncanakan

1. Backend meminta informasi kejadian geologi dari MAGMA jika endpoint yang sesuai telah dikonfirmasi dan tersedia.
2. Backend meminta data jalan dan fasilitas dalam batas area yang wajar dari OpenStreetMap/Overpass, dengan memperhatikan kebijakan dan ketersediaan layanan.
3. Aplikasi menampilkan data beserta sumbernya pada peta interaktif.
4. Pengguna memilih titik awal dan tujuan.
5. Backend meminta hasil rute dari layanan routing yang dipilih.
6. Sistem memeriksa laporan kondisi jalan yang relevan beserta status verifikasinya.
7. Jika didukung layanan, informasi penutupan jalan yang telah diverifikasi dapat digunakan untuk meminta rute alternatif.
8. Antarmuka menampilkan geometri rute, jarak, durasi, sumber, kebaruan data, dan penjelasan.

Kedekatan geografis terhadap suatu kejadian bukan bukti bahwa jalan rusak atau tidak dapat dilalui. Jika kedekatan spasial ditampilkan, hasilnya harus disebut sebagai potensi paparan atau perkiraan, bukan sebagai kondisi jalan yang telah terkonfirmasi.

## Fitur yang Direncanakan

| Fitur | Kemampuan yang dituju | Status |
|---|---|---|
| Hazard Monitor | Menampilkan kejadian geologi, waktu, kategori, dan atribusi sumber dari sumber data yang terverifikasi. | Direncanakan |
| Peta GIS Interaktif | Menampilkan penanda kejadian, jalan, fasilitas, dan laporan pada peta interaktif. | Direncanakan |
| GeoRoute | Meminta rute utama dan alternatif serta menampilkan detail dan peringatannya. | Direncanakan |
| GeoTrust | Mengirim laporan tentang jalan tertutup, kerusakan, hambatan akses, dan gangguan lainnya. | Direncanakan |
| Verifikasi Laporan | Meninjau laporan dengan status Pending, Needs Confirmation, Verified, Rejected, atau Expired. | Direncanakan |
| Dashboard Tanggap Darurat | Merangkum kejadian, fasilitas, laporan, status verifikasi, dan aktivitas routing yang tersedia. | Direncanakan |

Laporan yang belum diverifikasi harus tetap ditampilkan sebagai peringatan dan tidak boleh otomatis dianggap sebagai penutupan terkonfirmasi. Penutupan terverifikasi hanya dapat dipertimbangkan sebagai dasar penghindaran rute jika penyedia layanan mendukung masukan yang diperlukan.

## Teknologi yang Diusulkan

Belum ada dependency atau integrasi yang tersedia. Status pada tabel ini menggambarkan kondisi repository saat dokumentasi dibuat.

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

## Batasan Sistem

- Kejadian geologi atau kedekatan terhadapnya tidak membuktikan bahwa jalan rusak.
- Laporan masyarakat yang belum diverifikasi bukan penutupan resmi dan tidak boleh memicu penghindaran rute secara paksa.
- Kondisi jalan yang belum diketahui harus tetap ditampilkan sebagai unknown/tidak diketahui.
- Rekomendasi rute bergantung pada ketersediaan penyedia layanan serta kualitas dan kebaruan data.
- Estimasi waktu dari penyedia routing bukan jaminan waktu tempuh kendaraan darurat.
- Perilaku penghindaran bergantung pada kemampuan penyedia layanan dan geometri penutupan yang valid.
- GEOCHAIN merupakan sistem pendukung keputusan, bukan pengganti penilaian atau arahan resmi petugas.
- Tidak ada rute yang boleh disebut “100% aman.”
