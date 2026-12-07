BEGIN;

ALTER TABLE public.sales_artist_registry
  ADD COLUMN IF NOT EXISTS invite_token_hash text;

ALTER TABLE public.sales_artist_registry
  DROP CONSTRAINT IF EXISTS sales_artist_registry_invite_token_hash_check;
ALTER TABLE public.sales_artist_registry
  ADD CONSTRAINT sales_artist_registry_invite_token_hash_check
  CHECK (
    invite_token_hash IS NULL
    OR invite_token_hash ~ '^[a-f0-9]{64}$'
  );

-- Replace the bare-slug claim function with a private invite-token check.
DROP FUNCTION IF EXISTS public.sales_claim_artist_no_sms(text, text, text);

CREATE OR REPLACE FUNCTION public.sales_claim_artist_no_sms(
  p_slug text,
  p_phone text,
  p_password_hash text,
  p_invite_token_hash text
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  a public.sales_artist_registry;
BEGIN
  IF p_slug IS NULL OR p_slug !~ '^[a-z0-9]+(_[a-z0-9]+)*$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid artist signup link';
  END IF;

  IF p_phone IS NULL OR p_phone !~ '^0[17][0-9]{8}$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Enter a valid Kenyan phone number';
  END IF;

  IF p_password_hash IS NULL
     OR p_password_hash !~ '^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid password hash';
  END IF;

  IF p_invite_token_hash IS NULL OR p_invite_token_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid or expired artist invitation';
  END IF;

  SELECT *
  INTO a
  FROM public.sales_artist_registry
  WHERE slug = p_slug
  FOR UPDATE;

  IF NOT FOUND
     OR a.claimed_at IS NOT NULL
     OR a.invite_token_hash IS NULL
     OR a.invite_token_hash <> p_invite_token_hash THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Artist invitation is invalid, expired or already used';
  END IF;

  INSERT INTO public.sales_artist_accounts(artist_id, phone, password_hash)
  VALUES (a.artist_id, p_phone, p_password_hash);

  UPDATE public.sales_artist_registry
  SET claimed_at = now(),
      demo_signup_enabled = false,
      invite_token_hash = NULL
  WHERE artist_id = a.artist_id;

  RETURN a.artist_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.sales_create_artist_with_invite(
  p_stage_name text,
  p_slug text,
  p_invite_token_hash text
)
RETURNS TABLE (artist_id uuid, slug text, stage_name text)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  normalized_stage_name text;
  normalized_slug text;
  created_artist_id uuid;
BEGIN
  normalized_stage_name := regexp_replace(btrim(p_stage_name), '\s+', ' ', 'g');
  normalized_slug := lower(btrim(p_slug));

  IF normalized_stage_name IS NULL
     OR char_length(normalized_stage_name) < 2
     OR char_length(normalized_stage_name) > 80 THEN
    RAISE EXCEPTION USING ERRCODE = '22023',
      MESSAGE = 'Artist name must be between 2 and 80 characters.';
  END IF;

  IF normalized_slug IS NULL
     OR char_length(normalized_slug) > 80
     OR normalized_slug !~ '^[a-z0-9]+(_[a-z0-9]+)*$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023',
      MESSAGE = 'Artist signup slug is invalid.';
  END IF;

  IF p_invite_token_hash IS NULL
     OR p_invite_token_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023',
      MESSAGE = 'Artist invitation token is invalid.';
  END IF;

  INSERT INTO public.artists(stage_name, user_id)
  VALUES (normalized_stage_name, NULL)
  RETURNING id INTO created_artist_id;

  INSERT INTO public.sales_artist_registry(
    artist_id, slug, stage_name, is_test, demo_signup_enabled, invite_token_hash
  )
  VALUES (
    created_artist_id, normalized_slug, normalized_stage_name, false, false,
    p_invite_token_hash
  );

  RETURN QUERY
  SELECT created_artist_id, normalized_slug, normalized_stage_name;
END;
$$;

-- Rotate a pending artist's invitation via a separate server-side update.
REVOKE ALL ON FUNCTION public.sales_claim_artist_no_sms(text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sales_claim_artist_no_sms(text, text, text, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.sales_create_artist_with_invite(text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sales_create_artist_with_invite(text, text, text)
  TO service_role;

COMMIT;
