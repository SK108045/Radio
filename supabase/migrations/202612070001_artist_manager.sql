BEGIN;

-- Artist slugs are no longer limited to a fixed seed list. Signup still
-- requires a matching, unclaimed row in this server-managed registry.
ALTER TABLE public.sales_artist_registry
  DROP CONSTRAINT IF EXISTS sales_artist_registry_identity_check;

ALTER TABLE public.sales_artist_registry
  DROP CONSTRAINT IF EXISTS sales_artist_registry_slug_format_check;
ALTER TABLE public.sales_artist_registry
  ADD CONSTRAINT sales_artist_registry_slug_format_check
  CHECK (char_length(slug) BETWEEN 1 AND 80 AND slug ~ '^[a-z0-9]+(_[a-z0-9]+)*

ALTER TABLE public.sales_artist_registry
  DROP CONSTRAINT IF EXISTS sales_artist_registry_stage_name_length_check;
ALTER TABLE public.sales_artist_registry
  ADD CONSTRAINT sales_artist_registry_stage_name_length_check
  CHECK (char_length(btrim(stage_name)) BETWEEN 2 AND 80);

-- Create the public artist identity and its private sales registry entry in
-- one transaction. This function is only callable with the server service key.
CREATE OR REPLACE FUNCTION public.sales_create_artist(p_stage_name text, p_slug text)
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
     OR normalized_slug !~ '^[a-z0-9]+(_[a-z0-9]+)*
    RAISE EXCEPTION USING ERRCODE = '22023',
      MESSAGE = 'Artist signup slug is invalid.';
  END IF;

  INSERT INTO public.artists(stage_name, user_id)
  VALUES (normalized_stage_name, NULL)
  RETURNING id INTO created_artist_id;

  INSERT INTO public.sales_artist_registry(
    artist_id, slug, stage_name, is_test, demo_signup_enabled
  )
  VALUES (
    created_artist_id, normalized_slug, normalized_stage_name, false, false
  );

  RETURN QUERY
  SELECT created_artist_id, normalized_slug, normalized_stage_name;
END;
$$;

REVOKE ALL ON FUNCTION public.sales_create_artist(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sales_create_artist(text, text) TO service_role;

COMMIT;
);

ALTER TABLE public.sales_artist_registry
  DROP CONSTRAINT IF EXISTS sales_artist_registry_stage_name_length_check;
ALTER TABLE public.sales_artist_registry
  ADD CONSTRAINT sales_artist_registry_stage_name_length_check
  CHECK (char_length(btrim(stage_name)) BETWEEN 2 AND 80);

-- Create the public artist identity and its private sales registry entry in
-- one transaction. This function is only callable with the server service key.
CREATE OR REPLACE FUNCTION public.sales_create_artist(p_stage_name text, p_slug text)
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
     OR normalized_slug !~ '^[a-z0-9]+(_[a-z0-9]+)*$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023',
      MESSAGE = 'Artist signup slug is invalid.';
  END IF;

  INSERT INTO public.artists(stage_name, user_id)
  VALUES (normalized_stage_name, NULL)
  RETURNING id INTO created_artist_id;

  INSERT INTO public.sales_artist_registry(
    artist_id, slug, stage_name, is_test, demo_signup_enabled
  )
  VALUES (
    created_artist_id, normalized_slug, normalized_stage_name, false, false
  );

  RETURN QUERY
  SELECT created_artist_id, normalized_slug, normalized_stage_name;
END;
$$;

REVOKE ALL ON FUNCTION public.sales_create_artist(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sales_create_artist(text, text) TO service_role;

COMMIT;
 THEN
    RAISE EXCEPTION USING ERRCODE = '22023',
      MESSAGE = 'Artist signup slug is invalid.';
  END IF;

  INSERT INTO public.artists(stage_name, user_id)
  VALUES (normalized_stage_name, NULL)
  RETURNING id INTO created_artist_id;

  INSERT INTO public.sales_artist_registry(
    artist_id, slug, stage_name, is_test, demo_signup_enabled
  )
  VALUES (
    created_artist_id, normalized_slug, normalized_stage_name, false, false
  );

  RETURN QUERY
  SELECT created_artist_id, normalized_slug, normalized_stage_name;
END;
$$;

REVOKE ALL ON FUNCTION public.sales_create_artist(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sales_create_artist(text, text) TO service_role;

COMMIT;
);

ALTER TABLE public.sales_artist_registry
  DROP CONSTRAINT IF EXISTS sales_artist_registry_stage_name_length_check;
ALTER TABLE public.sales_artist_registry
  ADD CONSTRAINT sales_artist_registry_stage_name_length_check
  CHECK (char_length(btrim(stage_name)) BETWEEN 2 AND 80);

-- Create the public artist identity and its private sales registry entry in
-- one transaction. This function is only callable with the server service key.
CREATE OR REPLACE FUNCTION public.sales_create_artist(p_stage_name text, p_slug text)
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
     OR normalized_slug !~ '^[a-z0-9]+(_[a-z0-9]+)*$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023',
      MESSAGE = 'Artist signup slug is invalid.';
  END IF;

  INSERT INTO public.artists(stage_name, user_id)
  VALUES (normalized_stage_name, NULL)
  RETURNING id INTO created_artist_id;

  INSERT INTO public.sales_artist_registry(
    artist_id, slug, stage_name, is_test, demo_signup_enabled
  )
  VALUES (
    created_artist_id, normalized_slug, normalized_stage_name, false, false
  );

  RETURN QUERY
  SELECT created_artist_id, normalized_slug, normalized_stage_name;
END;
$$;

REVOKE ALL ON FUNCTION public.sales_create_artist(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sales_create_artist(text, text) TO service_role;

COMMIT;
