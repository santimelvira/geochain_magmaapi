# PANDUAN PENGGUNAAN APLIKASI GEOCHAIN
### Panduan Praktis untuk Pengguna Umum

---

## A. Mengenal GEOCHAIN

**GEOCHAIN** adalah aplikasi bantu berbasis peta untuk memantau kejadian bencana geologi, melihat kondisi jalan dari laporan lapangan, menemukan fasilitas layanan darurat terdekat, serta mencari pilihan rute perjalanan saat terjadi bencana.

### Masalah yang Dibantu oleh GEOCHAIN
Saat bencana terjadi—seperti letusan gunung api, gempa bumi, potensi tsunami, atau tanah longsor—informasi sering tersebar di banyak tempat. Petugas di lapangan perlu mengetahui:
- Di mana lokasi kejadian bencana dan wilayah mana yang perlu diwaspadai.
- Jalan mana yang dilaporkan rusak, tertutup material longsor, atau tergenang lahar.
- Rute mana yang dapat dilalui untuk evakuasi warga, pengiriman bantuan, atau perjalanan ambulans.
- Di mana lokasi rumah sakit, puskesmas, pos pemadam kebakaran, atau posko pengungsian terdekat.

### Manfaat Berdasarkan Peran Pengguna
| Peran Pengguna | Manfaat Utama GEOCHAIN |
|---|---|
| **Petugas** *(Petugas Lapangan)* | Melihat informasi bencana terbaru, memantau peta wilayah, mencari rute evakuasi atau pengiriman logistik, melihat fasilitas layanan darurat, dan mengirim laporan kondisi jalan dari lapangan. |
| **Verifikator** *(Verifikator Pusdalops)* | Memiliki seluruh manfaat Petugas, ditambah kemampuan memeriksa dan mengesahkan laporan kondisi jalan serta mengelola pengiriman notifikasi bantuan ke dinas terkait melalui menu **Distribusi Dinas**. |

> **Catatan:** GEOCHAIN adalah alat bantu informasi untuk mendukung pengambilan keputusan. Aplikasi ini bukan pengganti arahan resmi dari PVMBG, BNPB/BPBD, atau petugas berwenang di lapangan.

---

## B. Persiapan Sebelum Menggunakan Aplikasi

1. **Perangkat yang dapat digunakan:** Komputer, laptop, tablet, atau telepon genggam (HP) yang memiliki browser modern (seperti Google Chrome, Microsoft Edge, Safari, atau Firefox).
2. **Koneksi internet:** Diperlukan koneksi internet yang stabil agar peta, data kejadian bencana terbaru, informasi fasilitas, dan perhitungan rute dapat dimuat dengan baik.
3. **Akun pengguna resmi:** Halaman operasional GEOCHAIN hanya dapat dibuka menggunakan akun yang diberikan oleh administrator instansi Anda. Jangan membagikan akun atau kata sandi kepada pihak yang tidak berwenang.
4. **Informasi yang perlu disiapkan sebelum bertugas:**
   - Email instansi dan kata sandi akun Anda.
   - Perkiraan lokasi atau titik tujuan jika ingin mencari rute di **GeoRoute**.
   - Nama jalan, perkiraan lokasi di peta, dan uraian kondisi jalan jika ingin mengirim laporan di **GeoTrust**.

---

## C. Cara Login dan Logout

### Cara Masuk (Login)
1. Buka alamat aplikasi GEOCHAIN di browser Anda.
2. Pada halaman utama, klik tombol **Login** (atau jika Anda langsung membuka halaman operasional, Anda akan diarahkan otomatis ke halaman login).
3. Pada kolom **Email Instansi**, masukkan alamat email yang terdaftar untuk akun Anda.
4. Pada kolom **Kata Sandi**, masukkan kata sandi Anda.
   - Klik tulisan **Tampilkan** di sebelah kanan label kata sandi jika ingin melihat karakter yang diketik, lalu klik **Sembunyikan** untuk menutupnya kembali.
5. Klik tombol **Masuk**.
6. Perhatikan hasil pada layar:
   - **Jika berhasil:** Tombol akan menampilkan tulisan *"Memverifikasi..."* sesaat, lalu Anda langsung diarahkan ke halaman **Dashboard**.
   - **Jika gagal:** Akan muncul kotak pesan berwarna merah yang menjelaskan penyebabnya (misalnya email/kata sandi tidak sesuai atau layanan autentikasi sedang tidak tersedia). Periksa kembali penulisan email dan kata sandi, lalu coba lagi.

