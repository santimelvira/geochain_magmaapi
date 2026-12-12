# Panduan Lengkap API MAGMA Indonesia & Matematika GIS GEOCHAIN

> **Dokumen Pegangan Role GIS & Logika Sistem (Yuli)**  
> Disusun berdasarkan spesifikasi resmi **MAGMA - OPEN API v2 (Public)** (`https://vsi.esdm.go.id/data`), *Peraturan & Ketentuan Teknis MAGMA API Hackathon 2026*, serta implementasi aktual pada [`backend/src/services/magmaService.ts`](../backend/src/services/magmaService.ts) dan [`backend/src/lib/geo/spatial.ts`](../backend/src/lib/geo/spatial.ts).

---

## 1. Peta Besar MAGMA Open API v2 & Aturan Akses

**Base URL Produksi:** `https://vsi.esdm.go.id/data`

API MAGMA Indonesia (PVMBG – Badan Geologi – Kementerian ESDM) terbagi menjadi **3 kelompok besar**:
1. **Authentication (`/api/login/stakeholder`)** — menukar `app_id` + `secret_key` menjadi *Bearer Token*.
2. **Geohazard API (`/api/v2/**`)** — wajib `Authorization: Bearer <token>`, menyediakan data *near real-time* untuk **Gunung Api, Gempa Bumi & Tsunami, Gerakan Tanah (Longsor), Dashboard, dan Wilayah Administratif**.
3. **Geospatial API (`/api/public/geohazard/**`) & CAP XML** — **tanpa token**, menyediakan lookup *point-in-polygon* KRB resmi PVMBG (`my-location`) dan layer peta GeoServer WMS (`map-layer/wms`).

### Batas Penggunaan & Ketentuan Keamanan Wajib
| Aturan | Ketentuan Resmi MAGMA | Implementasi di GEOCHAIN |
| :--- | :--- | :--- |
| **Lokasi Pemanggilan** | Wajib dari **sisi server (backend)**; klien/browser dilarang menyimpan `secret_key` atau *token*. | Seluruh panggilan berada di `backend/src/services/magmaService.ts`; `frontend/` hanya memanggil `/api/*` milik backend kita. |
| **Batas Login** | Maks. **1 login sukses per jam** per `app_id` (token berlaku sampai `expired_at`). | Token disimpan di cache persisten `backend/.cache/magma_bearer_token.json` + *login mutex* agar tidak pernah login ganda. |
| **Rate Limit `/api/v2/**`** | **60 request/menit** dan **5.000 request/hari** (reset 00:00 UTC / 07:00 WIB). | Response cache backend `MAGMA_CACHE_TTL_SECONDS=120` (2 menit); tidak pernah *polling* $< 3$ detik. |
| **Rate Limit `my-location`** | **60 request/detik** per IP pemanggil. | Di-cache 30 menit per koordinat pembulatan 3 desimal (`~110 m`) di backend. |
| **Atribusi & Akurasi (Bagian 8)** | Wajib tampilkan `"MAGMA Indonesia, PVMBG"`, *timestamp*, *disclaimer*, status kedaluwarsa cache, dan **dilarang mengubah/memprakirakan status resmi gunung api**. | Setiap respons menyertakan objek `DataAttribution` (`isStale`, `fetchedAt`, `publishedAt`, `disclaimer`); status gunung api disimpan verbatim. |

### Alur Autentikasi & Proxy Cache di GEOCHAIN
```mermaid
sequenceDiagram
    participant Browser as Frontend (Next.js / Leaflet)
    participant Backend as Backend Express (:4000)
    participant Cache as File Cache (.cache/)
    participant MAGMA as API MAGMA (vsi.esdm.go.id/data)

    Browser->>Backend: GET /api/magma
    Backend->>Cache: Cek cache feed (TTL 120 detik)
    alt Cache masih segar (belum expired)
        Cache-->>Backend: Return cached HazardFeedPayload
        Backend-->>Browser: JSON + attribution (isFromCache=true, isStale=false)
    else Cache kosong atau expired
        Backend->>Cache: Cek magma_bearer_token.json
        alt Token belum ada / expired
            Backend->>MAGMA: POST /api/login/stakeholder (app_id + secret_key)
            MAGMA-->>Backend: { token, expired_at }
            Backend->>Cache: Simpan token (reuse hingga 12 jam)
        end
        Backend->>MAGMA: Paralel GET volcano/list, status, ven, earthquake-tsunami, ground-movement
        MAGMA-->>Backend: Data resmi JSON
        Backend->>Backend: Normalisasi 4 bencana + ekstraksi radius/sektor/tsunami/longsor
        Backend->>Cache: Simpan snapshot + fetchedAt + expiresAt
        Backend-->>Browser: JSON + attribution resmi PVMBG
    end
```

