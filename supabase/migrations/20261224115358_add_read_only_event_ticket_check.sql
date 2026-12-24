BEGIN;

CREATE OR REPLACE FUNCTION public.event_ticket_check(
  p_ticket_id uuid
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
  SELECT t.*
  INTO v_ticket
  FROM public.event_tickets AS t
  WHERE t.id = p_ticket_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_found');
  END IF;

  SELECT e.title, e.status, o.buyer_name
  INTO v_event_title, v_event_status, v_buyer_name
  FROM public.event_ticket_events AS e
  JOIN public.event_ticket_orders AS o ON o.event_id = e.id
  WHERE e.id = v_ticket.event_id AND o.id = v_ticket.order_id;

  IF v_event_status IN ('cancelled', 'archived') THEN
    RETURN jsonb_build_object(
      'status', 'cancelled',
      'ticket_id', v_ticket.id,
      'event_title', v_event_title,
      'buyer_name', v_buyer_name,
      'ticket_number', v_ticket.ticket_number
    );
  END IF;

  IF v_ticket.status = 'redeemed' THEN
    RETURN jsonb_build_object(
      'status', 'already_redeemed',
      'ticket_id', v_ticket.id,
      'event_title', v_event_title,
      'buyer_name', v_buyer_name,
      'ticket_number', v_ticket.ticket_number,
      'redeemed_at', v_ticket.redeemed_at,
      'redeemed_by', v_ticket.redeemed_by
    );
  END IF;

  IF v_ticket.status <> 'valid' THEN
    RETURN jsonb_build_object('status', 'cancelled', 'ticket_id', v_ticket.id);
  END IF;

  RETURN jsonb_build_object(
    'status', 'valid',
    'ticket_id', v_ticket.id,
    'ticket_number', v_ticket.ticket_number,
    'event_title', v_event_title,
    'buyer_name', v_buyer_name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.event_ticket_check(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_ticket_check(uuid) TO service_role;

COMMIT;