> **Catatan:** Jika Anda membuka halaman login dalam keadaan sudah masuk, layar akan menampilkan ringkasan sesi aktif Anda beserta tombol **Buka Dashboard Operasional** dan **Keluar Sesi**.

### Cara Keluar (Logout)
1. Pada layar komputer/laptop, klik tombol **Keluar** di pojok kanan atas bilah navigasi.
2. Pada layar HP atau tablet, ketuk tombol **Menu** di pojok kanan atas, lalu ketuk tombol **Keluar** di bagian bawah daftar menu.
3. Anda akan diarahkan kembali ke halaman login sehingga akun Anda aman dari penggunaan orang lain.

---

## D. Mengenal Dashboard

Setelah masuk, Anda akan melihat halaman **Dashboard** (*Dashboard Operasi Tanggap Darurat*). Halaman ini merangkum kondisi terkini dalam satu layar.

| Bagian di Dashboard | Arti Informasi | Mengapa Penting | Yang Dapat Dilakukan |
|---|---|---|---|
| **Bilah Atas & Pemilih Area Studi** | Menampilkan nama area pemantauan yang dipilih (6 pilihan koridor wilayah Indonesia) serta jumlah kejadian berdasarkan tingkat kewaspadaan (*Extreme*, *Severe*, *Moderate*). | Membantu Anda fokus pada wilayah operasi yang sedang ditangani. | Ganti pilihan area studi pada kotak daftar di kanan atas, atau klik **Muat Ulang** untuk memperbarui data. |
| **Kartu Ringkasan Angka (KPI)** | Menampilkan jumlah **Kejadian Geologi**, **Hambatan Verified**, **Akses Perlu Diperiksa**, dan (khusus **Verifikator**) jumlah **Notifikasi Dinas** yang aktif. | Memberikan gambaran cepat seberapa banyak kejadian dan laporan jalan yang perlu perhatian. | Klik kartu mana saja untuk langsung membuka halaman terkait (daftar kejadian, GeoTrust, atau Distribusi Dinas). |
| **Peta Wilayah** | Menampilkan posisi gunung api, kejadian bencana, fasilitas umum, dan titik laporan jalan di area studi terpilih. | Memudahkan melihat sebaran titik bencana dan laporan jalan dalam satu tampilan. | Klik **Hitung Rute** untuk membuka GeoRoute atau **Peta Penuh** untuk membuka Peta Bencana yang lebih luas. |
| **Ikhtisar Kejadian Terbaru (CAP)** | Daftar kejadian bencana terbaru dengan label tingkat kewaspadaan dan kategori (*Gunung Api*, *Gempa/Tsunami*, *Longsor*). | Membantu memantau kejadian paling baru yang berpotensi memengaruhi wilayah sekitar. | Gunakan tombol filter (*Semua*, *Gunung Api*, *Gempa/Tsunami*, *Longsor*), lalu **klik kartu kejadian mana saja** untuk membuka halaman detail kejadian tersebut. |
| **Laporan Kondisi Jalan Terbaru** | Daftar 5 laporan jalan paling baru dari petugas lapangan lengkap dengan statusnya. Jika ada tanda **Data skenario**, artinya laporan tersebut adalah data contoh/simulasi uji. | Mengetahui gangguan jalan terbaru yang dilaporkan di lapangan. | Klik salah satu laporan untuk membuka halaman **GeoTrust**. |
| **Distribusi Bantuan & Notifikasi Dinas** *(Khusus Verifikator)* | Daftar pengiriman bantuan aktif ke dinas terkait. | Memantau dinas mana yang sudah menerima notifikasi dan ke mana armada diarahkan. | Klik **Rute** untuk melihat rute di GeoRoute, atau **Kelola Distribusi** untuk membuka halaman Distribusi Dinas. |

### Cara Membuka Detail Kejadian dari Dashboard
1. Pada panel **Ikhtisar Kejadian Terbaru (CAP)** di sebelah kanan peta, cari kejadian yang ingin Anda periksa.
2. Klik langsung kartu kejadian tersebut.
3. Anda akan dibawa ke halaman **Detail Kejadian** yang menampilkan:
   - Ringkasan nama gunung api/kejadian, lokasi, status resmi, waktu pembaruan, dan sumber informasi.
   - Peta lokasi kejadian beserta kontrol layer dan legenda (termasuk radius rekomendasi aktivitas jika tersedia dari sumber resmi).
   - Informasi tambahan dari MAGMA (kode gunung api, elevasi puncak, dan keterangan terkait) di bawah peta.
   - Bagian **Jangkauan Abu Vulkanik** (menampilkan informasi pengamatan abu jika tercatat, atau keterangan *"Data jangkauan abu vulkanik belum tersedia"* bila sumber resmi belum menyediakannya).
   - Bagian **Zona Bahaya dan Rekomendasi Kewaspadaan** yang memisahkan informasi sebaran abu, Kawasan Rawan Bencana (KRB), dan radius rekomendasi resmi.
