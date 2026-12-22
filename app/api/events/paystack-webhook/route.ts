import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabase-admin';
import { storeEventTicketQr } from '@/lib/event-tickets';

export const runtime = 'nodejs';

type PaystackWebhookEvent = {
  event?: string;
  data?: {
    reference?: string;
    status?: string;
    currency?: string;
    amount?: number;
    metadata?: { event_order_id?: string };
  };
};

function validSignature(rawBody: string, signature: string, secret: string) {
  if (!/^[a-f0-9]{128}$/i.test(signature)) return false;
  const expected = createHmac('sha512', secret).update(rawBody).digest();
  const supplied = Buffer.from(signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function POST(request: NextRequest) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const signature = request.headers.get('x-paystack-signature') || '';
  if (!secret) return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 503 });

  const rawBody = await request.text();
  if (!validSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: 'Invalid Paystack signature.' }, { status: 401 });
  }

  let event: PaystackWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PaystackWebhookEvent;
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 });
  }

  if (event.event !== 'charge.success') {
    return NextResponse.json({ received: true });
  }

  const reference = event.data?.reference || '';
  const data = event.data;
  if (!/^RIENG-[A-Za-z0-9-]{20,100}$/.test(reference) || !data) {
    return NextResponse.json({ error: 'Invalid event payment reference.' }, { status: 400 });
  }

  const { data: order, error: orderError } = await adminDb()
    .from('event_ticket_orders')
    .select('id,event_id,ticket_count,amount_ksh,payment_status,paystack_reference')
    .eq('paystack_reference', reference)
    .maybeSingle();

  if (orderError) return NextResponse.json({ error: 'Order lookup failed.' }, { status: 500 });
  if (!order) return NextResponse.json({ received: true, ignored: true });

  if (
    data.status !== 'success' ||
    data.currency !== 'KES' ||
    data.amount !== order.amount_ksh * 100 ||
    data.metadata?.event_order_id !== order.id
  ) {
    return NextResponse.json({ error: 'Payment details do not match the ticket order.' }, { status: 400 });
  }

  const ticketIds = Array.from({ length: order.ticket_count }, () => randomUUID());
  const { data: issued, error: issueError } = await adminDb().rpc('event_ticket_issue_order', {
    p_order_id: order.id,
    p_reference: reference,
    p_amount_ksh: order.amount_ksh,
    p_ticket_ids: ticketIds,
  });

  if (issueError) return NextResponse.json({ error: 'Ticket issuance failed.' }, { status: 500 });

  const tickets = (issued || []) as Array<{ ticket_id: string }>;
  try {
    await Promise.all(tickets.map(ticket => storeEventTicketQr(ticket.ticket_id)));
  } catch {
    // Payment and ticket rows are already safely committed. Returning 500 asks
    // Paystack to retry so QR objects can be persisted after storage recovers.
    return NextResponse.json({ error: 'Ticket QR storage is temporarily unavailable.' }, { status: 500 });
  }

  return NextResponse.json({ received: true, ticketsIssued: tickets.length });
}
