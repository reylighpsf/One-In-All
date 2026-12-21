# One-in-All Website (`[Nama Website]`)

Aplikasi utilitas pengolah dokumen (PDF/Word) dan pengunduh media Instagram publik dengan arsitektur terpisah **React (`frontend/`)** dan **Rust (`backend/`)**.

## Struktur Direktori

```text
One-In-All/
├── frontend/                   # React + TypeScript + Vite (Header, Sidebar Card Inisial, Mode Gelap)
│   ├── public/                 # manifest.webmanifest, sw.js
│   ├── src/
│   │   ├── components/         # AppHeader.tsx, SidebarMenu.tsx, SessionHistory.tsx, PolicySection.tsx, workspace/
│   │   ├── hooks/              # useDocumentJob.ts, useMediaJob.ts
│   │   ├── pages/              # Halaman terpisah per folder fitur: ruang-kerja/, alat-dokumen/, unduh-media/
│   │   ├── data/               # fallbackTools.ts
│   │   ├── lib/                # apiClient.ts, fileHelpers.ts, router.tsx
│   │   ├── routes.ts           # Pemetaan URL halaman per fitur (/, /alat-dokumen/*, /unduh-media/*)
│   │   ├── styles/             # tokens.css, layout.css
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── types.ts
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts          # Proxy /api -> backend :4000
│
├── backend/                    # Rust + Axum + Tokio (API, validasi magic bytes, rate-limit, worker plan, cleanup)
│   ├── src/
│   │   ├── config.rs           # Konfigurasi env, batas 25 MB, retensi 20 menit
│   │   ├── lib.rs              # Router Axum + CORS
│   │   ├── main.rs             # Server HTTP (:4000) + loop cleanup
│   │   ├── models.rs           # TOOL_CATALOG (ALL/PW/WP/GP/KP/IG), JobRecord
│   │   ├── processors.rs       # Planner Gotenberg/pdf2docx/gs & yt-dlp/ffmpeg
│   │   ├── queue.rs            # JobQueue
│   │   ├── rate_limit.rs       # IpRateLimiter
│   │   ├── routes.rs           # Handler endpoint REST
│   │   ├── storage.rs          # TempStorage + purge_expired_artifacts
│   │   └── validators.rs       # Validasi URL IG & magic bytes PDF/DOCX
│   ├── tests/
│   │   └── api_tests.rs        # Integration tests Axum
│   ├── Cargo.toml
│   └── Dockerfile
│
├── DESIGN.md                   # Spesifikasi visual Mode Gelap (Biru Malam & Putih) & verifikasi WCAG AA
├── docker-compose.yml          # Layanan: redis, gotenberg, backend, frontend
└── .env.example
```

## Menjalankan Secara Lokal

1. Jalankan test dan server **Backend (Rust)** di `http://127.0.0.1:4000`:
   ```powershell
   cd backend
   cargo test
   cargo run
   ```
2. Pada terminal lain, instal dependensi, build, dan jalankan **Frontend (React + Vite)** di `http://127.0.0.1:3000`:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. Atau jalankan seluruh layanan dengan Docker:
   ```powershell
   docker compose up --build
   ```
