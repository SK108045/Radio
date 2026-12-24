'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, LoaderCircle, Ticket, X } from 'lucide-react';
import { EVENT_TICKET_TIERS, type EventTicketType } from '@/lib/event-ticket-tiers';

type Props = { eventId: string; eventTitle: string; showPaymentTest: boolean };
const ONLINE_TIERS: EventTicketType[] = ['advance', 'couple', 'vip', 'group_of_5', 'table_of_5'];

export default function EventPurchaseForm({ eventId, eventTitle, showPaymentTest }: Props) {
  const [ticketType, setTicketType] = useState<EventTicketType>('advance');
  const [modalOpen, setModalOpen] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const tier = EVENT_TICKET_TIERS[ticketType];

  useEffect(() => {
    if (!modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pending) setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, pending]);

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
      if (!response.ok || !payload.reference) {
        throw new Error(payload.error || 'M-Pesa STK Push could not be started. Please try again.');
      }
      window.location.assign(`/events/confirmation?reference=${encodeURIComponent(payload.reference)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Payment could not be started.');
      setPending(false);
    }
  }

  function openCheckout(type: EventTicketType) {
    setTicketType(type);
    setError('');
    setModalOpen(true);
  }

  return (
    <>
      <section className="rounded-2xl border border-white/10 bg-[#111] p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-red-500/10 p-3 text-red-400"><Ticket className="h-5 w-5" /></div>
          <div>
            <p className="font-bold text-white">Choose your ticket</p>
            <p className="text-xs text-white/45">Select a ticket to enter your details and pay with M-Pesa.</p>
          </div>
        </div>

        <div className="grid gap-3">
          {ONLINE_TIERS.map(type => {
            const option = EVENT_TICKET_TIERS[type];
            return (
              <button
                key={type}
                type="button"
                aria-haspopup="dialog"
                onClick={() => openCheckout(type)}
                className="group flex min-h-24 w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-black p-4 text-left transition hover:border-red-500/70 hover:bg-red-500/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <span>
                  <span className="block text-xs font-black uppercase tracking-wider text-red-300">{option.label}</span>
                  <span className="mt-1 block text-3xl font-black text-white">KSh {option.amountKsh.toLocaleString('en-KE')}</span>
                  <span className="mt-1 block text-xs text-white/45">{option.description}</span>
                  <span className="mt-2 block text-[10px] font-bold uppercase tracking-wider text-white/30">{option.ticketCount} {option.ticketCount === 1 ? 'QR ticket' : 'QR tickets'}</span>
                </span>
                <span className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-red-600 px-4 text-xs font-black uppercase tracking-wider text-white transition group-hover:bg-red-500">
                  Get ticket <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            );
          })}
{showPaymentTest && (
            <button
              key="payment_test"
              type="button"
              aria-haspopup="dialog"
              onClick={() => openCheckout('payment_test')}
              className="group flex min-h-24 w-full items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-4 text-left transition hover:border-amber-400 hover:bg-amber-500/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <span>
                <span className="block text-xs font-black uppercase tracking-wider text-amber-200">Staff payment test</span>
                <span className="mt-1 block text-3xl font-black text-white">KSh 3</span>
                <span className="mt-1 block text-xs text-white/45">One test admission · staff login required</span>
              </span>
              <span className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-amber-500 px-4 text-xs font-black uppercase tracking-wider text-black transition group-hover:bg-amber-400">
                Test checkout <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          )}
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-6"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !pending) setModalOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-checkout-title"
            className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[#111] shadow-2xl shadow-black/60"
          >
            <div className="flex items-start justify-between border-b border-white/10 p-5 sm:p-6">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-red-400">Secure ticket checkout</p>
                <h3 id="event-checkout-title" className="mt-2 text-xl font-black uppercase text-white">Complete your purchase</h3>
                <p className="mt-1 text-xs text-white/45">{eventTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={pending}
                aria-label="Close payment modal"
                className="rounded-lg border border-white/10 p-2 text-white/60 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-red-500/25 bg-red-500/[0.07] p-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-red-300">{tier.label}</p>
                  <p className="mt-1 text-xs text-white/45">{tier.ticketCount} {tier.ticketCount === 1 ? 'admission' : 'admissions'}</p>
                </div>
                <p className="text-2xl font-black text-white">KSh {tier.amountKsh.toLocaleString('en-KE')}</p>
              </div>

              <form onSubmit={checkout} className="space-y-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-white/65">
                  M-Pesa phone number
                  <input
                    type="tel"
                    value={buyerPhone}
                    onChange={e => setBuyerPhone(e.target.value)}
                    required
                    minLength={9}
                    maxLength={15}
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="0712 345 678"
                    className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none placeholder:text-white/25 focus:border-red-500"
                  />
                </label>
                <label className="block text-xs font-bold uppercase tracking-wider text-white/65">
                  Full name
                  <input
                    value={buyerName}
                    onChange={e => setBuyerName(e.target.value)}
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    placeholder="Your full name"
                    className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none placeholder:text-white/25 focus:border-red-500"
                  />
                </label>
                <label className="block text-xs font-bold uppercase tracking-wider text-white/65">
                  Email address
                  <input
                    type="email"
                    value={buyerEmail}
                    onChange={e => setBuyerEmail(e.target.value)}
                    required
                    maxLength={254}
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none placeholder:text-white/25 focus:border-red-500"
                  />
                </label>

                {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

                <button
                  type="submit"
                  disabled={pending || buyerName.trim().length < 2 || !buyerEmail.includes('@') || buyerPhone.trim().length < 9}
                  className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-4 text-sm font-black uppercase tracking-wider text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pending ? <><LoaderCircle className="h-5 w-5 animate-spin" /> Sending STK Push…</> : `Send STK Push · KSh ${tier.amountKsh.toLocaleString('en-KE')}`}
                </button>
                <p className="text-center text-[10px] leading-relaxed text-white/35">Approve the M-Pesa prompt on your phone. Tickets are issued only after payment is confirmed.</p>
              </form>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
