# One-in-All Website (`[Nama Website]`)

Monorepo untuk website utilitas pengolah dokumen (PDF/Word) dan pengunduh media Instagram publik dengan antarmuka **Header + Sidebar Menu Card dengan Inisial** bertema Biru dan Putih.

## Struktur Direktori

```text
One-In-All/
├── apps/
│   ├── web/                # Frontend PWA + Proxy server (Header, Sidebar Card, Blue/White UI)
│   ├── api/                # Backend API Gateway (validasi URL, magic bytes, rate-limit, antrean job)
│   └── worker/             # Worker terisolasi (adapter Gotenberg/pdf2docx, yt-dlp/ffmpeg, auto-cleanup)
├── packages/
│   └── shared/             # Katalog alat (inisial ALL/PW/WP/GP/KP/IG), tipe Job, validasi bersama
├── DESIGN.md               # Spesifikasi visual & verifikasi kontras WCAG AA
├── docker-compose.yml      # Orkestrasi Redis, Gotenberg, API, Worker, dan Web
└── package.json            # Konfigurasi npm workspaces
```

## Menjalankan Secara Lokal (Node 24)

1. Jalankan seluruh unit dan integration test:
   ```powershell
   npm test
   ```
2. Jalankan Backend API (`http://127.0.0.1:4000`) dan Web App (`http://127.0.0.1:3000`):
   ```powershell
   npm run dev:api
   npm run dev:web
   ```
3. Atau jalankan stack container lengkap dengan Docker:
   ```powershell
   docker compose up --build
   ```