4. Klik **Kembali ke Dashboard** di kanan atas jika ingin kembali.

---

## E. Cara Menggunakan Peta Bencana

Menu **Peta Bencana** menampilkan peta interaktif yang lebih lengkap beserta alat penyaring data.

### Langkah Penggunaan
1. Klik menu **Peta Bencana** pada bilah navigasi atas.
2. Pada pojok kanan atas, pilih **Area studi** yang ingin dipantau.
3. Gunakan panel **Layer peta** di sisi samping untuk mencentang atau menghapus centang informasi yang ingin ditampilkan:
   - **Kejadian geologi** (gunung api, letusan, gempa, potensi tsunami, gerakan tanah).
   - **Fasilitas publik** (rumah sakit, puskesmas/klinik, pos pemadam, sekolah, pos polisi, posko, gudang logistik).
   - **Laporan kondisi jalan** (titik laporan dari GeoTrust).
   - *(Catatan: Layer "Jaringan jalan" saat ini masih bertanda "Planned" dan belum dapat diaktifkan).*
4. Gunakan panel **Filter data** untuk menyaring tampilan berdasarkan provinsi, jenis bencana, kategori fasilitas, jenis gangguan jalan, atau status laporan.
5. **Melihat keterangan titik (marker):** Klik simbol di atas peta untuk membaca informasi nama, kategori, status, sumber data, dan keterangannya.
6. **Memeriksa zona KRB di suatu titik:** Klik langsung area kosong pada peta untuk melihat hasil pemeriksaan lokasi tersebut (wilayah administratif serta informasi KRB jika tersedia).
7. Di bawah peta, Anda dapat membaca kotak **Hasil Evaluasi Data Terfilter** untuk melihat ringkasan jumlah kejadian, kedekatan fasilitas, dan jumlah laporan jalan sesuai filter yang aktif.
8. Selalu periksa kotak keterangan di bagian atas peta untuk melihat sumber data (**MAGMA Indonesia, PVMBG**) dan waktu pembaruan terakhir.

### Perbedaan Empat Informasi Penting di Peta
| Istilah | Arti Sebenarnya | Yang Perlu Dipahami |
|---|---|---|
| **Lokasi Kejadian Bencana** | Titik koordinat tempat gunung api berada atau tempat gempa/longsor tercatat. | Menunjukkan pusat kejadian, bukan batas wilayah yang pasti rusak. |
| **Kawasan Rawan Bencana (KRB)** | Zona pemetaan resmi tingkat kerawanan di sekitar gunung api (KRB I, KRB II, dan KRB III). | Menunjukkan tingkat kerawanan jangka panjang berdasarkan peta resmi PVMBG. |
| **Radius Pembatasan Aktivitas Resmi** | Jarak larangan atau kewaspadaan aktivitas di sekitar puncak yang ditetapkan PVMBG berdasarkan status gunung api. | **Bukan** batas jangkauan abu vulkanik dan **bukan** batas KRB. |
| **Potensi Dampak terhadap Jalan** | Perkiraan kedekatan atau paparan jalan terhadap kejadian bencana. | Kedekatan dengan titik bencana **tidak otomatis berarti jalan rusak atau tertutup**. Kondisi jalan yang pasti tetap mengacu pada laporan lapangan yang terverifikasi. |

---

## F. Cara Menggunakan GeoRoute (Rute Darurat)

Menu **GeoRoute** membantu mencari pilihan rute perjalanan antara dua titik serta melihat peringatan kondisi jalan di sepanjang jalur tersebut.

### Langkah Penggunaan
1. Klik menu **GeoRoute** pada bilah navigasi atas.
2. Pada panel kiri, pilih **Koridor Area Studi** (misalnya kawasan Lewotobi, Semeru, Merapi, Bandung Raya, Marapi, atau Padang).
3. Pilih **Jenis Misi Armada**:
   - *Evakuasi Warga ke Titik Aman / RS*
   - *Distribusi Bahan Bantuan & Logistik*
   - *Akses Ambulans & Medis Darurat*
