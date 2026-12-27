-- Durable atomic rate-limit & daily quota store for Tark on Supabase Postgres.
-- Run once in Supabase Dashboard -> SQL Editor.
-- Set Vercel Production env var: SUPABASE_SERVICE_ROLE_KEY (never VITE_*).

CREATE TABLE IF NOT EXISTS public.tark_rate_limits (
  bucket_key TEXT NOT NULL,
  window_id  TEXT NOT NULL,
  count      INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (bucket_key, window_id)
);

-- Lock down direct public/anon/authenticated access; only service_role calls the RPCs.
ALTER TABLE public.tark_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tark_rate_limits FROM PUBLIC, anon, authenticated;

CREATE INDEX IF NOT EXISTS tark_rate_limits_expires_idx
  ON public.tark_rate_limits (expires_at);

CREATE OR REPLACE FUNCTION public.tark_consume_quotas(p_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_len INTEGER;
  v_item JSONB;
  v_key TEXT;
  v_win TEXT;
  v_lim INTEGER;
  v_cost INTEGER;
  v_ttl INTEGER;
  v_cur INTEGER;
  v_counts INTEGER[] := ARRAY[]::INTEGER[];
  v_idx INTEGER;
  v_j INTEGER;
  v_failed INTEGER := -1;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'p_items must be a JSON array';
  END IF;
  v_len := jsonb_array_length(p_items);
  IF v_len = 0 OR v_len > 20 THEN
    RAISE EXCEPTION 'p_items length must be between 1 and 20';
  END IF;

  -- Upsert window rows in deterministic sorted order to prevent deadlocks.
  FOR v_item IN
    SELECT value FROM jsonb_array_elements(p_items) AS t(value)
    ORDER BY value->>'bucket_key', value->>'window_id'
  LOOP
    v_key := v_item->>'bucket_key';
    v_win := v_item->>'window_id';
    v_ttl := GREATEST(1, LEAST(172800, (v_item->>'ttl_sec')::INTEGER));
    INSERT INTO public.tark_rate_limits (bucket_key, window_id, count, expires_at)
    VALUES (v_key, v_win, 0, v_now + make_interval(secs => v_ttl))
    ON CONFLICT (bucket_key, window_id) DO UPDATE
      SET count = 0,
          expires_at = v_now + make_interval(secs => v_ttl)
      WHERE public.tark_rate_limits.expires_at <= v_now;
  END LOOP;

  -- Lock only target rows in deterministic sorted order (safe on all Postgres versions).
  PERFORM 1
  FROM public.tark_rate_limits r
  WHERE (r.bucket_key, r.window_id) IN (
    SELECT value->>'bucket_key', value->>'window_id'
    FROM jsonb_array_elements(p_items) AS t(value)
  )
  ORDER BY r.bucket_key, r.window_id
  FOR UPDATE OF r;

  FOR v_idx IN 0..(v_len - 1) LOOP
    v_item := p_items->v_idx;
    v_key := v_item->>'bucket_key';
    v_win := v_item->>'window_id';
    v_lim := (v_item->>'lim')::INTEGER;
    v_cost := GREATEST(1, (v_item->>'cost')::INTEGER);

    SELECT count INTO v_cur
    FROM public.tark_rate_limits
    WHERE bucket_key = v_key AND window_id = v_win;

    v_cur := COALESCE(v_cur, 0);
    IF v_cur + v_cost > v_lim THEN
      v_failed := v_idx;
      v_counts := ARRAY[]::INTEGER[];
      FOR v_j IN 0..(v_len - 1) LOOP
        v_item := p_items->v_j;
        SELECT COALESCE(count, 0) INTO v_cur
        FROM public.tark_rate_limits
        WHERE bucket_key = v_item->>'bucket_key'
          AND window_id = v_item->>'window_id'
          AND expires_at > v_now;
        v_counts := array_append(v_counts, COALESCE(v_cur, 0));
      END LOOP;
      RETURN jsonb_build_object(
        'ok', FALSE,
        'failed_index', v_failed,
        'counts', to_jsonb(v_counts)
      );
    END IF;
    v_counts := array_append(v_counts, v_cur + v_cost);
  END LOOP;

  FOR v_idx IN 0..(v_len - 1) LOOP
    v_item := p_items->v_idx;
    v_key := v_item->>'bucket_key';
    v_win := v_item->>'window_id';
    v_cost := GREATEST(1, (v_item->>'cost')::INTEGER);
    UPDATE public.tark_rate_limits
    SET count = count + v_cost
    WHERE bucket_key = v_key AND window_id = v_win;
  END LOOP;

  -- Opportunistic bounded cleanup of expired rows without blocking other writers.
  DELETE FROM public.tark_rate_limits
  WHERE (bucket_key, window_id) IN (
    SELECT bucket_key, window_id
    FROM public.tark_rate_limits
    WHERE expires_at <= v_now
    LIMIT 200
    FOR UPDATE SKIP LOCKED
  );

  RETURN jsonb_build_object(
    'ok', TRUE,
    'failed_index', -1,
    'counts', to_jsonb(v_counts)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.tark_read_quotas(p_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_item JSONB;
  v_cur INTEGER;
  v_counts INTEGER[] := ARRAY[]::INTEGER[];
BEGIN
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) AS t(value) LOOP
    SELECT count INTO v_cur
    FROM public.tark_rate_limits
    WHERE bucket_key = v_item->>'bucket_key'
      AND window_id = v_item->>'window_id'
      AND expires_at > v_now;
    v_counts := array_append(v_counts, COALESCE(v_cur, 0));
  END LOOP;
  RETURN to_jsonb(v_counts);
END;
$$;

REVOKE ALL ON FUNCTION public.tark_consume_quotas(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tark_read_quotas(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tark_consume_quotas(JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.tark_read_quotas(JSONB) TO service_role;
