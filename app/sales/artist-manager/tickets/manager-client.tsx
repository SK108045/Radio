'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { CalendarDays, ExternalLink, LogOut, Plus, Radio, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EVENT_GATE_TIER, EVENT_TICKET_TIERS, type EventTicketType } from '@/lib/event-ticket-tiers';
import { Input } from '@/components/ui/input';
import { createEventAction, setEventStatusAction, updateEventDetailsAction, type EventAdminActionState } from './actions';
import EventTicketScanner from './scanner';

type EventRecord = {
  id: string;
  title: string;
  slug: string;
  description: string;
  venue: string;
  starts_at: string | null;
  status: string;
  created_at: string;
};

type OrderRecord = {
  id: string;
  buyer_name: string;
  buyer_phone: string;
  buyer_email: string;
  ticket_type: string | null;
  ticket_count: number;
  amount_ksh: number;
  payment_status: string;
  paystack_reference: string;
  created_at: string;
};

type Props = {
  events: EventRecord[];
  orders: OrderRecord[];
  ticketStats: { valid: number; redeemed: number; cancelled: number };
  paidRevenue: number;
};

const ONLINE_TIER_KEYS: EventTicketType[] = ['advance', 'couple', 'vip', 'group_of_5', 'table_of_5'];

function ticketTierLabel(value: string | null, ticketCount: number) {
  if (value && Object.prototype.hasOwnProperty.call(EVENT_TICKET_TIERS, value)) {
    return EVENT_TICKET_TIERS[value as EventTicketType].label;
  }
  return `Legacy order · ${ticketCount} ${ticketCount === 1 ? 'ticket' : 'tickets'}`;
}

function dateLabel(value: string | null) {
  if (!value) return 'Date not set';
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' }).format(new Date(value));
}