4. Tentukan **Titik A (Titik Asal / Posko)** dan **Titik B (Titik Tujuan / Fasilitas)**:
   - Anda dapat langsung memakai titik bawaan dari koridor area studi, mengetik koordinat secara manual, atau mengklik tombol **Pilih di Peta** lalu mengklik titik di peta.
   - Klik tombol **Tukar asal dan tujuan** jika ingin membalik arah perjalanan.
5. Pastikan kotak centang pengalihan otomatis terhadap jalan rusak/tutup berstatus **Verified** dicentang agar sistem menghindari penutupan jalan yang sudah terkonfirmasi.
6. Klik tombol **Analisis & Bandingkan Rute**.
7. Setelah hasil muncul, perhatikan garis pada peta dan kartu perbandingan di bawahnya (maksimal **3 pilihan rute** bila layanan menyediakan):
   - **Garis Hijau Utuh (Rute Tercepat · Direkomendasikan):** Pilihan rute paling cepat yang bebas dari penutupan jalan *Verified*.
   - **Garis Biru Putus-putus (Rute Alternatif Cadangan):** Jalur cadangan lain yang juga bebas dari penutupan jalan *Verified*.
   - **Garis Merah Titik-titik (Jalur Rusak / Terblokir · Hindari):** Jalur langsung yang melewati titik jalan rusak berstatus *Verified* (ditampilkan sebagai pembanding agar dihindari).
8. Pada setiap kartu rute, periksa informasi:
   - **Jarak** (dalam kilometer) dan **Estimasi waktu** (dalam menit).
   - **Jumlah warning** serta rincian peringatan jalan di bagian bawah kartu.
   - Label **Potensi Dampak** (*Rendah*, *Sedang*, atau *Tinggi*).
   - **Profil elevasi dan kemiringan lereng** (ketinggian dalam meter di atas permukaan laut dan persentase lereng tertinggi).
9. Klik **Pilih Sebagai Rute Operasional** (atau **Tampilkan di peta**) untuk menyorot rute pilihan Anda di peta.

### Mengenal Istilah di GeoRoute
| Istilah | Penjelasan Sederhana |
|---|---|
| **Rute utama** | Jalur tercepat yang direkomendasikan dan tidak melewati jalan tertutup yang sudah diverifikasi. |
| **Rute alternatif** | Jalur lain yang dapat digunakan sebagai cadangan jika rute utama memiliki peringatan kewaspadaan. |
| **Jarak tempuh** | Panjang jalur perjalanan dari titik awal ke titik tujuan dalam satuan kilometer (km). |
| **Estimasi waktu** | Perkiraan lama perjalanan dalam menit berdasarkan kondisi jalan normal (bukan jaminan waktu tempuh saat darurat). |
| **Jalan terverifikasi (*Verified*)** | Laporan kerusakan atau penutupan jalan yang sudah diperiksa dan disahkan oleh Verifikator Pusdalops sehingga dihindari otomatis oleh rute. |
| **Laporan yang belum diverifikasi** | Laporan awal (*Pending* / *Needs Confirmation*) yang masih menunggu pemeriksaan; tampil sebagai peringatan kuning, belum memblokir rute. |
| **Potensi dampak** | Penilaian tingkat perhatian sepanjang rute berdasarkan kedekatan bencana, laporan awal, dan kecuraman jalan. |
| **Kemiringan medan** | Tingkat tanjakan atau turunan jalan (dalam persen); jalan yang curam memerlukan kewaspadaan ekstra bagi ambulans atau truk logistik. |

> **Peringatan Penting:** Rekomendasi rute dari GEOCHAIN hanyalah informasi pendukung keputusan. Rute yang ditampilkan **bukan jaminan bahwa jalan 100% aman**. Petugas di lapangan tetap wajib memperhatikan kondisi nyata di jalan serta mengikuti arahan petugas berwenang setempat.

---

## G. Cara Mengirim Laporan Kondisi Jalan (GeoTrust)

Menu **GeoTrust** digunakan untuk melaporkan kondisi jalan dari lapangan dan memantau daftar laporan yang masuk.

### Langkah Mengirim Laporan
1. Klik menu **GeoTrust** pada bilah navigasi atas.
2. Gunakan formulir **Form Laporan Jalan** di sisi kiri layar.
3. Tentukan titik lokasi gangguan pada peta mini:
   - Anda dapat mengklik tombol area cepat di bagian atas form untuk mengarahkan peta, lalu **klik langsung titik jalan di peta**.
