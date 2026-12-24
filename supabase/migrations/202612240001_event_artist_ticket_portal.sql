BEGIN;

-- The staff-only payment test uses KSh 3, Paystack's documented minimum KES charge.
ALTER TABLE public.event_ticket_orders
  DROP CONSTRAINT IF EXISTS event_ticket_orders_ticket_type_check,
  DROP CONSTRAINT IF EXISTS event_ticket_orders_amount_ksh_check,
  DROP CONSTRAINT IF EXISTS event_ticket_orders_tier_check;

ALTER TABLE public.event_ticket_orders
  ADD CONSTRAINT event_ticket_orders_ticket_type_check
    CHECK (ticket_type IS NULL OR ticket_type IN ('advance', 'couple', 'vip', 'group_of_5', 'table_of_5', 'payment_test')),
  ADD CONSTRAINT event_ticket_orders_amount_ksh_check
    CHECK (amount_ksh IN (3, 600, 700, 1000, 1300, 2500, 3000, 10000)),
  ADD CONSTRAINT event_ticket_orders_tier_check CHECK (
    (
      ticket_type IS NULL AND (
        (ticket_count = 1 AND amount_ksh = 600)
        OR (ticket_count = 2 AND amount_ksh = 1000)
      )
    )
    OR (ticket_type = 'advance' AND ticket_count = 1 AND amount_ksh = 700)
    OR (ticket_type = 'couple' AND ticket_count = 2 AND amount_ksh = 1000)
    OR (ticket_type = 'vip' AND ticket_count = 1 AND amount_ksh = 2500)
    OR (ticket_type = 'group_of_5' AND ticket_count = 5 AND amount_ksh = 3000)
    OR (ticket_type = 'table_of_5' AND ticket_count = 5 AND amount_ksh = 10000)
    OR (ticket_type = 'payment_test' AND ticket_count = 1 AND amount_ksh = 3)
  );

CREATE TABLE IF NOT EXISTS public.event_ticket_event_artists (
  event_id uuid NOT NULL REFERENCES public.event_ticket_events(id) ON DELETE CASCADE,
  artist_id uuid NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, artist_id)
);

CREATE INDEX IF NOT EXISTS event_ticket_event_artists_artist_idx
  ON public.event_ticket_event_artists(artist_id, event_id);

ALTER TABLE public.event_ticket_event_artists ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_ticket_event_artists FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.event_ticket_event_artists TO service_role;

-- Link only the two artists performing at this event to the event-level totals.
INSERT INTO public.event_ticket_event_artists(event_id, artist_id)
SELECT e.id, r.artist_id
FROM public.event_ticket_events e
JOIN public.sales_artist_registry r ON r.slug IN ('metro_stunna', 'only_mo')
WHERE e.slug = 'metro-stunna-only-mo-catalogue-listening-parley'
ON CONFLICT DO NOTHING;

COMMIT;
