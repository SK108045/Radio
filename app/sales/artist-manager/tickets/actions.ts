'use server';

import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/supabase-admin';
import { hasSalesManagerSession } from '@/lib/sales-manager-auth';

export type EventAdminActionState = { error?: string; success?: string } | null;

function formValue(form: FormData, name: string) {
  return String(form.get(name) || '').trim();
}

export async function createEventAction(_state: EventAdminActionState, form: FormData): Promise<EventAdminActionState> {
  try {
    if (!await hasSalesManagerSession()) throw new Error('Staff sign-in required. Sign in again.');

    const title = formValue(form, 'title').replace(/\s+/g, ' ');
    const description = formValue(form, 'description');
    const venue = formValue(form, 'venue');
    const dateInput = formValue(form, 'startsAt');
    const slug = title.toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120);

    if (title.length < 2 || title.length > 140) throw new Error('Event title must be between 2 and 140 characters.');
    if (description.length > 5000) throw new Error('Event description is too long.');
    if (venue.length > 200) throw new Error('Venue must be 200 characters or fewer.');
    if (!slug) throw new Error('Add a valid event title.');
    const startsAt = dateInput ? new Date(`${dateInput}:00+03:00`) : null;
    if (startsAt && Number.isNaN(startsAt.getTime())) throw new Error('Enter a valid event date and time.');

    const { error } = await adminDb().from('event_ticket_events').insert({
      title, slug, description, venue,
      starts_at: startsAt ? startsAt.toISOString() : null,
      status: 'draft',
    });
    if (error?.code === '23505') throw new Error('An event with that title already exists. Use a different title.');
    if (error) throw new Error('The event could not be created. Apply the event ticketing database migration first.');

    revalidatePath('/events');
    revalidatePath('/sales/artist-manager/tickets');
    return { success: 'Event created as a draft. Review the details and publish when ticket sales are ready.' };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'The event could not be created.' };
  }
}

export async function setEventStatusAction(eventId: string, status: 'published' | 'draft' | 'cancelled' | 'archived') {
  if (!await hasSalesManagerSession()) throw new Error('Staff sign-in required.');
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) throw new Error('Invalid event.');
  if (!['published', 'draft', 'cancelled', 'archived'].includes(status)) throw new Error('Invalid event status.');

  const db = adminDb();
  if (status === 'published') {
    const { data: event, error: eventError } = await db
      .from('event_ticket_events')
      .select('venue,starts_at')
      .eq('id', eventId)
      .maybeSingle();

    if (eventError || !event) throw new Error('The event could not be loaded.');
    if (!event.venue?.trim() || !event.starts_at) {
      throw new Error('Add the venue and Nairobi date/time before publishing ticket sales.');
    }
  }

  const { error } = await db
    .from('event_ticket_events')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', eventId);
  if (error) throw new Error('Event status could not be updated.');

  revalidatePath('/events');
  revalidatePath('/sales/artist-manager/tickets');
}

export async function updateEventDetailsAction(eventId: string, form: FormData) {
  if (!await hasSalesManagerSession()) throw new Error('Staff sign-in required.');
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) throw new Error('Invalid event.');

  const title = formValue(form, 'title').replace(/\\s+/g, ' ');
  const description = formValue(form, 'description');
  const venue = formValue(form, 'venue');
  const dateInput = formValue(form, 'startsAt');
  const slug = title.toLowerCase()
    .normalize('NFKD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);

  if (title.length < 2 || title.length > 140) throw new Error('Event title must be between 2 and 140 characters.');
  if (description.length > 5000 || venue.length > 200) throw new Error('Event details exceed the allowed length.');
  if (!slug) throw new Error('Add a valid event title.');
  const startsAt = dateInput ? new Date(`${dateInput}:00+03:00`) : null;
  if (startsAt && Number.isNaN(startsAt.getTime())) throw new Error('Enter a valid event date and time.');

  const db = adminDb();
  const { data: existing, error: existingError } = await db
    .from('event_ticket_events')
    .select('status')
    .eq('id', eventId)
    .maybeSingle();
  if (existingError || !existing) throw new Error('The event could not be loaded.');
  if (existing.status === 'published' && (!venue || !startsAt)) {
    throw new Error('Published events must keep a venue and Nairobi date/time. Unpublish before removing either detail.');
  }

  const { error } = await db.from('event_ticket_events').update({
    title, slug, description, venue,
    starts_at: startsAt ? startsAt.toISOString() : null,
    updated_at: new Date().toISOString(),
  }).eq('id', eventId);
  if (error?.code === '23505') throw new Error('Another event already uses that title.');
  if (error) throw new Error('Event details could not be saved.');

  revalidatePath('/events');
  revalidatePath('/sales/artist-manager/tickets');
}
