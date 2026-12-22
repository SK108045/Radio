'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, LoaderCircle, Ticket } from 'lucide-react';

type Props = { eventId: string; eventTitle: string };

export default function EventPurchaseForm({ eventId, eventTitle }: Props) {
  const [ticketCount, setTicketCount] = useState<1 | 2>(1);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function checkout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);

    try {
      const response = await fetch('/api/events/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, ticketCount, buyerName, buyerEmail, buyerPhone }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.authorizationUrl) throw new Error(payload.error || 'Checkout could not be started.');
      window.location.assign(payload.authorizationUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Checkout could not be started.');
      setPending(false);
    }
  }

  const amount = ticketCount === 1 ? 600 : 1000;

  return (
    <form onSubmit={checkout} className="rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-7">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-red-500/10 p-3 text-red-400"><Ticket className="h-5 w-5" /></div>
        <div>
          <p className="font-bold text-white">Get your tickets</p>
          <p className="text-xs text-white/45">Secure checkout powered by Paystack</p>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setTicketCount(1)}
          className={`rounded-xl border p-4 text-left transition ${ticketCount === 1 ? 'border-red-500 bg-red-500/10' : 'border-white/10 bg-black hover:border-white/30'}`}>
          <span className="block text-xs font-bold uppercase tracking-wider text-white/50">One ticket</span>
          <span className="mt-2 block text-2xl font-black text-white">KSh 600</span>
          <span className="mt-1 block text-xs text-white/40">Single entry</span>
        </button>
        <button type="button" onClick={() => setTicketCount(2)}
          className={`rounded-xl border p-4 text-left transition ${ticketCount === 2 ? 'border-red-500 bg-red-500/10' : 'border-white/10 bg-black hover:border-white/30'}`}>
          <span className="block text-xs font-bold uppercase tracking-wider text-white/50">Two tickets</span>
          <span className="mt-2 block text-2xl font-black text-white">KSh 1,000</span>
          <span className="mt-1 block text-xs text-emerald-400">Save KSh 200</span>
        </button>
      </div>

      <div className="space-y-3">
        <label className="block text-xs font-semibold uppercase tracking-wider text-white/55">
          Full name
          <input value={buyerName} onChange={e => setBuyerName(e.target.value)} required minLength={2} maxLength={120}
            autoComplete="name" placeholder="Name on the ticket"
            className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none transition focus:border-red-500" />
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wider text-white/55">
          Email address
          <input type="email" value={buyerEmail} onChange={e => setBuyerEmail(e.target.value)} required maxLength={254}
            autoComplete="email" placeholder="you@example.com"
            className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none transition focus:border-red-500" />
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wider text-white/55">
          Phone number
          <input type="tel" value={buyerPhone} onChange={e => setBuyerPhone(e.target.value)} required
            autoComplete="tel" placeholder="+254 7XX XXX XXX"
            className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none transition focus:border-red-500" />
        </label>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      <button type="submit" disabled={pending}
        className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-black uppercase tracking-wider text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Starting checkout…</> : <>Pay KSh {amount.toLocaleString('en-KE')} <ArrowRight className="h-4 w-4" /></>}
      </button>
      <p className="mt-3 text-center text-[11px] leading-relaxed text-white/35">
        {eventTitle} · {ticketCount} {ticketCount === 1 ? 'ticket' : 'tickets'} · QR ticket(s) appear after payment is confirmed.
      </p>
    </form>
  );
}
