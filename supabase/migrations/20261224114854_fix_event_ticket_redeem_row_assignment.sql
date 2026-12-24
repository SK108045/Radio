BEGIN;

CREATE OR REPLACE FUNCTION public.event_ticket_redeem(
  p_ticket_id uuid,
  p_staff text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_ticket public.event_tickets%ROWTYPE;
  v_event_title text;
  v_event_status text;
  v_buyer_name text;
BEGIN
  -- Expand the row into its columns. Selecting "t" as one composite
  -- value makes PL/pgSQL try to cast the entire row into the UUID id field.
  SELECT t.*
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
