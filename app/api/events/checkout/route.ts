import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb, rateLimit } from '@/lib/supabase-admin';
import { EVENT_TICKET_PRICES } from '@/lib/event-tickets';
import { digest } from '@/lib/sales-security';

export const runtime = 'nodejs';

function sameOrigin(request: NextRequest) {
  try {
    const origin = new URL(request.headers.get('origin') || '');
    const protocol = request.headers.get('x-forwarded-proto') === 'https' ? 'https:' : request.nextUrl.protocol;
    return origin.origin === `${protocol}//${request.headers.get('host')}`;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!sameOrigin(request)) return NextResponse.json({ error: 'Open the event page on this website.' }, { status: 403 });
    if (!request.headers.get('content-type')?.startsWith('application/json')) {
      return NextResponse.json({ error: 'Invalid request.' }, { status: 415 });
    }

    const input = await request.json();
    const eventId = typeof input.eventId === 'string' ? input.eventId : '';
    const buyerName = typeof input.buyerName === 'string' ? input.buyerName.trim().replace(/\s+/g, ' ') : '';
    const buyerEmail = typeof input.buyerEmail === 'string' ? input.buyerEmail.trim().toLowerCase() : '';
    const buyerPhone = typeof input.buyerPhone === 'string' ? input.buyerPhone.replace(/[\s()-]/g, '') : '';
    const ticketCount = Number(input.ticketCount) as 1 | 2;

    if (!/^[0-9a-f-]{36}$/i.test(eventId)) return NextResponse.json({ error: 'Select a valid event.' }, { status: 400 });
    if (buyerName.length < 2 || buyerName.length > 120) return NextResponse.json({ error: 'Enter your full name.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail) || buyerEmail.length > 254) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    if (!/^\+?\d{9,15}$/.test(buyerPhone)) return NextResponse.json({ error: 'Enter a valid phone number.' }, { status: 400 });
    if (ticketCount !== 1 && ticketCount !== 2) return NextResponse.json({ error: 'Choose one or two tickets.' }, { status: 400 });

    const forwardedFor = request.headers.get('x-forwarded-for') || 'unknown';
    const clientIp = forwardedFor.split(',')[0].trim() || 'unknown';
    await rateLimit(`event-checkout:${digest(clientIp)}`, 8, 900);

    const { data: event, error: eventError } = await adminDb()
      .from('event_ticket_events')
      .select('id,title,status')
      .eq('id', eventId)
      .eq('status', 'published')
      .maybeSingle();

    if (eventError) throw new Error('Event availability could not be checked.');
    if (!event) return NextResponse.json({ error: 'This event is not available for ticket purchases.' }, { status: 404 });

    const amountKsh = EVENT_TICKET_PRICES[ticketCount];
    const reference = `RIENG-${randomUUID()}`;
    const { data: order, error: orderError } = await adminDb()
      .from('event_ticket_orders')
      .insert({
        event_id: event.id,
        buyer_name: buyerName,
        buyer_email: buyerEmail,
        buyer_phone: buyerPhone,
        ticket_count: ticketCount,
        amount_ksh: amountKsh,
        payment_status: 'pending',
        paystack_reference: reference,
      })
      .select('id')
      .single();

    if (orderError || !order) throw new Error('Your ticket order could not be created.');

    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      await adminDb().from('event_ticket_orders').update({ payment_status: 'failed' }).eq('id', order.id);
      return NextResponse.json({ error: 'Ticket payments are temporarily unavailable. Please contact RIENG.' }, { status: 503 });
    }

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: buyerEmail,
        amount: amountKsh * 100,
        currency: 'KES',
        reference,
        phone: buyerPhone,
        callback_url: `${request.nextUrl.origin}/events/confirmation?reference=${encodeURIComponent(reference)}`,
        metadata: {
          event_order_id: order.id,
          event_id: event.id,
          ticket_count: ticketCount,
          custom_fields: [
            { display_name: 'Event', variable_name: 'event_title', value: event.title },
            { display_name: 'Tickets', variable_name: 'ticket_count', value: String(ticketCount) },
          ],
        },
        channels: ['card', 'mobile_money', 'ussd', 'bank_transfer'],
      }),
      cache: 'no-store',
    });

    const payload = await response.json().catch(() => null) as { status?: boolean; message?: string; data?: { authorization_url?: string } } | null;
    if (!response.ok || !payload?.status || !payload.data?.authorization_url) {
      await adminDb().from('event_ticket_orders').update({ payment_status: 'failed' }).eq('id', order.id);
      return NextResponse.json({ error: payload?.message || 'Payment could not be started. Please try again.' }, { status: 502 });
    }

    return NextResponse.json({ authorizationUrl: payload.data.authorization_url }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The ticket checkout could not be completed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
