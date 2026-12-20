# DESIGN.md: Konsep UI Website Utilitas One-in-All (`[Nama Website]`)

> Status: **Konsep Desain UI & Prototipe Interaktif** (nama brand dan logo masih menggunakan placeholder `[LOGO]` dan `[Nama Website]` sesuai R-23 sampai nama resmi ditentukan).

## Design Read & Three Dials

> Reading this as: utility workspace web app (document conversion and Instagram link media downloader) for everyday desktop and mobile users, in a crisp blue-and-white utilitarian style with a working light/dark theme toggle, dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.

- **ENERGY 1 (Calm / Utilitarian):** Fokus langsung pada alat kerja di atas kanvas tenang tanpa ornamen hero yang mengalihkan perhatian.
- **RHYTHM 2 (Consistent with intentional breaks):** Bagian 1 berpusat pada Kotak Input Pintar (Omnibox), Bagian 2 memakai komposisi asimetris untuk katalog dokumen, Bagian 3 memakai daftar terstruktur horizontal untuk pengunduh media, dan Bagian 4 memakai grid dua kolom untuk ketentuan privasi.
- **MOTION 1 (Hover, active, and functional state transitions only):** Tanpa animasi berulang atau efek melayang. Transisi hanya terjadi untuk umpan balik hover/active, pergantian tab, dan pembaruan status proses, serta berhenti di bawah `prefers-reduced-motion: reduce`.

---

## Alasan Keputusan Desain (R-31)

- **Warna (R-01, R-29):** Memakai perpaduan biru dan putih sesuai arahan pemilik produk (latar putih kebiruan `#F5F8FC`, kartu putih `#FFFFFF`, biru muda `#E0ECFF` untuk penanda proses lokal, dan aksen biru kobalt `#1D4ED8` pada tombol aksi utama serta menu aktif; Mode Gelap memakai biru malam `#0B1120` / `#131C31` dan aksen `#60A5FA`). Tidak memakai gradien biru-ungu generik.
- **Tema Terang & Gelap (R-21, R-34):** Latar putih bersih dipilih sebagai default agar nyaman untuk pekerjaan dokumen, disertai mode gelap bernuansa biru malam bagi pengguna di kondisi minim cahaya.
- **Tipografi (R-06):** `Plus Jakarta Sans` dipilih karena keterbacaan karakter Latin dan bahasa Indonesia yang jelas pada ukuran antarmuka; `IBM Plex Mono` dipakai khusus untuk ekstensi format (`.pdf`, `.docx`, `.mp4`), ukuran berkas, dan URL yang ditempel agar mudah dipindai.
- **Tata Letak (R-05, R-14):** Kotak Input Pintar menjadi satu-satunya fokus utama di layar pertama, sementara katalog alat memakai hierarki asimetris (fitur unggulan `PDF <-> Word` lebih menonjol dibanding utilitas sekunder) agar bobot fitur tidak terasa seragam.
- **Radius & Elevasi (R-11, R-12):** Hanya kontainer Omnibox yang diberi elevasi bayangan halus sebagai permukaan kerja utama (`12px`), sedangkan input/tombol memakai `8px` dan label status memakai `4px` agar hirarki kontrol terbaca jelas.
- **Ikon & Label (R-04, R-09):** Hanya memakai ikon SVG fungsional (dokumen, tautan, unggah, matahari/bulan, peringatan, centang) dan label status fungsional (`Di Browser`, `Server Worker`, `Tahap 2`) tanpa lencana dekoratif di atas `<h1>`.

---

## Token Warna & Verifikasi Kontras WCAG AA (R-25)

Semua pasangan teks dan batas kontrol telah diuji menggunakan `contrast-check.py` (minimum teks normal 4.5:1, teks besar/komponen 3.0:1):

| Peran | Mode Terang | Rasio (Terang) | Mode Gelap | Rasio (Gelap) |
| :--- | :--- | :--- | :--- | :--- |
| Latar Utama | `#F5F8FC` | - | `#0B1120` | - |
| Permukaan Kartu | `#FFFFFF` | - | `#131C31` | - |
| Latar Sidebar Rail | `#EEF4FC` | - | `#0F172A` | - |
| Teks Utama | `#0F172A` | 16.76:1 (bg) / 17.85:1 (kartu) | `#F8FAFC` | 18.00:1 (bg) / 16.21:1 (kartu) |
| Teks Sekunder | `#475569` | 7.11:1 (bg) / 7.58:1 (kartu) | `#94A3B8` | 7.34:1 (bg) / 6.61:1 (kartu) |
| Tombol Aksi Utama (Aksen) | `#1D4ED8` + `#FFFFFF` | 6.70:1 | `#60A5FA` + `#0B1120` | 7.41:1 |
| Label Proses Lokal | `#1E3A8A` di `#E0ECFF` | 8.69:1 | `#BFDBFE` di `#172554` | 10.34:1 |
| Status Error | `#9E1C1C` di `#FDECEC` | 6.97:1 | `#FBB6B6` di `#3B1818` | 9.38:1 |
| Status Berhasil | `#175933` di `#E8F6EE` | 7.50:1 | `#9AE6B4` di `#153221` | 9.50:1 |
| Garis Batas Kontrol | `#64748B` | 4.47:1 (bg) / 4.76:1 (kartu) | `#64748B` | 3.56:1 (kartu) |

---

## Struktur Layar & Breakpoint (R-03)

1. **Ponsel (< 640px):** Navigasi atas ringkas dengan tombol `Menu` berlabel + toggle tema; kontrol Omnibox menumpuk vertikal dengan target sentuh minimal `44x44px`; seluruh grid menjadi satu kolom.
2. **Tablet / Laptop Kecil (640px sampai 960px):** Grid ketentuan dan katalog alat beralih ke komposisi 2 kolom seimbang agar tidak terlalu melebar atau berdesakan.
3. **Desktop (> 960px):** Kontainer terpusat maksimal `1080px`, navigasi horizontal penuh, dan katalog dokumen tampil asimetris (kolom unggulan + daftar alat sekunder).
