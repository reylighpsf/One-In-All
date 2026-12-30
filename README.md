# One-in-All Website (`ALL IN ONE`)

Aplikasi utilitas pengolah dokumen (PDF/Word) dan pengunduh media Instagram publik dengan arsitektur terpisah **React (`frontend/`)**, **Rust (`backend/`)**, dan **Supabase PostgreSQL (`supabase/`)**.

## Struktur Direktori

```text
One-In-All/
├── frontend/                   # React + TypeScript + Vite (Dashboard Utama, Sidebar Card Inisial, Mode Gelap)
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
├── backend/                    # Rust + Axum + Tokio + SQLx (API, validasi magic bytes, rate-limit, worker plan, cleanup)
│   ├── src/
│   │   ├── config.rs           # Konfigurasi env (.env / Supabase), batas 25 MB, retensi 20 menit
│   │   ├── db.rs               # Koneksi Supabase PostgreSQL, migrasi otomatis, query tools & jobs
│   │   ├── lib.rs              # Router Axum + CORS
│   │   ├── main.rs             # Server HTTP (:4000) + loop cleanup
│   │   ├── models.rs           # ToolDefinition, JobRecord
│   │   ├── processors.rs       # Planner Gotenberg/pdf2docx/gs & yt-dlp/ffmpeg
│   │   ├── queue.rs            # JobQueue (sinkronisasi memori + Supabase jobs)
│   │   ├── rate_limit.rs       # IpRateLimiter
│   │   ├── routes.rs           # Handler endpoint REST (/api/health, /api/tools, /api/jobs)
│   │   ├── storage.rs          # TempStorage + purge_expired_artifacts + purge_expired_jobs
│   │   └── validators.rs       # Validasi URL IG & magic bytes PDF/DOCX
│   ├── tests/
│   │   └── api_tests.rs        # Integration tests Axum
│   ├── Cargo.toml
│   └── Dockerfile
│
├── supabase/                   # Konfigurasi & migrasi database Supabase PostgreSQL
│   ├── config.toml             # Konfigurasi proyek lokal Supabase CLI
│   └── migrations/
│       └── 0001_initial_schema.sql  # Tabel public.tools, public.jobs, RLS, trigger, dan purge_expired_jobs()
│
├── DESIGN.md                   # Spesifikasi visual Mode Gelap (Biru Malam & Putih) & verifikasi WCAG AA
├── docker-compose.yml          # Layanan: redis, gotenberg, backend, frontend
└── .env.example
```

## Konfigurasi Database Supabase

1. Salin `.env.example` menjadi `.env` di root proyek (`One-In-All/.env`):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Isi variabel Supabase dari Dashboard proyek Supabase Anda (`Project Settings > Database` & `API`):
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DATABASE_URL` (format `postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres?sslmode=require`, atau pooler port `:6543`)
3. Saat `cargo run` dijalankan, backend otomatis terhubung ke Supabase PostgreSQL dan menjalankan migrasi `supabase/migrations/0001_initial_schema.sql` (`SUPABASE_RUN_MIGRATIONS=true`), atau Anda dapat menjalankan file SQL tersebut langsung lewat **Supabase SQL Editor** / `supabase db push`.
   - Jika `DATABASE_URL` belum diisi, backend tetap berjalan dengan mode `memory-fallback` (terlihat pada `GET /api/health`).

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