4. Isi **Nama Jalan / Lokasi** (minimal 3 karakter, misalnya *"Jl. Raya Pakem - Cangkringan KM 19"*).
5. Pilih **Kategori** kondisi jalan:
   - **Jalan Ditutup Total:** Jalan tidak dapat dilalui kendaraan.
   - **Tertutup Material Longsor:** Badan jalan tertimbun tanah, batu, atau pohon tumbang.
   - **Jembatan Rusak / Putus:** Jembatan mengalami kerusakan atau tidak dapat diseberangi.
   - **Timbunan Abu Vulkanik Tebal:** Jalan tertutup abu vulkanik tebal yang mengganggu jarak pandang atau licin.
   - **Aliran Lahar / Banjir Bandang:** Jalan tergenang atau dilintasi aliran lahar/air deras.
   - **Retakan / Amblesan Badan Jalan:** Permukaan jalan retak atau amblas.
6. Pilih tingkat **Keparahan** (*Rendah*, *Sedang (Terbatas)*, *Tinggi (Sulit Dilalui)*, atau *Kritis (Tertutup Total)*).
7. Tentukan **Radius (meter)** perkiraan panjang/area terdampak (50 hingga 5.000 meter) dan masa **Berlaku (jam)** laporan (1 hingga 72 jam).
8. Tulis **Deskripsi Lapangan** yang jelas mengenai kondisi jalan, hambatan kendaraan, dan patokan lokasi (minimal 10 karakter).
9. Periksa kembali seluruh isian. *(Catatan: Fitur unggah foto dokumentasi saat ini belum tersedia pada formulir).*
10. Klik tombol **Kirim Laporan** (atau klik **Reset** jika ingin mengosongkan formulir).
11. Setelah berhasil, laporan baru akan muncul di bagian atas daftar sebelah kanan dengan status awal **Pending**.

### Memahami Status Laporan di GeoTrust
| Status Laporan | Arti Status | Dampak terhadap GeoRoute |
|---|---|---|
| **Pending** | Laporan baru masuk dari lapangan dan belum diperiksa oleh Verifikator. | Hanya menjadi **peringatan**; belum memblokir rute secara otomatis. |
| **Needs Confirmation** | Laporan sedang ditinjau dan memerlukan konfirmasi tambahan di lapangan. | Hanya menjadi **peringatan**; belum memblokir rute secara otomatis. |
| **Verified** | Laporan telah diperiksa dan dinyatakan benar oleh Verifikator Pusdalops. | **Aktif menghindari jalur tersebut** secara otomatis di GeoRoute. |
| **Rejected** | Laporan ditolak karena tidak terbukti atau tidak sesuai kondisi lapangan. | Tidak memblokir rute. |
| **Expired** | Masa berlaku laporan sudah habis sehingga tidak lagi aktif. | Otomatis dikeluarkan dari penghindaran rute. |

> **Catatan:** Laporan yang masih berstatus *Pending* atau *Needs Confirmation* **belum tentu benar sepenuhnya**. Petugas yang melihat laporan pada daftar dapat mengklik tombol **Modal** untuk melihat detail lengkap atau menggunakan filter status, kategori, dan waktu laporan (*24 jam*, *7 hari*, *30 hari*) di atas daftar laporan.

---

## H. Cara Melakukan Verifikasi Laporan *(Khusus Verifikator)*

Fitur verifikasi hanya dapat dijalankan oleh akun dengan peran **Verifikator** (*Verifikator Pusdalops*).

### Langkah Verifikasi
1. Klik menu **Verifikasi** pada bilah navigasi atas (atau buka menu **GeoTrust** lalu klik tombol **Tinjau** pada salah satu laporan).
2. Pada halaman **Verifikasi**, gunakan tombol filter (*Semua*, *Menunggu*, *Verified*, *Arsip*) untuk menemukan laporan yang perlu diperiksa.
3. Periksa rincian laporan: nama jalan, kategori gangguan, perkiraan radius, nama pelapor & instansi, deskripsi kondisi, serta keterangan jarak dengan kejadian bencana (**Korelasi MAGMA**) jika tersedia.
4. Pada kolom catatan verifikasi, ketik alasan atau catatan pemeriksaan Anda (opsional, namun dianjurkan).
5. Pilih salah satu tombol tindakan sesuai hasil pemeriksaan:
   - **Verify:** Mengesahkan laporan menjadi **Verified** sehingga GeoRoute akan menghindari jalur tersebut.
   - **Konfirmasi:** Mengubah status menjadi **Needs Confirmation** jika masih diperlukan pengecekan tambahan.
   - **Tolak:** Mengubah status menjadi **Rejected** jika laporan tidak terbukti atau keliru.
6. Pesan konfirmasi akan muncul di layar dan riwayat perubahan (*Audit Trail*) akan tercatat di bagian bawah kartu laporan.

