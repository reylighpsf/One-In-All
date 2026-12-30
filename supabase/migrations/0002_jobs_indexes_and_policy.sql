-- Add covering index on public.jobs(tool_id) and explicit service_role RLS policy

CREATE INDEX IF NOT EXISTS idx_jobs_tool_id
    ON public.jobs (tool_id);

DROP POLICY IF EXISTS "Service role full access to jobs" ON public.jobs;
CREATE POLICY "Service role full access to jobs"
    ON public.jobs
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