---

## 2. Katalog Detail Endpoint MAGMA API v2 & Field Geospasialnya

### 2.1 Gunung Api (`volcano` & `eruption`)
| Endpoint | Field Kunci yang Diambil | Makna Domain |
| :--- | :--- | :--- |
| `GET /api/v2/volcano/list` | `ga_code`, `ga_nama_gapi`, `ga_kab_gapi`, `ga_prov_gapi`, `ga_lat_gapi`, `ga_lon_gapi`, `ga_elev_gapi`, `ga_status` (`1`–`4`), `has_vona`, `since.date` | Daftar gunung api aktif Indonesia. `ga_status`: `1` = Level I (Normal), `2` = Level II (Waspada), `3` = Level III (Siaga), `4` = Level IV (Awas). |
| `GET /api/v2/volcano/list/status` | `latest[].{ level, status, jumlah, daftar_gunungapi }` | Ringkasan agregat resmi jumlah & nama gunung per level aktivitas. |
| `GET /api/v2/volcano/ven?page=1` | `id`, `code_ga`, `nama_gunung_api`, `latitude`, `longitude`, `tingkat_aktivitas`, `rekomendasi`, `deskripsi`, `iso_datetime` | **Volcano Eruption Notice (VEN)** — laporan kejadian letusan individu. Teks `rekomendasi` memuat radius kawah dan sektor arah bahaya resmi. |
| *(Tersedia di API)* `VONA`, `VAR`, `Visual`, `Seismik` | `cu_code` (warna penerbangan), `vch_summit` (tinggi kolom abu), CCTV, Helicorder | Tersedia untuk pengembangan lanjutan (Fase 2). |

### 2.2 Gempa Bumi & Tsunami (`earthquake` & `tsunami`)
| Endpoint | Field Kunci yang Diambil | Makna Domain |
| :--- | :--- | :--- |
| `GET /api/v2/earthquake-tsunami?page=1` | `id`, `judul`, `latitude`, `longitude`, `magnitude`, `kedalaman`, `berpotensi_tsunami`, `intensitas`, `kota_terdekat`, `deskripsi`, `rekomendasi`, `local_datetime` | Analisis geologi kejadian gempa bumi & potensi tsunami. Di GEOCHAIN, bila `berpotensi_tsunami` bernilai benar (`true` / `"Berpotensi Tsunami"`), kejadian otomatis dikategorikan sebagai `tsunami` dengan peringatan koridor pesisir. |

### 2.3 Gerakan Tanah / Tanah Longsor (`ground_movement`)
| Endpoint | Field Kunci yang Diambil | Makna Domain |
| :--- | :--- | :--- |
| `GET /api/v2/ground-movement?page=1` | `id`, `judul`, `latitude`, `longitude`, `provinsi`, `kabupaten_kota`, `kecamatan`, `kerentanan`, `deskripsi`, `rekomendasi`, `iso_datetime` | Laporan tanggapan kejadian/pemeriksaan gerakan tanah (longsor). Field `kerentanan` diparsing menjadi kelas `tinggi`, `menengah`, `rendah`, atau `sangat_rendah`. |

### 2.4 Geospatial API (Tanpa Token — Inti Analisis KRB Resmi PVMBG)
1. **`GET /api/public/geohazard/my-location?lat={lat}&lng={lng}`**
   - Melakukan uji **point-in-polygon** langsung pada layer peta KRB resmi PVMBG untuk koordinat mana pun di Indonesia (`lat: -11.5..6.5`, `lng: 94.5..141.5`).
   - Mengembalikan 5 objek bahaya (bernilai `null` bila titik berada di luar zona terpetakan):
     - `volcano`: `{ namobj, indga (1–3, makin tinggi makin rawan), remark }` — Kawasan Rawan Bencana Gunung Api resmi.
     - `volcano_advisory`: `{ namobj, remark, indga: 0 }` — **Overlay pemodelan provisi** (misal pemodelan lahar/rombakan; **bukan** level KRB resmi dan wajib ditampilkan beserta catatan provisinya).
     - `ground_movement`: `{ unsur ("Tinggi"/"Menengah"/"Rendah"/"Sangat Rendah"), keterangan, wilayah, zona }`.
     - `earthquake`: `{ kelas ("Kawasan Rawan Bencana Gempabumi Tinggi/Menengah/Rendah"), namobj (rentang MMI) }`.
     - `tsunami`: `{ unsur ("KRB Tsunami Tinggi/Menengah/Rendah"), level, keterangan, wilayah, tahun }`.