> **Penting:** Pastikan kebenaran laporan sebelum menekan tombol **Verify**, karena status **Verified** akan langsung mengarahkan armada evakuasi dan logistik ke jalur lain.

---

## I. Cara Menggunakan Distribusi Dinas *(Khusus Verifikator)*

Fitur **Distribusi Dinas** digunakan untuk melihat dan mengirim instruksi pengerahan bantuan ke instansi terkait (*BPBD*, *Dinkes*, *Dinsos*, *PUPR*, *Basarnas*, dan *Dishub*).

> **Catatan Hak Akses:** Fitur **Distribusi Dinas** hanya tersedia untuk peran **Verifikator**. Akun **Petugas** tidak melihat menu ini, tidak dapat membuka halamannya, dan tidak dapat menjalankan proses distribusi.

### Langkah Penggunaan (Untuk Verifikator)
1. Klik menu **Distribusi Dinas** pada bilah navigasi atas.
2. **Menarik kejadian terbaru dari MAGMA:** Klik tombol **Sinkronkan MAGMA** di kanan atas untuk memeriksa kejadian terbaru dan membuat notifikasi otomatis jika diperlukan.
3. **Melihat & menyaring daftar distribusi:**
   - Klik salah satu kotak dinas di bagian atas (*BPBD*, *Dinkes*, *Dinsos*, *PUPR*, *Basarnas*, *Dishub*) untuk melihat daftar khusus dinas tersebut.
   - Gunakan tombol filter status di bawahnya (*Semua*, *Terkirim*, *Dikonfirmasi*, *Berangkat*, *Tiba*).
4. **Mengirim instruksi bantuan secara manual:**
   - Klik tombol **+ Kirim Manual** di kanan atas.
   - Isi formulir: *Desa / Kecamatan Terdampak*, *Kejadian Bencana*, *Dinas Tujuan*, *Bahaya*, *Prioritas*, *Paket Bantuan yang Dibutuhkan*, koordinat (*Latitude* & *Longitude*, atau pilih area cepat), serta *Instruksi Pengerahan*.
   - Klik **Kirim Notifikasi Dinas**.
5. **Memperbarui status penyaluran bantuan:** Pada setiap kartu distribusi, gunakan tombol progres yang tersedia sesuai tahapan:
   - **Konfirmasi Dinas** (mengubah status menjadi *Acknowledged*).
   - **Armada Berangkat** (mengubah status menjadi *En Route*).
   - **Tandai Tiba** (mengubah status menjadi *Delivered*).
6. Klik **Rute Bantuan ↗** pada kartu distribusi jika ingin langsung membuka jalur menuju lokasi terdampak di **GeoRoute**.

---

## J. Cara Melihat Informasi Infrastruktur

Menu **Infrastruktur** menampilkan daftar dan peta fasilitas umum penting di sekitar area studi untuk membantu penentuan tujuan evakuasi atau bantuan.

### Langkah Penggunaan
1. Klik menu **Infrastruktur** pada bilah navigasi atas.
2. Pilih **Area studi** di pojok kanan atas.
3. Perhatikan kotak status sumber data di bagian atas:
   - Kotak ini memberi tahu apakah data berasal langsung dari **OpenStreetMap (Overpass)** atau **Fallback lokal** (data cadangan sementara), jumlah titik yang tersedia, serta **waktu pengambilan data**.
4. Gunakan tombol filter kategori untuk menyaring fasilitas:
   - **Semua Fasilitas**
   - **Rumah Sakit**
   - **Puskesmas / Klinik**
   - **Pemadam Kebakaran**
   - **Pos Kepolisian**
   - **Posko / Pengungsian**
   - *(Catatan: Kategori khusus fasilitas SAR belum dipisahkan sebagai tombol filter tersendiri pada daftar saat ini).*
5. Gunakan kotak **Cari nama fasilitas...** untuk mencari fasilitas tertentu dengan cepat.
6. Pada kartu fasilitas yang diinginkan, Anda dapat melihat perkiraan kedekatan fasilitas terhadap kejadian bencana terdekat serta mengklik **Jadikan Tujuan di GeoRoute** untuk langsung mencari rute menuju fasilitas tersebut.

---

## K. Pengaturan Akun

Menu **Pengaturan** berfungsi sebagai halaman informasi akun dan transparansi sistem.

