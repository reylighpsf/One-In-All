# DESIGN.md: Konsep UI Website Utilitas One-in-All (`[Nama Website]`)

> Status: **Konsep Desain UI & Prototipe Interaktif** (nama brand dan logo masih menggunakan placeholder `[LOGO]` dan `[Nama Website]` sesuai R-23 sampai nama resmi ditentukan).

## Design Read & Three Dials

> Reading this as: utility workspace web app (document conversion and Instagram link media downloader) for everyday desktop and mobile users, in a dark navy-blue and crisp-white utilitarian style (dark mode only), dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.

- **ENERGY 1 (Calm / Utilitarian):** Fokus langsung pada alat kerja di atas kanvas tenang tanpa ornamen hero yang mengalihkan perhatian.
- **RHYTHM 2 (Consistent with intentional breaks):** Bagian 1 berpusat pada Kotak Input Pintar (Omnibox), Bagian 2 memakai komposisi asimetris untuk katalog dokumen, Bagian 3 memakai daftar terstruktur horizontal untuk pengunduh media, dan Bagian 4 memakai grid dua kolom untuk ketentuan privasi.
- **MOTION 1 (Hover, active, and functional state transitions only):** Tanpa animasi berulang atau efek melayang. Transisi hanya terjadi untuk umpan balik hover/active, pergantian tab, dan pembaruan status proses, serta berhenti di bawah `prefers-reduced-motion: reduce`.

---

## Alasan Keputusan Desain (R-31)

- **Warna (R-01, R-29):** Memakai perpaduan biru malam (`#0B1120` latar utama, `#131C31` kartu kerja, `#0F172A` sidebar) dengan teks putih bersih (`#F8FAFC`) dan aksen biru cerah (`#60A5FA` untuk tombol aksi utama, fokus keyboard, dan menu aktif; `#172554` / `#BFDBFE` untuk penanda proses lokal). Tidak memakai gradien biru-ungu generik.
- **Tema Gelap Tetap (R-21):** Mode gelap tunggal dipilih sesuai arahan pemilik produk, tanpa tombol pengalih terang/gelap.
- **Tipografi (R-06):** `Plus Jakarta Sans` dipilih karena keterbacaan karakter Latin dan bahasa Indonesia yang jelas pada ukuran antarmuka; `IBM Plex Mono` dipakai khusus untuk ekstensi format (`.pdf`, `.docx`, `.mp4`), ukuran berkas, dan URL yang ditempel agar mudah dipindai.
- **Tata Letak (R-05, R-14):** Kotak Input Pintar menjadi satu-satunya fokus utama di layar pertama, sementara katalog alat memakai hierarki asimetris (fitur unggulan `PDF <-> Word` lebih menonjol dibanding utilitas sekunder) agar bobot fitur tidak terasa seragam.
- **Radius & Elevasi (R-11, R-12):** Hanya kontainer Omnibox yang diberi elevasi bayangan halus sebagai permukaan kerja utama (`12px`), sedangkan input/tombol memakai `8px` dan label status memakai `4px` agar hirarki kontrol terbaca jelas.
- **Ikon & Label (R-04, R-09):** Hanya memakai ikon SVG fungsional (dokumen, tautan, unggah, matahari/bulan, peringatan, centang) dan label status fungsional (`Di Browser`, `Server Worker`, `Tahap 2`) tanpa lencana dekoratif di atas `<h1>`.

---

## Token Warna & Verifikasi Kontras WCAG AA (R-25)

Semua pasangan teks dan batas kontrol telah diuji menggunakan `contrast-check.py` (minimum teks normal 4.5:1, teks besar/komponen 3.0:1):

| Peran | Nilai Warna (Mode Gelap) | Rasio Kontras |
| :--- | :--- | :--- |
| Latar Utama | `#0B1120` | - |
| Permukaan Kartu | `#131C31` | - |
| Latar Sidebar Rail | `#0F172A` | - |
| Teks Utama | `#F8FAFC` | 18.00:1 (bg) / 16.21:1 (kartu) |
| Teks Sekunder | `#94A3B8` | 7.34:1 (bg) / 6.61:1 (kartu) |
| Tombol Aksi Utama (Aksen) | `#60A5FA` + `#0B1120` | 7.41:1 |
| Label Proses Lokal | `#BFDBFE` di `#172554` | 10.34:1 |
| Status Error | `#FBB6B6` di `#3B1818` | 9.38:1 |
| Status Berhasil | `#9AE6B4` di `#153221` | 9.50:1 |
| Garis Batas Kontrol | `#64748B` | 3.56:1 (kartu) |

---

## Struktur Layar & Breakpoint (R-03)

1. **Ponsel (< 640px):** Navigasi atas ringkas dengan tombol `Menu` berlabel untuk membuka laci kartu menu sidebar; kontrol Omnibox menumpuk vertikal dengan target sentuh minimal `44x44px`; seluruh grid menjadi satu kolom.
2. **Tablet / Laptop Kecil (640px sampai 960px):** Grid ketentuan dan katalog alat beralih ke komposisi 2 kolom seimbang agar tidak terlalu melebar atau berdesakan.
3. **Desktop (> 960px):** Kontainer terpusat maksimal `1080px`, navigasi horizontal penuh, dan katalog dokumen tampil asimetris (kolom unggulan + daftar alat sekunder).