function dateInputValue(value: string | null) {
  if (!value) return '';
  return new Date(new Date(value).getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export function EventTicketDashboard({ events, orders, ticketStats, paidRevenue }: Props) {
  const [state, formAction, pending] = useActionState(createEventAction, null);
  return (
    <main className="min-h-screen bg-[#050505] px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href="/sales/artist-manager" className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/40 hover:text-white"><Radio className="h-4 w-4" /> Artist manager</Link>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-red-400">RIENG · Staff tools</p>
            <h1 className="mt-2 text-3xl font-black uppercase sm:text-4xl">Event tickets</h1>
            <p className="mt-2 text-sm text-white/45">Create the event, publish ticket sales, and validate entry at the gate.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/events" target="_blank" className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white/70 hover:bg-white/5"><ExternalLink className="h-4 w-4" /> Public events page</Link>
            <Link href="/sales/artist-manager" className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white/70 hover:bg-white/5">Back to admin</Link>
          </div>
        </header>

        <section className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Paid revenue', `KSh ${paidRevenue.toLocaleString('en-KE')}`],
            ['Tickets issued', String(ticketStats.valid + ticketStats.redeemed + ticketStats.cancelled)],
            ['Still valid', String(ticketStats.valid)],
            ['Checked in', String(ticketStats.redeemed)],
          ].map(([label, value]) => <div key={label} className="rounded-xl border border-white/10 bg-[#101010] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-white/40">{label}</p><p className="mt-3 text-3xl font-black tabular-nums">{value}</p>
          </div>)}
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
          <section className="rounded-2xl border border-white/10 bg-[#101010] p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-red-500/10 p-3 text-red-400"><Plus className="h-5 w-5" /></div><div><h2 className="text-xl font-black uppercase">Create event</h2><p className="text-xs text-white/40">New event starts as a draft.</p></div></div>
            <form action={formAction} className="space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-white/50">Event title
                <Input name="title" required minLength={2} maxLength={140} placeholder="Event name" className="mt-2 h-11 border-white/10 bg-black text-white" />
              </label>
              <label className="block text-xs font-bold uppercase tracking-wider text-white/50">Date and time (Nairobi)
                <Input name="startsAt" type="datetime-local" className="mt-2 h-11 border-white/10 bg-black text-white" />
              </label>
              <label className="block text-xs font-bold uppercase tracking-wider text-white/50">Venue
                <Input name="venue" maxLength={200} placeholder="Venue / location" className="mt-2 h-11 border-white/10 bg-black text-white" />
              </label>
              <label className="block text-xs font-bold uppercase tracking-wider text-white/50">Description
                <textarea name="description" maxLength={5000} rows={5} placeholder="Event details and what guests can expect..."
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3 text-sm text-white outline-none focus:border-red-500" />
              </label>
              {state?.error && <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-300">{state.error}</p>}
              {state?.success && <p role="status" className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-300">{state.success}</p>}
              <div className="mt-6 rounded-xl border border-white/10 bg-black/40 p-4">
              <p className="font-bold text-white">Published ticket categories</p>
              <div className="mt-3 space-y-3">
                {ONLINE_TIER_KEYS.map(type => {
                  const tier = EVENT_TICKET_TIERS[type];
                  return <div key={type} className="border-b border-white/5 pb-3 last:border-0 last:pb-0">
                    <div className="flex justify-between gap-3 text-sm"><span className="font-semibold text-white/80">{tier.label}</span><span className="shrink-0 font-black text-white">KSh {tier.amountKsh.toLocaleString('en-KE')}</span></div>
                    <p className="mt-1 text-xs leading-relaxed text-white/40">{tier.description}</p>
                  </div>;
                })}
                <div className="border-t border-white/10 pt-3">
                  <div className="flex justify-between gap-3 text-sm"><span className="font-semibold text-amber-200">Gate (venue only)</span><span className="font-black text-white">KSh {EVENT_GATE_TIER.amountKsh.toLocaleString('en-KE')}</span></div>
                  <p className="mt-1 text-xs text-white/40">{EVENT_GATE_TIER.description}</p>
                </div>
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-white/35">Prices are enforced by the checkout API. Group and table purchases issue five separate QR admissions.</p>
            </div>
            <Button type="submit" disabled={pending} className="h-11 w-full bg-red-600 text-white hover:bg-red-500">{pending ? 'Creating…' : 'Create draft event'}</Button>
            </form>
            <div className="mt-6 rounded-xl border border-white/10 bg-black/40 p-4">
              <p className="font-bold text-white">Ticket prices are fixed</p>
              <div className="mt-3 flex justify-between text-sm text-white/65"><span>One ticket</span><span className="font-black text-white">KSh 600</span></div>
              <div className="mt-2 flex justify-between text-sm text-white/65"><span>Two tickets</span><span className="font-black text-white">KSh 1,000</span></div>
              <p className="mt-3 text-xs leading-relaxed text-white/35">Prices are enforced by the checkout API; changing a browser request cannot change the amount.</p>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#101010] p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-white/5 p-3 text-white/70"><CalendarDays className="h-5 w-5" /></div><div><h2 className="text-xl font-black uppercase">Your events</h2><p className="text-xs text-white/40">Publish when the details are ready.</p></div></div>
            {!events.length ? <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-sm text-white/40">No events created yet.</div> :
              <div className="space-y-3">{events.map(event => (
                <div key={event.id} className="rounded-xl border border-white/10 bg-black/35 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-bold text-white">{event.title}</p>
                      <p className="mt-1 text-xs text-white/45">{dateLabel(event.starts_at)}{event.venue ? ` · ${event.venue}` : ''}</p>
                      <p className="mt-2 text-[10px] font-black uppercase tracking-widest text-red-300">{event.status}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {event.status !== 'published' && <form action={setEventStatusAction.bind(null, event.id, 'published')}><Button type="submit" size="sm" className="bg-red-600 text-white hover:bg-red-500">Publish</Button></form>}
                      {event.status === 'published' && <form action={setEventStatusAction.bind(null, event.id, 'draft')}><Button type="submit" size="sm" variant="outline" className="border-white/15 text-white/70">Unpublish</Button></form>}
                      {event.status !== 'cancelled' && event.status !== 'archived' && <form action={setEventStatusAction.bind(null, event.id, 'cancelled')}><Button type="submit" size="sm" variant="outline" className="border-red-500/30 text-red-300">Cancel</Button></form>}
                    </div>
                  </div>
                  <details className="mt-4 rounded-lg border border-white/10 bg-black/25 p-3">
                    <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-white/55">Edit event details</summary>
                    <form action={updateEventDetailsAction.bind(null, event.id)} className="mt-4 grid gap-3 sm:grid-cols-2">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-white/45">Title
                        <input name="title" defaultValue={event.title} required maxLength={140} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black px-3 text-sm text-white" />
                      </label>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-white/45">Date / time (Nairobi)
                        <input name="startsAt" type="datetime-local" defaultValue={dateInputValue(event.starts_at)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black px-3 text-sm text-white" />
                      </label>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-white/45 sm:col-span-2">Venue
                        <input name="venue" defaultValue={event.venue} maxLength={200} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black px-3 text-sm text-white" />
                      </label>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-white/45 sm:col-span-2">Description
                        <textarea name="description" defaultValue={event.description} rows={3} maxLength={5000} className="mt-1 w-full rounded-lg border border-white/10 bg-black p-3 text-sm text-white" />
                      </label>
                      <div className="sm:col-span-2"><Button type="submit" size="sm" variant="outline" className="border-white/15 text-white">Save event changes</Button></div>
                    </form>
                  </details>
                </div>
              ))}</div>}
          </section>
        </div>

        <div className="mt-6"><EventTicketScanner /></div>

        <section className="mt-6 rounded-2xl border border-white/10 bg-[#101010] p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-white/5 p-3 text-white/70"><Ticket className="h-5 w-5" /></div><div><h2 className="text-xl font-black uppercase">Recent orders</h2><p className="text-xs text-white/40">Only payment-confirmed orders issue tickets.</p></div></div>
          {!orders.length ? <p className="rounded-xl border border-dashed border-white/15 p-8 text-center text-sm text-white/40">No ticket orders yet.</p> :
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-[10px] uppercase tracking-wider text-white/35"><tr className="border-b border-white/10"><th className="p-3">Buyer</th><th className="p-3">Phone</th><th className="p-3">Tickets</th><th className="p-3">Amount</th><th className="p-3">Payment</th><th className="p-3">Reference</th></tr></thead>
              <tbody>{orders.map(order => <tr key={order.id} className="border-b border-white/5">
                <td className="p-3"><p className="font-semibold text-white">{order.buyer_name}</p><p className="text-xs text-white/35">{order.buyer_email}</p></td>
                <td className="p-3 text-white/65">{order.buyer_phone}</td>
                <td className="p-3 text-white/65">{order.ticket_count}</td>
                <td className="p-3 font-bold text-white">KSh {order.amount_ksh.toLocaleString('en-KE')}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-1 text-[10px] font-black uppercase ${order.payment_status === 'paid' ? 'bg-emerald-500/10 text-emerald-300' : order.payment_status === 'failed' ? 'bg-red-500/10 text-red-300' : 'bg-amber-500/10 text-amber-300'}`}>{order.payment_status}</span></td>
                <td className="p-3 font-mono text-[10px] text-white/45">{order.paystack_reference}</td>
              </tr>)}</tbody>
            </table></div>}
        </section>
      </div>
    </main>
  );
}
