import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Image from 'next/image';
import { adminDb } from '@/lib/supabase-admin';
import EventPurchaseForm from './purchase-form';
import { ArrowUpRight, CalendarDays, MapPin, Ticket } from 'lucide-react';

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
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'full', timeZone: 'Africa/Nairobi' }).format(new Date(value));
}

function eventTime(value: string | null) {
  if (!value) return 'Time to be announced';
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Africa/Nairobi' }).format(new Date(value));
  return time === '00:00' ? 'Time to be announced' : time;
}

export default async function EventsPage() {
  const showPaymentTest = true;
  let events: EventRecord[] = [];
  try {
    const { data, error } = await adminDb().from('event_ticket_events')
      .select('id,slug,title,description,venue,starts_at').eq('status', 'published')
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
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_1fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-4 py-2 text-[11px] font-black uppercase tracking-[0.22em] text-red-300">
              <CalendarDays className="h-4 w-4" /> RIENG events
            </div>
            <h1 className="max-w-4xl text-5xl font-black uppercase leading-[0.95] tracking-tight sm:text-7xl">
              Don’t just hear about it.<span className="mt-2 block text-red-500">Be there.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/55">
              Discover upcoming RIENG experiences and secure your entry online. Your QR ticket is issued once your M-Pesa payment is confirmed.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <a href="/events/metro-stunna-catalogue-listening.webp" target="_blank" rel="noreferrer" className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-red-950/25">
              <Image src="/events/metro-stunna-catalogue-listening.webp" alt="Metro Stunna catalogue listening parley event poster"
                width={399} height={499} priority sizes="(max-width: 640px) 45vw, 300px" className="h-auto w-full object-contain" />
            </a>
            <a href="https://dkmdvhzdixefykoojhgt.supabase.co/storage/v1/object/sign/Swat-Metro-Stunna/1stOnlyMoh.png?token=eyJraWQiOiI1NTUxYTk2MC04YjVhLTRkNjEtOTJkMS1jMjVkNWNlY2IxMDMiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJTd2F0LU1ldHJvLVN0dW5uYS8xc3RPbmx5TW9oLnBuZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTgyODE4NzYsImV4cCI6MTgyOTgxNzg3Nn0.5aZrdwVQgpjkGj5OmqT208tusPuqFeUq5bP6TwUDDd8" target="_blank" rel="noreferrer" className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-red-950/25">
              <Image src="https://dkmdvhzdixefykoojhgt.supabase.co/storage/v1/object/sign/Swat-Metro-Stunna/1stOnlyMoh.png?token=eyJraWQiOiI1NTUxYTk2MC04YjVhLTRkNjEtOTJkMS1jMjVkNWNlY2IxMDMiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJTd2F0LU1ldHJvLVN0dW5uYS8xc3RPbmx5TW9oLnBuZyIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTgyODE4NzYsImV4cCI6MTgyOTgxNzg3Nn0.5aZrdwVQgpjkGj5OmqT208tusPuqFeUq5bP6TwUDDd8" alt="Only Mo catalogue listening parley event poster"
                width={399} height={500} priority sizes="(max-width: 640px) 45vw, 300px" className="h-auto w-full object-contain" />
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        {!events.length ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-16 text-center">
            <Ticket className="mx-auto h-10 w-10 text-red-400" />
            <h2 className="mt-5 text-2xl font-black uppercase">The next event is coming</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/50">Event details and online ticket checkout will appear here once the RIENG team publishes them.</p>
          </div>
        ) : (
          <div className="space-y-10">
            {events.map(event => (
              <article key={event.id} className="grid overflow-hidden rounded-3xl border border-white/10 bg-[#0d0d0d] lg:grid-cols-[1fr_460px]">
                <div className="flex flex-col justify-center p-6 sm:p-10">
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-red-400">Upcoming event</p>
                  <h2 className="mt-4 text-3xl font-black uppercase leading-tight tracking-tight sm:text-5xl">{event.title}</h2>
                  {event.description && <p className="mt-5 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-white/55">{event.description}</p>}
                  <div className="mt-7 space-y-3 text-sm text-white/65">
                    <p className="flex items-start gap-3"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />{eventDate(event.starts_at)} <span className="text-white/35">· {eventTime(event.starts_at)}</span></p>
                    {event.venue && <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />{event.venue}</p>}
                  </div>
                  <div className="mt-8 rounded-xl border border-white/10 bg-black/40 p-4">
                    <p className="text-sm font-semibold text-white">Ready to come through?</p>
                    <p className="mt-1 text-xs leading-relaxed text-white/45">Choose a ticket category, enter your details and we’ll send an M-Pesa STK push to your phone.</p>
                  </div>
                </div>
                <div className="border-t border-white/10 p-4 sm:p-6 lg:border-l lg:border-t-0">
                  <EventPurchaseForm eventId={event.id} eventTitle={event.title} showPaymentTest={showPaymentTest} />
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            ['01', 'Choose tickets', 'Pick your entry, VIP, couple, group or table category.'],
            ['02', 'Pay securely', 'Approve the M-Pesa STK push on your phone.'],
            ['03', 'Show your QR', 'Each admission gets its own QR code, scanned at the entrance.'],
          ].map(([number, title, description]) => (
            <div key={number} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <p className="text-xs font-black tracking-widest text-red-400">{number}</p>
              <h3 className="mt-3 font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/45">{description}</p>
            </div>
          ))}
        </div>

        <section aria-labelledby="event-location-title" className="mt-12 overflow-hidden rounded-3xl border border-red-500/20 bg-gradient-to-br from-[#170909] via-[#0d0d0d] to-[#090909] shadow-[0_24px_80px_rgba(127,29,29,0.14)]">
          <div className="grid md:grid-cols-[0.9fr_1.1fr]">
            <div className="flex flex-col items-start justify-center p-6 sm:p-9">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.22em] text-red-300">
                <MapPin className="h-3.5 w-3.5" /> Event location
              </div>
              <h2 id="event-location-title" className="mt-5 text-3xl font-black uppercase tracking-tight sm:text-4xl">Find the venue</h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
                The event location is pinned on the map. Open it in Google Maps to get directions.
              </p>
              <a
                href="https://www.google.com/maps/place/1%C2%B012'41.8%22S+36%C2%B053'23.5%22E/@-1.2116201,36.8872719,17z/data=!3m1!4b1!4m4!3m3!8m2!3d-1.2116201!4d36.8898468?hl=en&entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-white transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0d0d]"
              >
                Open in Google Maps <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div className="min-h-[260px] border-t border-white/10 md:border-l md:border-t-0">
              <iframe
                title="Event venue location on Google Maps"
                src="https://www.google.com/maps?q=-1.2116201%2C36.8898468&output=embed"
                className="h-full min-h-[280px] w-full border-0"
                style={{ filter: 'invert(0.92) hue-rotate(180deg) saturate(0.7) contrast(0.9)' }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </section>
      </section>
      <Footer />
    </main>
  );
}