2. **`GET /api/public/geohazard/map-layer/wms`**
   - Proxy GeoServer WMS (`version=1.1.1`, `srs=EPSG:3857`, `tiled=true`, `layers=workspace:layer_name`) dengan *workspace* `pmbgi` dan `stakeholder_pvmbg`.

---

## 3. Alur Data End-to-End di GEOCHAIN (Perspektif GIS)

```mermaid
flowchart TD
    MAGMA["API MAGMA v2 (Gunung Api, VEN, Gempa/Tsunami, Longsor, KRB)"]
    OSM["Overpass / OpenStreetMap (RS, Puskesmas, Pemadam, Posko)"]
    REP["Laporan Kondisi Jalan Petugas (GeoTrust)"]

    NORM["magmaService.ts: Normalisasi 4 Bencana + Cache TTL"]
    RULES["verificationRules.ts: State Machine & Cek Duplikasi <= 250 m"]
    SPATIAL["spatial.ts (Turf.js): Haversine, Bearing, Sector, Proksimitas, Avoid MultiPolygon"]
    GEOJSON["geojson.ts: FeatureCollection RFC 7946 [lng, lat]"]
    ROUTE["routingService.ts: ORS avoid_polygons / OSRM Multi-Offset Detour"]
    UI["GeoChainMap.tsx (Leaflet): Konversi [lng, lat] -> [lat, lng] + Legenda 3 Rute"]

    MAGMA --> NORM
    NORM --> SPATIAL
    OSM --> SPATIAL
    REP --> RULES
    RULES -->|"Hanya status Verified & belum Expired"| SPATIAL
    SPATIAL --> GEOJSON
    SPATIAL --> ROUTE
    GEOJSON --> UI
    ROUTE --> UI
```

---

## 4. Definisi & Rumus Matematis GIS di GEOCHAIN

### 4.1 Sistem Koordinat & Konversi Derajat $\leftrightarrow$ Radian
- **Datum / CRS:** `EPSG:4326` (WGS84), menggunakan derajat desimal (*decimal degrees*):
  - **Lintang ($\phi$, *latitude*):** negatif di selatan khatulistiwa (contoh Merapi: $-7.542^\circ$), positif di utara (contoh Meulaboh: $+4.1412^\circ$).
  - **Bujur ($\lambda$, *longitude*):** positif di timur Greenwich (Indonesia: $+94.5^\circ$ s.d. $+141.5^\circ$).
- **Aturan Urutan Koordinat (Sangat Penting!):**
  - **GeoJSON, Turf.js, OpenRouteService, OSRM:** `[longitude, latitude]` $= [\lambda, \phi]$.
  - **Leaflet (`L.marker`, `L.polyline`):** `[latitude, longitude]` $= [\phi, \lambda]$.
- **Konversi ke Radian** (dipakai pada semua fungsi trigonometri):

$$\text{rad} = \text{deg} \times \frac{\pi}{180}, \qquad \text{deg} = \text{rad} \times \frac{180}{\pi}$$

---

### 4.2 Formula *Haversine* — Jarak Permukaan Bumi (`haversineDistanceKm`)
Digunakan untuk menghitung jarak terpendek di permukaan bola bumi (*great-circle distance*) antara dua koordinat $P_1(\phi_1, \lambda_1)$ dan $P_2(\phi_2, \lambda_2)$ dengan jari-jari rata-rata bumi $R = 6371\text{ km}$:

$$\Delta\phi = \phi_2 - \phi_1, \qquad \Delta\lambda = \lambda_2 - \lambda_1$$

$$a = \sin^2\!\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\!\left(\frac{\Delta\lambda}{2}\right)$$

$$c = 2 \operatorname{atan2}\!\left(\sqrt{a},\ \sqrt{1 - a}\right)$$

$$d = R \cdot c$$

