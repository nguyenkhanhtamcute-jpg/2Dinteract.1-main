/*
# Create practice_sessions table

1. New Tables
- `practice_sessions` — one row per completed speaking exercise.
  - `id` (uuid, primary key, defaults to gen_random_uuid())
  - `topic` (text, not null) — topic name, e.g. "Travel"
  - `prompt` (text, not null) — the question/prompt the user answered
  - `transcript` (text, not null) — speech-to-text transcript of the attempt
  - `score` (integer, not null) — overall score 0-100
  - `fluency_wpm` (numeric) — words per minute achieved
  - `word_count` (integer) — number of words spoken
  - `filler_count` (integer) — filler words detected (um, uh, ...)
  - `duration_seconds` (numeric) — length of the recording
  - `created_at` (timestamptz, default now())

2. Security
- This app has no sign-in: it is a single-tenant, shared-device practice tool.
- Enable RLS on `practice_sessions`.
- Grant SELECT, INSERT, DELETE to `anon` + `authenticated` (app also offers
  clearing history) and allow anon + authenticated full CRUD because the data
  is intentionally shared/local to this app instance.
- Grant `service_role` access for server-side maintenance.
*/

CREATE TABLE IF NOT EXISTS practice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL,
  prompt text NOT NULL,
  transcript text NOT NULL,
  score integer NOT NULL CHECK (score >= 0 AND score <= 100),
  fluency_wpm numeric,
  word_count integer,
  filler_count integer,
  duration_seconds numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE practice_sessions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON practice_sessions TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON practice_sessions TO service_role;

DROP POLICY IF EXISTS "sessions_select" ON practice_sessions;
CREATE POLICY "sessions_select" ON practice_sessions
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "sessions_insert" ON practice_sessions;
CREATE POLICY "sessions_insert" ON practice_sessions
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "sessions_delete" ON practice_sessions;
CREATE POLICY "sessions_delete" ON practice_sessions
FOR DELETE
TO anon, authenticated
USING (true);