1. Klik ikon roda gigi (atau tulisan **Pengaturan**) di bilah navigasi atas.
2. Pada halaman ini Anda dapat melihat:
   - **Profil Pengguna & Sesi Aktif:** Nama, Email, Peran (*Petugas Lapangan* atau *Verifikator Pusdalops*), dan Instansi Anda.
   - **Area Studi Aktif & Versi Aplikasi:** Informasi koridor bawaan dan versi GEOCHAIN.
   - **Atribusi & Batasan Sistem:** Keterangan sumber resmi data kebencanaan dan aturan penggunaan data.
   - **Daftar Komponen Open-Source & Lisensi.**

> **Catatan:** Fitur untuk mengubah nama profil, email, atau mengganti kata sandi secara mandiri **belum tersedia** di halaman Pengaturan. Hubungi administrator jika Anda membutuhkan perubahan akun. Untuk keluar dari akun, gunakan tombol **Keluar** pada bilah navigasi atas.

---

## L. Memahami Istilah dalam GEOCHAIN

| Istilah | Arti Sederhana |
|---|---|
| **Bencana** | Kejadian alam geologi yang dapat membahayakan keselamatan warga atau mengganggu akses wilayah, seperti letusan gunung api, gempa bumi, tsunami, dan tanah longsor. |
| **MAGMA** | Layanan informasi resmi kebencanaan geologi dari PVMBG (Pusat Vulkanologi dan Mitigasi Bencana Geologi) yang menjadi sumber data bencana di GEOCHAIN. |
| **KRB** | *Kawasan Rawan Bencana*, yaitu peta wilayah di sekitar gunung api yang dibagi menjadi zona rawan (KRB I, II, dan III) berdasarkan tingkat bahayanya. |
| **GeoRoute** | Fitur untuk mencari dan membandingkan rute perjalanan utama serta rute alternatif saat terjadi bencana atau gangguan jalan. |
| **GeoTrust** | Fitur untuk mengirim, melihat, dan memantau laporan kondisi jalan dari petugas di lapangan. |
| **Infrastruktur** | Fasilitas umum penting seperti rumah sakit, puskesmas, pos pemadam kebakaran, pos polisi, dan posko pengungsian. |
| **Verifikasi** | Proses pemeriksaan laporan jalan oleh Verifikator Pusdalops untuk memastikan apakah laporan tersebut benar terjadi di lapangan. |
| **Rute alternatif** | Pilihan jalur lain yang dapat ditempuh ketika jalur utama terhalang atau memiliki peringatan bahaya. |
| **Potensi dampak** | Perkiraan tingkat perhatian pada rute atau fasilitas berdasarkan kedekatannya dengan bencana, laporan awal, atau kondisi medan. |
| **DEM** | Data ketinggian permukaan tanah yang digunakan GEOCHAIN untuk mengetahui tanjakan dan tingkat kemiringan jalan. |
| **Pending** | Status laporan jalan yang baru masuk dan belum diperiksa oleh Verifikator. |
| **Verified** | Status laporan jalan yang sudah diperiksa dan dipastikan kebenarannya oleh Verifikator. |
| **Distribusi Dinas** | Fitur khusus Verifikator untuk mengirim dan memantau notifikasi pengerahan bantuan ke dinas terkait (seperti BPBD, Dinkes, Dinsos, PUPR, Basarnas, Dishub). |

---

## M. Kendala yang Sering Ditemui

| Kendala | Kemungkinan Penyebab | Langkah yang Dapat Dilakukan |
|---|---|---|
| **Tidak bisa login** | Email atau kata sandi salah ketik, atau server sedang gangguan. | Periksa kembali huruf besar/kecil pada email dan kata sandi (gunakan tombol **Tampilkan**), lalu coba masuk kembali. |
| **Lupa kata sandi** | Belum ada fitur reset kata sandi mandiri di aplikasi. | Hubungi administrator instansi atau koordinator Pusdalops untuk meminta bantuan akses akun. |
| **Peta tidak muncul** | Koneksi internet lambat/terputus atau browser belum selesai memuat. | Periksa koneksi internet Anda, lalu muat ulang halaman di browser. |
| **Data bencana belum tersedia** | Layanan sumber data sedang sibuk atau koneksi sementara terputus. | Klik tombol **Muat Ulang** di halaman Dashboard atau Hazard Monitor, dan tunggu beberapa saat. |
| **Rute tidak ditemukan** | Titik awal/tujuan berada di area tanpa jaringan jalan yang terhubung atau semua jalur terhalang. | Geser sedikit titik awal/tujuan mendekati jalan raya utama, atau periksa kembali titik yang dipilih di peta. |
| **Informasi jalan belum lengkap** | Belum ada petugas yang mengirim laporan di ruas jalan tersebut. | Tetap waspada saat melintas; jika Anda berada di lapangan, kirimkan laporan baru melalui **GeoTrust**. |
| **Laporan gagal dikirim** | Ada kolom wajib yang belum terisi, deskripsi terlalu pendek, atau sesi login sudah berakhir. | Pastikan nama jalan minimal 3 karakter dan deskripsi minimal 10 karakter. Jika sesi berakhir, login ulang lalu kirim kembali. |
| **Menu tidak muncul** | Akun Anda tidak memiliki peran yang sesuai (misalnya menu **Verifikasi** dan **Distribusi Dinas** tidak tampil untuk **Petugas**). | Hal tersebut normal sesuai hak akses peran Anda. Hubungi administrator jika Anda merasa peran akun perlu disesuaikan. |
| **Fitur tidak dapat diakses** | Anda mencoba membuka alamat halaman khusus Verifikator menggunakan akun Petugas. | Kembali ke halaman **Dashboard** dan gunakan fitur yang tersedia untuk peran Petugas. |
| **Data masih dalam proses pembaruan** | Aplikasi sedang mengambil data terbaru dari sumber resmi atau menampilkan tanda cache kedaluwarsa. | Tunggu beberapa saat lalu klik **Muat Ulang**, serta perhatikan waktu pembaruan terakhir di bagian atas halaman. |