#### Contoh Hitungan Nyata (Posko Pakem $\rightarrow$ RSUD Sleman)
- $P_1 = (-7.6647^\circ,\ 110.4184^\circ)$ dan $P_2 = (-7.6869^\circ,\ 110.3418^\circ)$
- $\Delta\phi = -0.0222^\circ \approx -0.0003875\text{ rad}$, $\Delta\lambda = -0.0766^\circ \approx -0.0013369\text{ rad}$
- $\cos(\phi_1) \approx \cos(-7.6647^\circ) \approx 0.9911$
- $a \approx \left(\frac{-0.0003875}{2}\right)^2 + (0.9911)^2 \left(\frac{-0.0013369}{2}\right)^2 \approx 3.75\times 10^{-8} + 4.39\times 10^{-7} \approx 4.76\times 10^{-7}$
- $c \approx 2\sqrt{4.76\times 10^{-7}} \approx 0.001380\text{ rad}$
- $d = 6371 \times 0.001380 \approx \mathbf{8.79\text{ km}}$ *(jarak lurus udara; jarak jalan raya via OSRM $\approx 15.36\text{ km}$)*.

---

### 4.3 Formula *Initial Bearing / Azimuth* & Selisih Sudut Terkecil (`angularDifferenceDeg`)
Digunakan untuk mengetahui ke arah kompas mana sebuah fasilitas/jalan berada dari titik puncak gunung api, lalu mencocokkannya dengan arah sektor rekomendasi resmi MAGMA.

$$\theta_{\text{raw}} = \operatorname{atan2}\!\Big(\sin(\Delta\lambda)\cos(\phi_2),\ \cos(\phi_1)\sin(\phi_2) - \sin(\phi_1)\cos(\phi_2)\cos(\Delta\lambda)\Big)$$

$$\theta = \left(\theta_{\text{raw}} \cdot \frac{180}{\pi} + 360\right) \bmod 360 \in [0^\circ, 360^\circ)$$

- $0^\circ$ = Utara, $45^\circ$ = Timur Laut, $90^\circ$ = Timur, **$135^\circ$ = Tenggara**, $180^\circ$ = Selatan, $225^\circ$ = Barat Daya, $270^\circ$ = Barat, $315^\circ$ = Barat Laut.
- **Selisih Sudut Terkecil ($\delta$)** antara bearing fasilitas $\theta_f$ dan arah sektor resmi $\theta_s$ (menangani perpotongan $350^\circ \leftrightarrow 10^\circ$):

$$\Delta = |\theta_f - \theta_s| \bmod 360, \qquad \delta = \min(\Delta,\ 360^\circ - \Delta) \in [0^\circ, 180^\circ]$$

- **Syarat Fasilitas Masuk Sektor Arah Rekomendasi:**

$$d \le D_{\text{sektor}} \quad \text{DAN} \quad \delta \le 35^\circ$$

#### Contoh Hitungan Nyata (Gunung Semeru — Sektor Tenggara 13 km)
- Puncak Semeru: $(-8.108^\circ,\ 112.920^\circ)$. Rekomendasi resmi MAGMA: *"sektor tenggara sejauh 13 km"* ($\theta_s = 135^\circ$, $D_{\text{sektor}} = 13\text{ km}$), radius kawah $5\text{ km}$.
- **Pos Kesehatan Tenggara** $(-8.177^\circ,\ 112.990^\circ)$: jarak $d \approx 10.9\text{ km}$, bearing $\theta_f \approx 134.8^\circ \Rightarrow \delta = 0.2^\circ \le 35^\circ$ dan $10.9 \le 13\text{ km}$ $\Rightarrow$ **Masuk Sektor (`high_proximity`)**.
- **Pos Kesehatan Barat Laut** $(-8.039^\circ,\ 112.850^\circ)$: jarak sama $d \approx 10.9\text{ km}$, tapi bearing $\theta_f \approx 314.8^\circ \Rightarrow \delta = 179.8^\circ > 35^\circ$ dan $10.9 > 5\text{ km}$ $\Rightarrow$ **Di Luar Sektor (`watch`, bukan `high_proximity`)**.

---

### 4.4 Formula Titik Tujuan Geodesi (*Destination Point*) — Poligon Kipas, `avoid_polygons`, & *Detour Waypoint*
Diberikan titik pusat $(\phi_1, \lambda_1)$, jarak $d$ (km), dan azimuth $\theta$ (radian), dengan jarak sudut $\alpha = d / R$:

$$\phi_2 = \arcsin\!\Big(\sin\phi_1 \cos\alpha + \cos\phi_1 \sin\alpha \cos\theta\Big)$$

$$\lambda_2 = \lambda_1 + \operatorname{atan2}\!\Big(\sin\theta \sin\alpha \cos\phi_1,\ \cos\alpha - \sin\phi_1 \sin\phi_2\Big)$$

