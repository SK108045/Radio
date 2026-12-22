BEGIN;

CREATE TABLE IF NOT EXISTS public.event_ticket_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 140),
  description text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  starts_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'cancelled', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.event_ticket_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.event_ticket_events(id) ON DELETE RESTRICT,
  buyer_name text NOT NULL CHECK (char_length(btrim(buyer_name)) BETWEEN 2 AND 120),
  buyer_email text NOT NULL,
  buyer_phone text NOT NULL,
  ticket_count integer NOT NULL CHECK (ticket_count IN (1, 2)),
  amount_ksh integer NOT NULL CHECK (amount_ksh IN (600, 1000)),
  currency text NOT NULL DEFAULT 'KES' CHECK (currency = 'KES'),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  paystack_reference text NOT NULL UNIQUE,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((ticket_count = 1 AND amount_ksh = 600) OR (ticket_count = 2 AND amount_ksh = 1000))
);

CREATE TABLE IF NOT EXISTS public.event_tickets (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES public.event_ticket_orders(id) ON DELETE RESTRICT,
  event_id uuid NOT NULL REFERENCES public.event_ticket_events(id) ON DELETE RESTRICT,
  ticket_number integer NOT NULL CHECK (ticket_number IN (1, 2)),
  status text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'redeemed', 'cancelled')),
  qr_object_key text NOT NULL UNIQUE,
  redeemed_at timestamptz,
  redeemed_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, ticket_number)
);

CREATE INDEX IF NOT EXISTS event_ticket_events_public_idx
  ON public.event_ticket_events(status, starts_at);
CREATE INDEX IF NOT EXISTS event_ticket_orders_event_idx
  ON public.event_ticket_orders(event_id, created_at DESC);
CREATE INDEX IF NOT EXISTS event_ticket_orders_reference_idx
  ON public.event_ticket_orders(paystack_reference);
CREATE INDEX IF NOT EXISTS event_tickets_event_status_idx
  ON public.event_tickets(event_id, status);

ALTER TABLE public.event_ticket_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_ticket_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_tickets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.event_ticket_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.event_ticket_orders FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.event_tickets FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.event_ticket_events TO service_role;
GRANT ALL ON public.event_ticket_orders TO service_role;
GRANT ALL ON public.event_tickets TO service_role;

CREATE OR REPLACE FUNCTION public.event_ticket_issue_order(
  p_order_id uuid,
  p_reference text,
  p_amount_ksh integer,
  p_ticket_ids uuid[]
)
RETURNS TABLE (
  ticket_id uuid,
  event_id uuid,
  order_id uuid,
  ticket_number integer,
  qr_object_key text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.event_ticket_orders%ROWTYPE;
  v_index integer;
BEGIN
  SELECT * INTO v_order
  FROM public.event_ticket_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ticket order not found.';
  END IF;

  IF v_order.paystack_reference <> p_reference OR v_order.amount_ksh <> p_amount_ksh THEN
    RAISE EXCEPTION 'Payment details do not match this order.';
  END IF;

  IF v_order.payment_status = 'paid' THEN
    RETURN QUERY
      SELECT t.id, t.event_id, t.order_id, t.ticket_number, t.qr_object_key
      FROM public.event_tickets AS t
      WHERE t.order_id = p_order_id
      ORDER BY t.ticket_number;
    RETURN;
  END IF;

  IF v_order.payment_status <> 'pending' THEN
    RAISE EXCEPTION 'This ticket order is not payable.';
  END IF;

  IF COALESCE(cardinality(p_ticket_ids), 0) <> v_order.ticket_count
     OR (SELECT count(DISTINCT ids.ticket_id) FROM unnest(p_ticket_ids) AS ids(ticket_id)) <> v_order.ticket_count THEN
    RAISE EXCEPTION 'The ticket issue count is invalid.';
  END IF;

  UPDATE public.event_ticket_orders
  SET payment_status = 'paid', paid_at = now()
  WHERE id = p_order_id;

  FOR v_index IN 1..v_order.ticket_count LOOP
    INSERT INTO public.event_tickets (
      id, order_id, event_id, ticket_number, qr_object_key
    )
    VALUES (
      p_ticket_ids[v_index], p_order_id, v_order.event_id, v_index,
      'tickets/' || p_ticket_ids[v_index]::text || '.svg'
    );
  END LOOP;

  RETURN QUERY
    SELECT t.id, t.event_id, t.order_id, t.ticket_number, t.qr_object_key
    FROM public.event_tickets AS t
    WHERE t.order_id = p_order_id
    ORDER BY t.ticket_number;
END;
$$;

REVOKE ALL ON FUNCTION public.event_ticket_issue_order(uuid, text, integer, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_ticket_issue_order(uuid, text, integer, uuid[]) TO service_role;

CREATE OR REPLACE FUNCTION public.event_ticket_redeem(
  p_ticket_id uuid,
  p_staff text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ticket public.event_tickets%ROWTYPE;
  v_event_title text;
  v_event_status text;
  v_buyer_name text;
BEGIN
  SELECT t
  INTO v_ticket
  FROM public.event_tickets AS t
  WHERE t.id = p_ticket_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_found');
  END IF;

  SELECT e.title, e.status, o.buyer_name
  INTO v_event_title, v_event_status, v_buyer_name
  FROM public.event_ticket_events AS e
  JOIN public.event_ticket_orders AS o ON o.event_id = e.id
  WHERE e.id = v_ticket.event_id AND o.id = v_ticket.order_id;

  IF v_event_status IN ('cancelled', 'archived') THEN
    RETURN jsonb_build_object('status', 'cancelled', 'ticket_id', v_ticket.id, 'event_title', v_event_title);
  END IF;

  IF v_ticket.status = 'redeemed' THEN
    RETURN jsonb_build_object(
      'status', 'already_redeemed',
      'ticket_id', v_ticket.id,
      'event_title', v_event_title,
      'buyer_name', v_buyer_name,
      'redeemed_at', v_ticket.redeemed_at,
      'redeemed_by', v_ticket.redeemed_by
    );
  END IF;

  IF v_ticket.status <> 'valid' THEN
    RETURN jsonb_build_object('status', 'cancelled', 'ticket_id', v_ticket.id);
  END IF;

  UPDATE public.event_tickets
  SET status = 'redeemed',
      redeemed_at = now(),
      redeemed_by = left(btrim(p_staff), 120)
  WHERE id = p_ticket_id AND status = 'valid';

  RETURN jsonb_build_object(
    'status', 'redeemed',
    'ticket_id', v_ticket.id,
    'ticket_number', v_ticket.ticket_number,
    'event_title', v_event_title,
    'buyer_name', v_buyer_name,
    'redeemed_at', now(),
    'redeemed_by', left(btrim(p_staff), 120)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.event_ticket_redeem(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_ticket_redeem(uuid, text) TO service_role;

COMMIT;
