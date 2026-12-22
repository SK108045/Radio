import 'server-only';

import qrcode from 'qrcode-generator';
import { radioBackendFetch, radioBackendUrl } from '@/lib/radio-backend';

export const EVENT_TICKET_PRICES = {
  1: 600,
  2: 1000,
} as const;

export function makeEventTicketQrSvg(ticketId: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(`RIENGTICKET:${ticketId}`);
  qr.make();
  return qr.createSvgTag({ cellSize: 8, margin: 4, scalable: true });
}

export function eventTicketQrUrl(ticketId: string): string {
  return radioBackendUrl(`/image/${ticketId}.svg`);
}

export async function storeEventTicketQr(ticketId: string): Promise<string> {
  const svg = makeEventTicketQrSvg(ticketId);
  const response = await radioBackendFetch(`/upload/${ticketId}.svg`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
    body: svg,
  });
  if (!response.ok) throw new Error(`Cloudflare could not store the ticket QR (HTTP ${response.status}).`);
  return eventTicketQrUrl(ticketId);
}
