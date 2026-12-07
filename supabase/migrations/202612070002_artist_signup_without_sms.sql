BEGIN;

-- All invited artists can claim their still-unclaimed identity using only a
-- unique Kenyan phone number and a password hash. The private signup URL is
-- the invitation; no SMS gateway is involved in account creation.
CREATE OR REPLACE FUNCTION public.sales_claim_artist_no_sms(
  p_slug text,
  p_phone text,
  p_password_hash text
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

  SELECT *
  INTO a
  FROM public.sales_artist_registry
  WHERE slug = p_slug
  FOR UPDATE;

  IF NOT FOUND OR a.claimed_at IS NOT NULL THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Artist signup link is unavailable or already used';
  END IF;

  INSERT INTO public.sales_artist_accounts(artist_id, phone, password_hash)
  VALUES (a.artist_id, p_phone, p_password_hash);

  UPDATE public.sales_artist_registry
  SET claimed_at = now(), demo_signup_enabled = false
  WHERE artist_id = a.artist_id;

  RETURN a.artist_id;
END;
$$;

-- Only the server-side service role may claim an artist identity.
REVOKE ALL ON FUNCTION public.sales_claim_artist_no_sms(text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sales_claim_artist_no_sms(text, text, text)
  TO service_role;

COMMIT;
