# Tim dan Linimasa Pengembangan

Pembagian berikut diusulkan untuk tim yang terdiri dari tiga orang. Setiap alur kerja memiliki penanggung jawab utama; kolaborasi lintas anggota dicantumkan untuk mengurangi pekerjaan yang tumpang tindih.

## Tanggung Jawab Tim

| Anggota | Tanggung jawab utama | Kolaborasi |
|---|---|---|
| **MELPI — Frontend Developer & UI/UX** | Desain UI, layout, navigasi, halaman responsif, tampilan peta, antarmuka GeoRoute/GeoTrust/peninjauan, dan pengujian UI. | Mengintegrasikan kontrak API dari Adnan; menyelaraskan data peta dan makna status dengan Yuli. |
| **ADNAN — Backend Developer** | Lapisan API/layanan, integrasi MAGMA/Overpass/ORS, validasi request/response, endpoint laporan, penyimpanan jika dipilih, pengelolaan secret, error, dan caching. | Menyediakan kontrak API bertipe untuk Melpi; meminta Yuli menetapkan masukan spasial dan aturan verifikasi sebelum implementasi. |
| **YULI — GIS, Analisis Spasial & Logika Sistem** | Penentuan area studi, format data geografis, aturan analisis spasial, alur verifikasi laporan, logika penghindaran penutupan, serta peninjauan hasil rute. | Menyampaikan kebutuhan kepada Adnan untuk implementasi API/layanan; memvalidasi peta dan alur kerja bersama Melpi. |

**Kontrak bersama:** Yuli bertanggung jawab atas makna domain untuk paparan spasial dan verifikasi laporan; Adnan bertanggung jawab atas implementasi sisi server dan kontrak API; Melpi bertanggung jawab atas penyajian status dan penjelasan kepada pengguna. Ketiganya meninjau tipe bersama sebelum integrasi.

## Linimasa Tiga Hari

Jadwal ini merupakan usulan untuk hackathon. Repository saat ini belum berisi kode aplikasi yang dapat dijalankan.

| Hari | Fokus | MELPI | ADNAN | YULI | Hasil utama |
|---|---|---|---|---|---|
| **Hari 1** | Fondasi dan integrasi awal | Menentukan arah UI, kerangka navigasi, tampilan awal dashboard, dan kerangka komponen peta. | Menyiapkan konfigurasi proyek serta menyelidiki/mengimplementasikan integrasi data pertama yang telah dikonfirmasi. | Memilih area studi, menentukan bentuk data geografis, memeriksa data jalan/fasilitas, dan menetapkan aturan spasial awal. | Scaffold dapat dijalankan dan fondasi peta/dashboard tersedia; data bersumber jika akses penyedia tersedia, atau data demo diberi label dengan jelas. |
| **Hari 2** | Fitur inti dan logika sistem | Membuat GeoRoute, pengiriman laporan, daftar laporan, dan antarmuka verifikasi berdasarkan kontrak yang disepakati. | Mengimplementasikan layanan routing dan laporan, validasi, penanganan error, serta penyimpanan jika sudah dikonfigurasi. | Menetapkan transisi status verifikasi dan aturan penghindaran penutupan; menguji asumsi spasial dan hasil rute. | Permintaan rute dan alur laporan terhubung end-to-end; rute alternatif ditampilkan hanya jika layanan dan data mendukung. |
| **Hari 3** | Integrasi, pengujian, dan finalisasi | Menyelesaikan responsivitas, integrasi halaman, dan perbaikan bug antarmuka. | Memverifikasi konfigurasi API, perlindungan secret, validasi respons, dan penanganan error penyedia. | Menguji verifikasi, kedaluwarsa, logika spasial, dan skenario jalan terblokir; membantu validasi end-to-end. | Alur inti siap didemonstrasikan, keterbatasan terdokumentasi, dan tidak ada masalah kritis yang menghambat demo. |

Pada Hari 3, semua anggota ikut menguji end-to-end, menyiapkan demo, dan memperbarui dokumentasi. Jangan menyatakan hasil pekerjaan selesai sebelum diuji.