---

## N. Tips Menggunakan GEOCHAIN dengan Baik

1. **Selalu periksa waktu pembaruan informasi** pada kotak sumber data di bagian atas halaman sebelum mengambil keputusan.
2. **Periksa sumber data** (terutama pada halaman **Infrastruktur** untuk membedakan data langsung OpenStreetMap dan data cadangan lokal).
3. **Pastikan titik lokasi yang dipilih sudah benar** saat mencari rute di GeoRoute maupun saat menandai lokasi jalan di GeoTrust.
4. **Perhatikan status verifikasi laporan**—bedakan laporan berstatus **Pending** (masih berupa peringatan awal) dari **Verified** (sudah dikonfirmasi).
5. **Jangan menganggap semua laporan sebagai informasi pasti** sebelum ada pemeriksaan dari Verifikator.
6. **Jangan hanya mengandalkan rekomendasi rute dari layar**; selalu sesuaikan dengan kondisi nyata di jalan, cuaca, dan rambu lapangan.
7. **Ikuti selalu arahan instansi berwenang** seperti PVMBG, BPBD/BNPB, kepolisian, dan petugas gabungan di lapangan.

---

## O. Penutup

GEOCHAIN dirancang untuk membantu petugas lapangan dan Verifikator Pusdalops melihat informasi bencana, kondisi akses jalan, fasilitas penting, dan alternatif rute secara lebih cepat dan terstruktur. Seluruh informasi pada aplikasi ini merupakan **alat bantu pendukung keputusan**, bukan pengganti koordinasi lapangan maupun keputusan resmi instansi penanganan bencana yang berwenang.

---

### Lampiran: Perbedaan Ringkas Hak Akses Peran

| Fitur / Menu | Petugas | Verifikator |
|---|---|---|
| **Dashboard** *(kejadian, peta, laporan jalan)* | Dapat diakses | Dapat diakses |
| **Peta Bencana** | Dapat diakses | Dapat diakses |
| **Kejadian & Detail Kejadian** | Dapat diakses | Dapat diakses |
| **GeoRoute** *(pencarian & perbandingan rute)* | Dapat diakses | Dapat diakses |
| **GeoTrust** *(kirim & lihat laporan jalan)* | Dapat diakses | Dapat diakses |
| **Infrastruktur** | Dapat diakses | Dapat diakses |
| **Pengaturan** | Dapat diakses | Dapat diakses |
| **Verifikasi Laporan** | Tidak dapat mengubah status | **Dapat memverifikasi, meminta konfirmasi, atau menolak** |
| **Distribusi Dinas** | **Tidak tersedia & akses ditolak** | **Akses penuh (lihat, sinkronkan, kirim, perbarui status)** |

> **Catatan Dokumentasi:** Pada spesifikasi perencanaan awal (*PAGE_SPECIFICATION.md*), terdapat rencana istilah status laporan *New* dan *Reviewed* serta kategori fasilitas SAR terpisah. Pada aplikasi yang berjalan saat ini, sistem menggunakan status **Pending** dan **Needs Confirmation**, sementara fasilitas SAR belum memiliki kategori filter terpisah di halaman Infrastruktur. Panduan ini disusun mengikuti tampilan dan alur aplikasi yang benar-benar berjalan saat ini.
