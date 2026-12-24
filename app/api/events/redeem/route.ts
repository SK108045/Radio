import { NextRequest, NextResponse } from 'next/server';
import { hasSalesManagerSession } from '@/lib/sales-manager-auth';
import { adminDb, rateLimit } from '@/lib/supabase-admin';
import { digest } from '@/lib/sales-security';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    if (!await hasSalesManagerSession()) return NextResponse.json({ error: 'Staff sign-in required.' }, { status: 401 });

    const origin = request.headers.get('origin');
    if (origin && new URL(origin).origin !== request.nextUrl.origin) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const body = await request.json();
    const ticketId = typeof body.ticketId === 'string' ? body.ticketId.trim() : '';
    const staffName = typeof body.staffName === 'string' ? body.staffName.trim().replace(/\s+/g, ' ') : '';
    const action = body.action === undefined ? 'check' : body.action;

    if (action !== 'check' && action !== 'redeem') {
      return NextResponse.json({ error: 'Invalid ticket action.' }, { status: 400 });
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ticketId)) {
      return NextResponse.json({ error: 'That QR code is not a RIENG event ticket.' }, { status: 400 });
    }
    if (staffName.length < 2 || staffName.length > 120) {
      return NextResponse.json({ error: 'Enter the staff member’s name before scanning.' }, { status: 400 });
    }

    await rateLimit(`event-ticket-scan:${digest(staffName.toLowerCase())}`, 240, 60);
    const db = adminDb();
    const { data, error } = action === 'redeem'
      ? await db.rpc('event_ticket_redeem', { p_ticket_id: ticketId, p_staff: staffName })
      : await db.rpc('event_ticket_check', { p_ticket_id: ticketId });

    if (error) throw new Error('Ticket validation is temporarily unavailable.');
    const result = data as {
      status?: string;
      ticket_id?: string;
      event_title?: string;
      buyer_name?: string;
      ticket_number?: number;
      redeemed_at?: string;
      redeemed_by?: string;
    };
    const headers = { 'Cache-Control': 'no-store' };

    if (result.status === 'not_found') {
      return NextResponse.json({ status: result.status, message: 'Ticket not found.' }, { status: 404, headers });
    }
    if (result.status === 'already_redeemed') {
      return NextResponse.json({ ...result, message: 'This ticket has already been used.' }, { status: 409, headers });
    }
    if (result.status === 'cancelled') {
      return NextResponse.json({ ...result, message: 'This ticket has been cancelled.' }, { status: 409, headers });
    }
    if (result.status === 'redeemed') {
      return NextResponse.json({ ...result, message: 'Entry approved. Ticket marked as used.' }, { headers });
    }
    if (result.status === 'valid') {
      return NextResponse.json({
        ...result,
        message: 'Ticket is valid. Check the holder, then confirm entry to mark it as used.',
      }, { headers });
    }

    throw new Error('The ticket status could not be confirmed.');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Ticket validation failed.';
    return NextResponse.json({ error: message }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
}