Formula ini dipakai di **3 fitur inti GEOCHAIN**:
1. **Poligon Lingkaran Penutupan Jalan (`turf.circle` / `buildAvoidMultiPolygon`):** membangkitkan 16 titik keliling pada sudut $\theta_k = k \cdot \frac{360^\circ}{16}$ dengan jarak $d = \frac{\text{affectedRadiusM}}{1000}\text{ km}$ di sekitar titik jalan rusak berstatus `Verified` untuk dikirim ke `options.avoid_polygons` (format GeoJSON `MultiPolygon`).
2. **Poligon Kipas Sektor Erupsi (`turf.sector` / `buildSectorPolygon`):** membangkitkan busur titik dari $\theta_s - 35^\circ$ sampai $\theta_s + 35^\circ$ sejauh $D_{\text{sektor}}$.
3. **Titik Putar Pengalihan Jalur Rusak (`computeDetourWaypoints`):**
   - Hitung arah perjalanan utama $\theta_{\text{rute}} = \text{bearing}(\text{Origin} \rightarrow \text{Destination})$.
   - Hitung 2 titik putar tegak lurus di sisi kiri dan kanan titik jalan rusak:
     $$\theta_{\text{kiri}} = \theta_{\text{rute}} - 90^\circ, \qquad \theta_{\text{kanan}} = \theta_{\text{rute}} + 90^\circ$$
   - Dengan jarak aman bertingkat $d_{\text{offset}} \in \{2.5,\ 4.0,\ 6.0\}\text{ km}$ (minimal $2.5 \times$ radius hambatan) untuk mencari rute jalan nyata via OSRM yang tidak memotong jalan rusak `Verified`.

---

### 4.5 Jarak Titik ke Rute (*Point-to-Line Distance*) & Klasifikasi Jalur Rusak
Sebuah rute dari ORS/OSRM berbentuk *LineString* yang terdiri dari rangkaian segmen garis $[V_0, V_1], [V_1, V_2], \dots, [V_{n-1}, V_n]$. Jarak minimum suatu titik hambatan/bahaya $P$ terhadap keseluruhan rute dihitung oleh `turf.pointToLineDistance`:

$$d_{\min}(P,\ \text{Route}) = \min_{i=0,\dots,n-1} \operatorname{dist}_{\text{geodesic}}\!\big(P,\ \overline{V_i V_{i+1}}\big)$$

Aturan keputusan di `findIntersectingVerifiedClosures()` dan `analyzeRouteWarnings()`:
- **Jalur Terblokir / Rusak (`affected_damaged` — Merah Titik-Titik):** jika terdapat minimal 1 laporan **berstatus `Verified` dan belum `Expired`** dengan:
  $$d_{\min}(P_{\text{laporan}},\ \text{Route}) \le \max\!\left(\frac{\text{affectedRadiusM}}{1000},\ 0.25\text{ km}\right)$$
- **Peringatan Non-Blokir (`unverified_report` — Warning Kuning):** jika laporan masih `Pending` atau `Needs Confirmation` dengan $d_{\min} \le 1.5\text{ km}$ — **tidak pernah** menandai rute sebagai terblokir dan **tidak** memicu penghindaran otomatis.
- **Irisan Sektor Bahaya (`turf.booleanIntersects`):** bila segmen rute memotong poligon kipas sektor rekomendasi gunung api, sistem memunculkan peringatan `magma_proximity` tingkat `critical` (dengan penegasan kedekatan geografis bukan bukti jalan rusak).

---

### 4.6 Tabel Ambang Proksimitas 4 Bencana Geologi (`getHazardThresholdsKm`)

