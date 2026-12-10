# Panduan Pengembangan

Dokumen ini merangkum struktur scaffold, alur kerja tim, panduan setup, dan ide pengembangan lanjutan GEOCHAIN. Repository saat ini belum memiliki aplikasi yang dapat dijalankan.

## Struktur Repository

Direktori berikut tersedia dalam scaffold. Subdirektorinya masih kosong; keterangan menjelaskan kegunaan yang direncanakan, bukan implementasi yang sudah ada.

```text
geochain_magmaapi/
├── README.md
├── docs/                           # Dokumentasi proyek
├── public/                         # Aset statis yang direncanakan
├── src/
│   ├── app/                        # Rute dan layout Next.js yang direncanakan
│   │   ├── api/
│   │   │   ├── magma/              # Handler MAGMA yang direncanakan
│   │   │   ├── osm/                # Handler OSM/Overpass yang direncanakan
│   │   │   ├── reports/            # Handler laporan jalan yang direncanakan
│   │   │   ├── routing/            # Handler routing yang direncanakan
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
