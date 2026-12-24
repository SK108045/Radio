import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb, rateLimit } from '@/lib/supabase-admin';
import { EVENT_TICKET_TIERS, type EventTicketType } from '@/lib/event-ticket-tiers';
import { digest } from '@/lib/sales-security';
import { paystackFetch } from '@/lib/radio-backend';
import { hasSalesManagerSession } from '@/lib/sales-manager-auth';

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

function isTicketType(value: string): value is EventTicketType {
  return Object.prototype.hasOwnProperty.call(EVENT_TICKET_TIERS, value);
}

function normalizeMpesaPhone(value: string) {
  const digits = value.replace(/\D/g, '');
  // Paystack's Kenya M-Pesa guide recommends the international +254 format.
  if (/^0[17]\d{8}$/.test(digits)) return `+254${digits.slice(1)}`;
  if (/^[17]\d{8}$/.test(digits)) return `+254${digits}`;
  if (/^254[17]\d{8}$/.test(digits)) return `+${digits}`;
  return '';
}

export async function POST(request: NextRequest) {
  let orderId = '';
  try {
    if (!sameOrigin(request)) return NextResponse.json({ error: 'Open the event page on this website.' }, { status: 403 });
    if (!request.headers.get('content-type')?.startsWith('application/json')) return NextResponse.json({ error: 'Invalid request.' }, { status: 415 });

    const input = await request.json();
    const eventId = typeof input.eventId === 'string' ? input.eventId : '';
    const buyerName = typeof input.buyerName === 'string' ? input.buyerName.trim().replace(/\s+/g, ' ') : '';
    const buyerEmail = typeof input.buyerEmail === 'string' ? input.buyerEmail.trim().toLowerCase() : '';
    const buyerPhoneInput = typeof input.buyerPhone === 'string' ? input.buyerPhone.trim() : '';
    const buyerPhone = normalizeMpesaPhone(buyerPhoneInput);
    const typeInput = typeof input.ticketType === 'string' ? input.ticketType : '';

    if (!/^[0-9a-f-]{36}$/i.test(eventId)) return NextResponse.json({ error: 'Select a valid event.' }, { status: 400 });
    if (buyerName.length < 2 || buyerName.length > 120) return NextResponse.json({ error: 'Enter your full name.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail) || buyerEmail.length > 254) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    if (!buyerPhone) return NextResponse.json({ error: 'Enter a valid Safaricom M-Pesa number, e.g. 0712345678.' }, { status: 400 });
    if (!isTicketType(typeInput)) return NextResponse.json({ error: 'Choose a valid ticket category.' }, { status: 400 });
    if (typeInput === 'payment_test' && !await hasSalesManagerSession()) {
      return NextResponse.json({ error: 'The low-value payment test is restricted to RIENG staff.' }, { status: 403 });
    }

    const ticketType = typeInput;
    const tier = EVENT_TICKET_TIERS[ticketType];
    const clientIp = (request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim() || 'unknown';
    await rateLimit(`event-checkout:${digest(clientIp)}`, 8, 900);

    const { data: event, error: eventError } = await adminDb()
      .from('event_ticket_events').select('id,title,status').eq('id', eventId).eq('status', 'published').maybeSingle();
    if (eventError) throw new Error('Event availability could not be checked.');
    if (!event) return NextResponse.json({ error: 'This event is not available for ticket purchases.' }, { status: 404 });

    const amountKsh = tier.amountKsh;
    const reference = `RIENG-${randomUUID()}`;
    const { data: order, error: orderError } = await adminDb().from('event_ticket_orders').insert({
      event_id: event.id, buyer_name: buyerName, buyer_email: buyerEmail, buyer_phone: buyerPhone,
      ticket_type: ticketType, ticket_count: tier.ticketCount, amount_ksh: amountKsh,
      payment_status: 'pending', paystack_reference: reference,
    }).select('id').single();
    if (orderError || !order) throw new Error('Your ticket order could not be created.');
    orderId = order.id;

    // Paystack's Kenya Charge API triggers an M-Pesa STK push directly.
    const response = await paystackFetch('/charge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: buyerEmail,
        amount: amountKsh * 100,
        currency: 'KES',
        reference,
        mobile_money: { phone: buyerPhone, provider: 'mpesa' },
        metadata: {
          event_order_id: order.id,
          event_id: event.id,
          ticket_type: ticketType,
          ticket_count: tier.ticketCount,
          buyer_name: buyerName,
          custom_fields: [
            { display_name: 'Event', variable_name: 'event_title', value: event.title },
            { display_name: 'Ticket category', variable_name: 'ticket_type', value: tier.label },
            { display_name: 'Tickets', variable_name: 'ticket_count', value: String(tier.ticketCount) },
          ],
        },
      }),
    });
    const payload = await response.json().catch(() => null) as {
      status?: boolean;
      message?: string;
      data?: { reference?: string; status?: string; display_text?: string };
    } | null;

    if (!response.ok || !payload?.status || !payload.data?.reference) {
      await adminDb().from('event_ticket_orders').update({ payment_status: 'failed' }).eq('id', order.id);
      return NextResponse.json({ error: payload?.message || 'M-Pesa STK Push could not be started. Check the number and try again.' }, { status: 502 });
    }

    return NextResponse.json({
      reference: payload.data.reference,
      status: payload.data.status || 'pay_offline',
      displayText: payload.data.display_text || 'Check your phone and enter your M-Pesa PIN to complete payment.',
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (orderId) {
      await adminDb().from('event_ticket_orders').update({ payment_status: 'failed' }).eq('id', orderId);
    }
    const message = error instanceof Error ? error.message : 'The ticket checkout could not be completed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
