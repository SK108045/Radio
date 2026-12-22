import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Image from 'next/image';
import { adminDb } from '@/lib/supabase-admin';
import EventPurchaseForm from './purchase-form';
import { CalendarDays, MapPin, Ticket } from 'lucide-react';

export const dynamic = 'force-dynamic';

type EventRecord = {
  id: string;
  slug: string;
  title: string;
  description: string;
  venue: string;
  starts_at: string | null;
};

function eventDate(value: string | null) {
  if (!value) return 'Date to be announced';
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Africa/Nairobi',
  }).format(new Date(value));
}

export default async function EventsPage() {
  let events: EventRecord[] = [];
  try {
    const { data, error } = await adminDb()
      .from('event_ticket_events')
      .select('id,slug,title,description,venue,starts_at')
      .eq('status', 'published')
      .order('starts_at', { ascending: true, nullsFirst: false });
    if (error) throw error;
    events = (data || []) as EventRecord[];
  } catch (error) {
    console.error('Events page could not load ticket events:', error);
  }

  return (
    <main className="min-h-screen bg-[#050505] text-white">
      <Navbar />
      <section className="relative overflow-hidden border-b border-white/10 px-4 pb-16 pt-20 sm:px-8 lg:pt-28">
        <div className="pointer-events-none absolute -right-20 -top-24 h-[420px] w-[420px] rounded-full bg-red-600/15 blur-[130px]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-4 py-2 text-[11px] font-black uppercase tracking-[0.22em] text-red-300">
              <CalendarDays className="h-4 w-4" /> RIENG events
            </div>
            <h1 className="max-w-4xl text-5xl font-black uppercase leading-[0.95] tracking-tight sm:text-7xl">
              Don’t just hear about it.
              <span className="mt-2 block text-red-500">Be there.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/55">
              Discover upcoming RIENG experiences and secure your entry online. Your QR ticket is issued once Paystack confirms your payment.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl shadow-red-950/30">
            <Image
              src="/releases/bob-swat-unco-jing-jong.webp"
              alt="BoB — SWAT and Unco Jing Jong release artwork"
              width={1024}
              height={1536}
              priority
              sizes="(max-width: 1024px) 90vw, 420px"
              className="h-[320px] w-full object-contain sm:h-[390px]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent px-5 pb-5 pt-14">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-red-300">RIENG spotlight</p>
              <p className="mt-1 text-lg font-black uppercase text-white">BoB · SWAT × Unco Jing Jong</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        {!events.length ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-16 text-center">
            <Ticket className="mx-auto h-10 w-10 text-red-400" />
            <h2 className="mt-5 text-2xl font-black uppercase">The next event is coming</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/50">
              The event date and venue have not been published yet. The ticket options below are set; checkout opens as soon as the RIENG team publishes the event details.
            </p>
            <div className="mx-auto mt-8 grid max-w-2xl gap-3 text-left sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-black/60 p-5">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-white/45">Single entry</p>
                <p className="mt-2 text-3xl font-black text-white">KSh 600</p>
                <p className="mt-1 text-xs text-white/40">1 ticket · 1 QR code</p>
              </div>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] p-5">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-300">Pair offer</p>
                <p className="mt-2 text-3xl font-black text-white">KSh 1,000</p>
                <p className="mt-1 text-xs text-emerald-200/70">2 separate tickets · Save KSh 200</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {events.map(event => (
              <article key={event.id} className="grid overflow-hidden rounded-3xl border border-white/10 bg-[#0d0d0d] lg:grid-cols-[1fr_420px]">
                <div className="flex flex-col justify-center p-6 sm:p-10">
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-red-400">Upcoming event</p>
                  <h2 className="mt-4 text-3xl font-black uppercase leading-tight tracking-tight sm:text-5xl">{event.title}</h2>
                  {event.description && <p className="mt-5 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-white/55">{event.description}</p>}
                  <div className="mt-7 space-y-3 text-sm text-white/65">
                    <p className="flex items-start gap-3"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />{eventDate(event.starts_at)}</p>
                    {event.venue && <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />{event.venue}</p>}
                  </div>
                  <div className="mt-8 rounded-xl border border-white/10 bg-black/40 p-4">
                    <p className="text-sm font-semibold text-white">Ready to come through?</p>
                    <p className="mt-1 text-xs leading-relaxed text-white/45">Choose one of the ticket buttons on the right. We’ll ask for your phone number before sending you to Paystack.</p>
                  </div>
                </div>
                <div className="border-t border-white/10 p-4 sm:p-6 lg:border-l lg:border-t-0">
                  <EventPurchaseForm eventId={event.id} eventTitle={event.title} />
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            ['01', 'Choose tickets', 'Select one entry or the two-ticket offer.'],
            ['02', 'Pay securely', 'Complete payment through Paystack.'],
            ['03', 'Show your QR', 'Each ticket gets its own QR code, scanned at the entrance.'],
          ].map(([number, title, description]) => (
            <div key={number} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <p className="text-xs font-black tracking-widest text-red-400">{number}</p>
              <h3 className="mt-3 font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/45">{description}</p>
            </div>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
