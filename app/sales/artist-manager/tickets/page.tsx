import { adminDb } from '@/lib/supabase-admin';
import { hasSalesManagerSession, isSalesManagerConfigured } from '@/lib/sales-manager-auth';
import { ArtistManagerLogin } from '../manager-client';
import { EventTicketDashboard } from './manager-client';

export const dynamic = 'force-dynamic';

export default async function EventTicketAdminPage() {
  const configured = isSalesManagerConfigured();
  const authenticated = configured && await hasSalesManagerSession();
  if (!authenticated) return <ArtistManagerLogin configured={configured} />;

  const db = adminDb();
  const [eventsResult, ordersResult, ticketsResult] = await Promise.all([
    db.from('event_ticket_events')
      .select('id,title,slug,description,venue,starts_at,status,created_at')
      .order('created_at', { ascending: false }),
    db.from('event_ticket_orders')
      .select('id,buyer_name,buyer_phone,buyer_email,ticket_type,ticket_count,amount_ksh,payment_status,paystack_reference,created_at')
      .order('created_at', { ascending: false })
      .limit(200),
    db.from('event_tickets').select('id,status'),
  ]);

  if (eventsResult.error || ordersResult.error || ticketsResult.error) {
    throw new Error('Event ticket records could not be loaded. Apply the event ticketing migration and check Supabase.');
  }

  const orders = ordersResult.data || [];
  const tickets = ticketsResult.data || [];
  const ticketStats = {
    valid: tickets.filter(ticket => ticket.status === 'valid').length,
    redeemed: tickets.filter(ticket => ticket.status === 'redeemed').length,
    cancelled: tickets.filter(ticket => ticket.status === 'cancelled').length,
  };
  const paidRevenue = orders
    .filter(order => order.payment_status === 'paid')
    .reduce((sum, order) => sum + Number(order.amount_ksh), 0);

  return (
    <EventTicketDashboard
      events={eventsResult.data || []}
      orders={orders}
      ticketStats={ticketStats}
      paidRevenue={paidRevenue}
    />
  );
}
