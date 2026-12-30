-- Initial Supabase / PostgreSQL schema for One-In-All

CREATE TABLE IF NOT EXISTS public.tools (
    id TEXT PRIMARY KEY,
    initial TEXT NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('workspace', 'documents', 'media', 'planned')),
    execution TEXT NOT NULL CHECK (execution IN ('browser', 'worker', 'planned')),
    formats JSONB NOT NULL DEFAULT '[]'::jsonb,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.jobs (
    id UUID PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('document', 'media')),
    tool_id TEXT NOT NULL REFERENCES public.tools(id) ON UPDATE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    progress SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    input_label TEXT NOT NULL,
    output_file_name TEXT,
    output_mime TEXT,
    download_url TEXT,
    artifact_path TEXT,
    expires_in_minutes INTEGER,
    expires_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tools_sort_order
    ON public.tools (sort_order ASC);

CREATE INDEX IF NOT EXISTS idx_jobs_status_expires_at
    ON public.jobs (status, expires_at);

CREATE INDEX IF NOT EXISTS idx_jobs_created_at
    ON public.jobs (created_at DESC);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tools_updated_at ON public.tools;
CREATE TRIGGER trg_tools_updated_at
    BEFORE UPDATE ON public.tools
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at
    BEFORE UPDATE ON public.jobs
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.purge_expired_jobs()
RETURNS BIGINT
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    deleted_count BIGINT;
BEGIN
    DELETE FROM public.jobs
    WHERE expires_at IS NOT NULL AND expires_at <= NOW();

    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;

-- Enable Row Level Security (Supabase best practice)
ALTER TABLE public.tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read of tools catalog" ON public.tools;
CREATE POLICY "Allow public read of tools catalog"
    ON public.tools
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- Seed tool catalog aligned with backend/src/models.rs
INSERT INTO public.tools (id, initial, title, subtitle, description, category, execution, formats, sort_order)
VALUES
    ('omnibox', 'ALL', 'Dashboard Utama', 'Halaman Utama', 'Ringkasan modul pengolah dokumen, pengunduh media Instagram publik, dan status sesi kerja.', 'workspace', 'browser', '[".pdf", ".docx", "URL IG"]'::jsonb, 1),
    ('pdf-to-word', 'PW', 'PDF ke Word', 'Server Worker', 'Ubah berkas PDF menjadi dokumen Word (.docx) yang siap disunting ulang.', 'documents', 'worker', '[".pdf -> .docx"]'::jsonb, 2),
    ('word-to-pdf', 'WP', 'Word ke PDF', 'Server Worker', 'Ekspor dokumen Word (.docx) menjadi PDF siap cetak dengan tata letak terjaga.', 'documents', 'worker', '[".docx -> .pdf"]'::jsonb, 3),
    ('pdf-merge-split', 'GP', 'Gabung & Pisah PDF', 'Di Browser', 'Gabungkan atau ambil halaman tertentu langsung di browser tanpa unggah ke server.', 'documents', 'browser', '["PDF"]'::jsonb, 4),
    ('pdf-compress', 'KP', 'Kompres PDF', 'Server Worker', 'Perkecil ukuran berkas PDF agar lolos batas unggah formulir atau email.', 'documents', 'worker', '["PDF"]'::jsonb, 5),
    ('ig-downloader', 'IG', 'Video & Reels IG', 'Link Akun Publik', 'Ambil video, Reels, atau audio MP3 dari tautan postingan Instagram publik.', 'media', 'worker', '["MP4", "MP3", "JPG"]'::jsonb, 6),
    ('office-to-pdf', 'XL', 'Excel / PPT ke PDF', 'Segera Hadir', 'Konversi spreadsheet dan presentasi ke PDF pada rilis Tahap 2.', 'planned', 'planned', '[".xlsx", ".pptx"]'::jsonb, 7),
    ('social-expand', 'TK', 'TikTok & X', 'Segera Hadir', 'Ekspansi extractor media modular untuk platform video publik tambahan.', 'planned', 'planned', '["MP4", "MP3"]'::jsonb, 8),
    ('ocr-extract', 'OCR', 'Ekstrak Teks OCR', 'Segera Hadir', 'Pengenalan teks dari gambar dan hasil scan dokumen pada rilis Tahap 2.', 'planned', 'planned', '[".png", ".jpg", ".pdf"]'::jsonb, 9)
ON CONFLICT (id) DO UPDATE SET
    initial = EXCLUDED.initial,
    title = EXCLUDED.title,
    subtitle = EXCLUDED.subtitle,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    execution = EXCLUDED.execution,
    formats = EXCLUDED.formats,
    sort_order = EXCLUDED.sort_order;
