-- Durable global leaderboard store for Tark on Supabase Postgres.
-- Run once in Supabase Dashboard -> SQL Editor.
-- Uses existing Vercel env vars: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.

CREATE TABLE IF NOT EXISTS public.tark_leaderboard (
  user_id       TEXT PRIMARY KEY,
  handle        TEXT NOT NULL,
  season_id     TEXT NOT NULL,
  season_xp     INTEGER NOT NULL DEFAULT 0 CHECK (season_xp >= 0 AND season_xp <= 250000),
  total_xp      INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0 AND total_xp <= 1000000),
  streak        INTEGER NOT NULL DEFAULT 0 CHECK (streak >= 0 AND streak <= 365),
  attempts      INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 20000),
  hunter_score  DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (hunter_score >= 0 AND hunter_score <= 100),
  hunter_n      INTEGER NOT NULL DEFAULT 0 CHECK (hunter_n >= 0 AND hunter_n <= 20000),
  calib_score   DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (calib_score >= 0 AND calib_score <= 100),
  calib_n       INTEGER NOT NULL DEFAULT 0 CHECK (calib_n >= 0 AND calib_n <= 20000),
  teacher_score DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (teacher_score >= 0 AND teacher_score <= 100),
  teacher_n     INTEGER NOT NULL DEFAULT 0 CHECK (teacher_n >= 0 AND teacher_n <= 20000),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Lock down direct public/anon/authenticated access; only service_role reads/writes via /api/leaderboard.
ALTER TABLE public.tark_leaderboard ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tark_leaderboard FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tark_leaderboard TO service_role;
NOTIFY pgrst, 'reload schema';

CREATE INDEX IF NOT EXISTS tark_leaderboard_season_idx
  ON public.tark_leaderboard (season_id, season_xp DESC, total_xp DESC);
CREATE INDEX IF NOT EXISTS tark_leaderboard_total_idx
  ON public.tark_leaderboard (total_xp DESC, attempts DESC);
CREATE INDEX IF NOT EXISTS tark_leaderboard_streak_idx
  ON public.tark_leaderboard (streak DESC, total_xp DESC);
CREATE INDEX IF NOT EXISTS tark_leaderboard_hunter_idx
  ON public.tark_leaderboard (hunter_score DESC, hunter_n DESC);
CREATE INDEX IF NOT EXISTS tark_leaderboard_calib_idx
  ON public.tark_leaderboard (calib_score DESC, calib_n DESC);
CREATE INDEX IF NOT EXISTS tark_leaderboard_teacher_idx
  ON public.tark_leaderboard (teacher_score DESC, teacher_n DESC);
