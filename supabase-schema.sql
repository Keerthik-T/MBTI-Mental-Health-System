-- Cognitive OS Debugger - Supabase Schema
-- Run this in your Supabase SQL Editor to create/update the system_logs table.

CREATE TABLE IF NOT EXISTS system_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    rant TEXT NOT NULL,
    mbti_type TEXT DEFAULT 'AUTO',
    scores JSONB NOT NULL,
    fault_detected TEXT,
    state_severity TEXT DEFAULT 'nominal',
    mood_score INTEGER CHECK (mood_score >= 1 AND mood_score <= 10),
    stress_score INTEGER CHECK (stress_score >= 1 AND stress_score <= 10),
    triggers TEXT[] DEFAULT '{}',
    patch_notes TEXT,
    grounding_action TEXT,
    patch_applied BOOLEAN DEFAULT false,
    crisis_flagged BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- If upgrading an existing table, safely add new columns:
ALTER TABLE system_logs ADD COLUMN IF NOT EXISTS mbti_type TEXT DEFAULT 'AUTO';
ALTER TABLE system_logs ADD COLUMN IF NOT EXISTS state_severity TEXT DEFAULT 'nominal';
ALTER TABLE system_logs ADD COLUMN IF NOT EXISTS mood_score INTEGER;
ALTER TABLE system_logs ADD COLUMN IF NOT EXISTS stress_score INTEGER;
ALTER TABLE system_logs ADD COLUMN IF NOT EXISTS triggers TEXT[] DEFAULT '{}';
ALTER TABLE system_logs ADD COLUMN IF NOT EXISTS grounding_action TEXT;
ALTER TABLE system_logs ADD COLUMN IF NOT EXISTS patch_applied BOOLEAN DEFAULT false;
ALTER TABLE system_logs ADD COLUMN IF NOT EXISTS crisis_flagged BOOLEAN DEFAULT false;

-- Enable Row Level Security (RLS)
ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;

-- Policies (Supports anonymous UUID sessions & authenticated users)
DROP POLICY IF EXISTS "Allow anonymous insert" ON system_logs;
CREATE POLICY "Allow anonymous insert" ON system_logs
    FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous read" ON system_logs;
CREATE POLICY "Allow anonymous read" ON system_logs
    FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Allow anonymous update" ON system_logs;
CREATE POLICY "Allow anonymous update" ON system_logs
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous delete" ON system_logs;
CREATE POLICY "Allow anonymous delete" ON system_logs
    FOR DELETE
    USING (true);

-- Indexes to optimize history loading and streak queries
CREATE INDEX IF NOT EXISTS idx_system_logs_user_id ON system_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at DESC);
