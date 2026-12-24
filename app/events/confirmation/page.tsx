import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { adminDb } from '@/lib/supabase-admin';
import { EVENT_TICKET_TIERS, type EventTicketType } from '@/lib/event-ticket-tiers';
import { makeEventTicketQrSvg, storeEventTicketQr } from '@/lib/event-tickets';
import { paystackFetch } from '@/lib/radio-backend';
import { CheckCircle2, CircleAlert, LoaderCircle, Ticket } from 'lucide-react';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type PageProps = {
  searchParams: Promise<{ reference?: string }>;
};

type IssuedTicket = {
  ticket_id: string;
  ticket_number: number;
  qr_object_key: string;
};

type VerifyPayload = {
  status?: boolean;
  message?: string;
  data?: {
    status?: string;
    reference?: string;
    currency?: string;
    amount?: number;
    metadata?: { event_order_id?: string };
  };
};

export default async function EventConfirmationPage({ searchParams }: PageProps) {
  const { reference = '' } = await searchParams;
  let state: 'invalid' | 'pending' | 'failed' | 'paid' = 'invalid';
  let message = 'The payment reference is missing or invalid.';
  let eventTitle = '';
  let ticketTierLabel = '';
  let buyerName = '';
  let amount = 0;
  let tickets: Array<{ id: string; number: number; qrUrl: string }> = [];
  let qrError = '';

  if (/^RIENG-[A-Za-z0-9-]{20,100}$/.test(reference)) {
    try {
      const db = adminDb();
      const { data: order, error: orderError } = await db
        .from('event_ticket_orders')
        .select('id,event_id,buyer_name,ticket_type,ticket_count,amount_ksh,payment_status,paystack_reference')
        .eq('paystack_reference', reference)
        .maybeSingle();

      if (orderError) throw new Error('Your order could not be loaded. Please refresh this page.');
      if (!order) throw new Error('No ticket order matches this payment reference.');

      const response = await paystackFetch(`/transaction/verify/${encodeURIComponent(reference)}`);
      const paymentPayload = await response.json().catch(() => null) as VerifyPayload | null;
      const payment = paymentPayload?.data;

      if (!response.ok || !paymentPayload?.status || !payment) {
        throw new Error(paymentPayload?.message || 'Paystack payment verification is temporarily unavailable.');
      }

      const metadataOrderId = String(payment.metadata?.event_order_id || '');
      if (
        payment.reference !== order.paystack_reference ||
        payment.currency !== 'KES' ||
        payment.amount !== order.amount_ksh * 100 ||
        (metadataOrderId && metadataOrderId !== order.id)
      ) {
        throw new Error('The payment details do not match this ticket order. Please contact RIENG support.');
      }

      if (payment.status !== 'success') {
        state = payment.status === 'failed' ? 'failed' : 'pending';
        message = payment.status === 'failed'
          ? 'Paystack reports that this payment did not complete. No tickets have been issued.'
          : 'M-Pesa has not confirmed the payment yet. Approve the STK prompt on your phone; this page checks again automatically.';
      } else {
        const ticketIds = Array.from({ length: order.ticket_count }, () => randomUUID());
        const { data: issued, error: issueError } = await db.rpc('event_ticket_issue_order', {
          p_order_id: order.id,
          p_reference: reference,
          p_amount_ksh: order.amount_ksh,
          p_ticket_ids: ticketIds,
        });
        if (issueError) throw new Error('Payment is confirmed, but ticket issuance could not be completed. Refresh this page or contact RIENG.');

        const rows = (issued || []) as IssuedTicket[];
        if (rows.length !== order.ticket_count) throw new Error('Payment is confirmed, but the ticket records are incomplete. Please contact RIENG.');

        const { data: event } = await db
          .from('event_ticket_events')
          .select('title')
          .eq('id', order.event_id)
          .maybeSingle();

        eventTitle = event?.title || 'RIENG event';
        ticketTierLabel = order.ticket_type && Object.prototype.hasOwnProperty.call(EVENT_TICKET_TIERS, order.ticket_type)
          ? EVENT_TICKET_TIERS[order.ticket_type as EventTicketType].label
          : 'Legacy ticket';
        buyerName = order.buyer_name;
        amount = order.amount_ksh;
        state = 'paid';
        message = 'Payment confirmed. Your QR ticket(s) are ready.';

        try {
          tickets = await Promise.all(rows.map(async ticket => ({
            id: ticket.ticket_id,
            number: ticket.ticket_number,
            qrUrl: await storeEventTicketQr(ticket.ticket_id),
          })));
        } catch (error) {
          qrError = error instanceof Error
            ? `Temporary QR display only — Cloudflare storage is not ready: ${error.message}`
            : 'Temporary QR display only — Cloudflare storage is not ready.';
          tickets = rows.map(ticket => ({
            id: ticket.ticket_id,
            number: ticket.ticket_number,
            qrUrl: `data:image/svg+xml;base64,${Buffer.from(makeEventTicketQrSvg(ticket.ticket_id)).toString('base64')}`,
          }));
        }
      }
    } catch (error) {
      message = error instanceof Error ? error.message : 'Your payment could not be verified.';
      state = 'invalid';
    }
  }

  return (
    <>
      {state === 'pending' && <meta httpEquiv="refresh" content="5" />}
      <main className="min-h-screen bg-[#050505] px-4 py-12 text-white">
      <div className="mx-auto max-w-3xl">
        <Link href="/events" className="text-xs font-bold uppercase tracking-[0.2em] text-white/40 hover:text-white">← RIENG events</Link>
        <div className="mt-8 rounded-3xl border border-white/10 bg-[#101010] p-6 sm:p-10">
          <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${state === 'paid' ? 'bg-emerald-500/10 text-emerald-400' : state === 'pending' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
            {state === 'paid' ? <CheckCircle2 className="h-7 w-7" /> : state === 'pending' ? <LoaderCircle className="h-7 w-7" /> : <CircleAlert className="h-7 w-7" />}
          </div>
          <p className="mt-6 text-xs font-black uppercase tracking-[0.22em] text-red-400">Ticket checkout</p>
          <h1 className="mt-2 text-3xl font-black uppercase sm:text-4xl">
            {state === 'paid' ? 'You’re on the list.' : state === 'pending' ? 'Payment pending' : 'We couldn’t issue tickets'}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/55">{message}</p>

          {state === 'paid' && (
            <>
              <div className="mt-7 grid gap-3 rounded-2xl border border-white/10 bg-black/40 p-5 sm:grid-cols-2">
                <div><p className="text-xs uppercase tracking-wider text-white/35">Event</p><p className="mt-1 font-semibold">{eventTitle}</p></div>
                <div><p className="text-xs uppercase tracking-wider text-white/35">Name</p><p className="mt-1 font-semibold">{buyerName}</p></div>
                <div><p className="text-xs uppercase tracking-wider text-white/35">Ticket category</p><p className="mt-1 font-semibold">{ticketTierLabel}</p></div>
                <div><p className="text-xs uppercase tracking-wider text-white/35">Amount paid</p><p className="mt-1 font-semibold">KSh {amount.toLocaleString('en-KE')}</p></div>
                <div><p className="text-xs uppercase tracking-wider text-white/35">Payment reference</p><p className="mt-1 break-all font-mono text-xs">{reference}</p></div>
              </div>

              {qrError && (
                <div className="mt-6 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm text-amber-200">
                  {qrError}
                  <span className="mt-2 block text-xs text-amber-100/60">These QR codes can still be scanned at the gate, but the Cloudflare copy needs to be restored.</span>
                </div>
              )}
              {tickets.length > 0 && (
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {tickets.map(ticket => (
                    <div key={ticket.id} className="rounded-2xl bg-white p-5 text-center text-black">
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-black/45">Entry ticket {ticket.number}</p>
                      <img src={ticket.qrUrl} alt={`QR code for ticket ${ticket.number}`} className="mx-auto mt-3 h-52 w-52" />
                      <p className="mt-2 break-all font-mono text-[10px] text-black/45">{ticket.id}</p>
                      <a href={ticket.qrUrl} download={`rieng-ticket-${ticket.number}.svg`} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-xs font-bold text-white">
                        <Ticket className="h-3.5 w-3.5" /> Download QR
                      </a>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-6 text-xs leading-relaxed text-white/40">Each QR code is valid for one entry only. For a two-ticket purchase, show each QR separately at the gate. A used ticket cannot be scanned in again.</p>
            </>
          )}
          {state !== 'paid' && (
            <Link href="/events" className="mt-7 inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-500">Back to events</Link>
          )}
        </div>
      </div>
      </main>
    </>
  );
}
