'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Check, LoaderCircle, Ticket, X } from 'lucide-react';

type Props = { eventId: string; eventTitle: string };

export default function EventPurchaseForm({ eventId, eventTitle }: Props) {
  const [ticketCount, setTicketCount] = useState<1 | 2>(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!dialogOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pending) setDialogOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogOpen, pending]);

  function openCheckout(count: 1 | 2) {
    setTicketCount(count);
    setError('');
    setDialogOpen(true);
  }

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
      if (!response.ok || !payload.authorizationUrl) {
        throw new Error(payload.error || 'Payment could not be started. Please try again.');
      }
      window.location.assign(payload.authorizationUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Payment could not be started.');
      setPending(false);
    }
  }

  const amount = ticketCount === 1 ? 600 : 1000;

  return (
    <>
      <section className="rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-red-500/10 p-3 text-red-400"><Ticket className="h-5 w-5" /></div>
          <div>
            <p className="font-bold text-white">Choose your tickets</p>
            <p className="text-xs text-white/45">Tap an option to enter your phone number and pay.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={() => openCheckout(1)}
            className="group flex min-h-24 items-center justify-between rounded-xl border border-white/10 bg-black p-4 text-left transition hover:border-red-500 hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <span>
              <span className="block text-xs font-black uppercase tracking-wider text-white/50">Single entry</span>
              <span className="mt-1 block text-3xl font-black text-white">KSh 600</span>
              <span className="mt-1 block text-xs text-white/40">1 ticket · 1 QR code</span>
            </span>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white transition group-hover:scale-105">
              <ArrowRight className="h-5 w-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => openCheckout(2)}
            className="group flex min-h-24 items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/[0.07] p-4 text-left transition hover:border-emerald-400 hover:bg-emerald-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <span>
              <span className="block text-xs font-black uppercase tracking-wider text-emerald-300">Pair offer</span>
              <span className="mt-1 block text-3xl font-black text-white">KSh 1,000</span>
              <span className="mt-1 block text-xs text-emerald-200/70">2 separate tickets · Save KSh 200</span>
            </span>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-black transition group-hover:scale-105">
              <ArrowRight className="h-5 w-5" />
            </span>
          </button>
        </div>
        <p className="mt-4 text-center text-[11px] leading-relaxed text-white/35">
          Secure payment via Paystack. Your QR ticket(s) are issued after payment is confirmed.
        </p>
      </section>

      {dialogOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !pending) setDialogOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-checkout-title"
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#101010] p-5 shadow-2xl sm:rounded-3xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-red-400">RIENG ticket checkout</p>
                <h2 id="event-checkout-title" className="mt-2 text-2xl font-black uppercase text-white">Your entry starts here</h2>
                <p className="mt-1 text-sm text-white/45">{eventTitle}</p>
              </div>
              <button
                type="button"
                aria-label="Close checkout"
                onClick={() => setDialogOpen(false)}
                disabled={pending}
                className="rounded-full border border-white/10 p-2 text-white/60 hover:bg-white/10 disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-black/60 p-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white/45">{ticketCount === 1 ? 'Single entry' : 'Pair offer'}</p>
                <p className="mt-1 text-sm text-white">{ticketCount} {ticketCount === 1 ? 'ticket' : 'tickets'}</p>
              </div>
              <p className="text-2xl font-black text-white">KSh {amount.toLocaleString('en-KE')}</p>
            </div>

            <form onSubmit={checkout} className="mt-5 space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-white/55">
                Phone number
                <input
                  type="tel"
                  value={buyerPhone}
                  onChange={e => setBuyerPhone(e.target.value)}
                  required
                  minLength={9}
                  maxLength={20}
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="+254 7XX XXX XXX"
                  className="mt-2 h-14 w-full rounded-xl border border-red-500/35 bg-black px-4 text-base text-white outline-none transition placeholder:text-white/25 focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                />
                <span className="mt-1 block text-[11px] font-normal normal-case tracking-normal text-white/35">Enter the number you’ll use for the payment prompt.</span>
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider text-white/55">
                Full name
                <input
                  value={buyerName}
                  onChange={e => setBuyerName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  placeholder="Your full name"
                  className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none focus:border-red-500"
                />
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider text-white/55">
                Email address
                <input
                  type="email"
                  value={buyerEmail}
                  onChange={e => setBuyerEmail(e.target.value)}
                  required
                  maxLength={254}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none focus:border-red-500"
                />
              </label>

              {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

              <button
                type="submit"
                disabled={pending || buyerName.trim().length < 2 || !buyerEmail.includes('@') || buyerPhone.trim().length < 9}
                className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-4 text-sm font-black uppercase tracking-wider text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? <><LoaderCircle className="h-5 w-5 animate-spin" /> Opening Paystack…</> : <><Check className="h-5 w-5" /> Pay KSh {amount.toLocaleString('en-KE')}</>}
              </button>
              <p className="text-center text-[10px] leading-relaxed text-white/30">You’ll be redirected to Paystack to complete payment. Tickets are issued only after payment is verified.</p>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