| Bencana Geologi | Sumber Parameter Resmi MAGMA | Rumus / Ambang Inti (`highKm`) | Ambang Pantau (`watchKm`) |
| :--- | :--- | :--- | :--- |
| **1. Gunung Api & Erupsi** | `ga_status` (Level I–IV) & teks `rekomendasi` VEN | Nilai `radius X km` dari teks resmi (fallback: Level II = `3 km`, Level III = `5 km`, Level IV = `7 km`) **+ poligon kipas sektor arah** | $\max(2 \cdot \text{highKm},\ D_{\text{sektor}} + 3)$ |
| **2. Gempa Bumi** | `magnitude` ($M$) & `kedalaman` ($z$ km) | $f_{\text{depth}} = \begin{cases} 1.0 & z \le 70\text{ km (dangkal)} \\ 0.75 & z > 70\text{ km (dalam)} \end{cases}$<br>$M \ge 6.5 \rightarrow 60 \cdot f$; $M \ge 5.5 \rightarrow 35 \cdot f$; $M \ge 4.5 \rightarrow 20 \cdot f$; lainnya `12 km` | $2 \cdot \text{highKm}$ |
| **3. Tsunami** | `berpotensi_tsunami` & `magnitude` ($M$) + KRB `my-location.tsunami` | Jika resmi berpotensi tsunami: $M \ge 7.5 \rightarrow 150\text{ km}$; $M \ge 6.5 \rightarrow 95\text{ km}$; lainnya `65 km` | $2 \cdot \text{highKm}$ *(peringatan jauhi pantai ke elevasi tinggi)* |
| **4. Gerakan Tanah (Longsor)** | `kerentanan` (`Tinggi/Menengah/Rendah/Sangat Rendah`) & `rekomendasi` | `Tinggi` = `6 km`, `Menengah` = `4 km`, `Rendah` = `2.5 km`, `Sangat Rendah` = `1.5 km` (atau `radius X km` jika disebut eksplisit) | $2 \cdot \text{highKm}$ |

---

### 4.7 Aturan Logika Verifikasi, Kedaluwarsa & Anti-Duplikasi (`verificationRules.ts`)
1. **Kedaluwarsa Otomatis:** $\text{isExpired} \iff \text{Date.parse}(\text{expiresAt}) \le t_{\text{now}}$. Laporan kedaluwarsa otomatis berstatus `Expired` dan dikeluarkan dari `buildAvoidMultiPolygon()`.
2. **State Machine Validasi Transisi:**
   - `Pending` $\rightarrow$ `Needs Confirmation`, `Verified`, `Rejected`, `Expired`
   - `Needs Confirmation` $\rightarrow$ `Verified`, `Rejected`, `Expired`
   - `Verified` $\rightarrow$ `Needs Confirmation`, `Expired`, `Rejected`
   - `Rejected` $\rightarrow$ `Needs Confirmation` *(tidak boleh lompat langsung ke `Verified`)*
   - `Expired` $\rightarrow$ $\emptyset$ *(status terminal; wajib kirim laporan baru)*
3. **Deteksi Duplikasi / Penguatan Spasial-Temporal:** dua laporan aktif dianggap berdekatan jika $d_{\text{Haversine}} \le 0.25\text{ km}$ dan selisih waktu $\Delta t \le 6\text{ jam}$.

---

## 5. Cheatsheet Tanya-Jawab Juri PVMBG (Khusus Role GIS)

1. ***"Apakah kalian memprediksi erupsi atau mengubah status resmi gunung api?"***  
   **Tidak.** Seluruh status Level I–IV, teks rekomendasi, dan KRB (`my-location`) ditampilkan murni verbatim dari API MAGMA Indonesia. Rumus spasial kami (`spatial.ts`) hanya menghitung proksimitas fasilitas & evaluasi koridor jalan sebagai sistem pendukung keputusan, bukan prakiraan status PVMBG.
2. ***"Kenapa laporan jalan `Pending` tidak langsung memblokir rute?"***  
   Karena informasi lapangan yang belum dikonfirmasi Pusdalops berisiko keliru atau duplikat; jika langsung memblokir jalan, armada evakuasi/ambulans justru bisa terhambat. Laporan `Pending` tetap ditampilkan sebagai *warning* kuning, sedangkan penghindaran rute (`avoid_polygons` / jalur merah) **hanya** dipicu oleh status `Verified` yang belum kedaluwarsa.
3. ***"Apa yang terjadi jika OpenRouteService / OSRM mati saat bencana?"***  
   Sesuai prinsip keselamatan data, sistem **tidak membuat geometri garis lurus palsu**. Backend mengembalikan status `502` beserta pesan keterbatasan yang jujur agar petugas tidak tersesat oleh garis rute tiruan.
4. ***"Bagaimana kalian memastikan akurasi semua rumus spasial ini?"***  
   Seluruh 13 skenario (jarak Haversine, ekstraksi sektor Semeru, gempa dangkal vs dalam, eskalasi tsunami pesisir, kerentanan longsor, state machine verifikasi, `avoid_polygons`, dan GeoJSON RFC 7946) diuji otomatis melalui `npm test` (`backend/tests/gis-logic.test.ts`), dan konektivitas live ke 4 bencana MAGMA diverifikasi lewat `npm run test:live`.
