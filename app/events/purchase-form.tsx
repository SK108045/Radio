'use client';

import { useState } from 'react';
import { ArrowRight, LoaderCircle, Ticket } from 'lucide-react';
import { EVENT_GATE_TIER, EVENT_TICKET_TIERS, type EventTicketType } from '@/lib/event-ticket-tiers';

type Props = { eventId: string; eventTitle: string };
const ONLINE_TIERS: EventTicketType[] = ['advance', 'couple', 'vip', 'group_of_5', 'table_of_5'];

export default function EventPurchaseForm({ eventId, eventTitle }: Props) {
  const [ticketType, setTicketType] = useState<EventTicketType>('advance');
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const tier = EVENT_TICKET_TIERS[ticketType];

  async function checkout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      const response = await fetch('/api/events/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, ticketType, buyerName, buyerEmail, buyerPhone }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.reference) throw new Error(payload.error || 'M-Pesa STK Push could not be started. Please try again.');
      window.location.assign(`/events/confirmation?reference=${encodeURIComponent(payload.reference)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Payment could not be started.');
      setPending(false);
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-7">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-red-500/10 p-3 text-red-400"><Ticket className="h-5 w-5" /></div>
        <div>
          <p className="font-bold text-white">Choose your ticket category</p>
          <p className="text-xs text-white/45">Select a category, then complete the secure checkout.</p>
        </div>
      </div>

      <div className="grid gap-3">
        {ONLINE_TIERS.map(type => {
          const option = EVENT_TICKET_TIERS[type];
          const selected = ticketType === type;
          return (
            <button
              key={type}
              type="button"
              aria-pressed={selected}
              onClick={() => setTicketType(type)}
              className={`flex min-h-24 items-center justify-between gap-3 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${selected ? 'border-red-500 bg-red-500/10' : 'border-white/10 bg-black hover:border-white/30'}`}
            >
              <span>
                <span className="block text-xs font-black uppercase tracking-wider text-red-300">{option.label}</span>
                <span className="mt-1 block text-3xl font-black text-white">KSh {option.amountKsh.toLocaleString('en-KE')}</span>
                <span className="mt-1 block text-xs text-white/45">{option.description}</span>
                <span className="mt-2 block text-[10px] font-bold uppercase tracking-wider text-white/30">{option.ticketCount} {option.ticketCount === 1 ? 'QR ticket' : 'QR tickets'}</span>
              </span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white"><ArrowRight className="h-5 w-5" /></span>
            </button>
          );
        })}
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-black uppercase tracking-wider text-amber-200">Gate entry</span>
            <span className="text-xl font-black text-white">KSh {EVENT_GATE_TIER.amountKsh.toLocaleString('en-KE')}</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-amber-100/60">{EVENT_GATE_TIER.description} Gate tickets are not available through online checkout.</p>
        </div>
      </div>

      <div className="mt-6 border-t border-white/10 pt-5">
        <p className="text-xs font-black uppercase tracking-wider text-white/55">Your selection: {tier.label} · KSh {tier.amountKsh.toLocaleString('en-KE')}</p>
        <p className="mt-1 text-xs text-white/35">{tier.ticketCount} {tier.ticketCount === 1 ? 'admission' : 'admissions'} for {eventTitle}</p>
        <form onSubmit={checkout} className="mt-4 space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-white/55">
            Phone number
            <input type="tel" value={buyerPhone} onChange={e => setBuyerPhone(e.target.value)} required minLength={9} maxLength={15} autoComplete="tel" inputMode="tel" placeholder="0712 345 678"
              className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none placeholder:text-white/25 focus:border-red-500" />
          </label>
          <label className="block text-xs font-bold uppercase tracking-wider text-white/55">
            Full name
            <input value={buyerName} onChange={e => setBuyerName(e.target.value)} required minLength={2} maxLength={120} autoComplete="name" placeholder="Your full name"
              className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none placeholder:text-white/25 focus:border-red-500" />
          </label>
          <label className="block text-xs font-bold uppercase tracking-wider text-white/55">
            Email address
            <input type="email" value={buyerEmail} onChange={e => setBuyerEmail(e.target.value)} required maxLength={254} autoComplete="email" placeholder="you@example.com"
              className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none placeholder:text-white/25 focus:border-red-500" />
          </label>
          {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={pending || buyerName.trim().length < 2 || !buyerEmail.includes('@') || buyerPhone.trim().length < 9}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-4 text-sm font-black uppercase tracking-wider text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50">
            {pending ? <><LoaderCircle className="h-5 w-5 animate-spin" /> Sending STK Push…</> : `Send STK · KSh ${tier.amountKsh.toLocaleString('en-KE')}`}
          </button>
          <p className="text-center text-[10px] leading-relaxed text-white/30">An M-Pesa STK prompt will be sent to your phone. Enter your PIN to approve. QR tickets are issued only after payment is verified.</p>
        </form>
      </div>
    </section>
  );
}
