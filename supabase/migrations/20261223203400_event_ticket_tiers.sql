BEGIN;

ALTER TABLE public.event_ticket_orders
  ADD COLUMN IF NOT EXISTS ticket_type text;

ALTER TABLE public.event_ticket_orders
  DROP CONSTRAINT IF EXISTS event_ticket_orders_amount_ksh_check,
  DROP CONSTRAINT IF EXISTS event_ticket_orders_check,
  DROP CONSTRAINT IF EXISTS event_ticket_orders_ticket_count_check;

ALTER TABLE public.event_ticket_orders
  ADD CONSTRAINT event_ticket_orders_ticket_type_check
    CHECK (ticket_type IS NULL OR ticket_type IN ('advance', 'couple', 'vip', 'group_of_5', 'table_of_5')),
  ADD CONSTRAINT event_ticket_orders_ticket_count_check CHECK (ticket_count IN (1, 2, 5)),
  ADD CONSTRAINT event_ticket_orders_amount_ksh_check CHECK (amount_ksh IN (600, 700, 1000, 1300, 2500, 3000, 10000)),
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
  );

ALTER TABLE public.event_tickets DROP CONSTRAINT IF EXISTS event_tickets_ticket_number_check;
ALTER TABLE public.event_tickets ADD CONSTRAINT event_tickets_ticket_number_check CHECK (ticket_number BETWEEN 1 AND 5);

COMMIT;
