import 'server-only';

import qrcode from 'qrcode-generator';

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

function storageConfig() {
  const rawUrl = process.env.EVENT_TICKET_STORAGE_URL;
  const token = process.env.EVENT_TICKET_STORAGE_TOKEN;
  if (!rawUrl || !token) {
    throw new Error('Cloudflare ticket QR storage is not configured. Set EVENT_TICKET_STORAGE_URL and EVENT_TICKET_STORAGE_TOKEN.');
  }

  const url = new URL(rawUrl);
  if (url.protocol !== 'https:') throw new Error('Ticket QR storage must use HTTPS.');
  return { baseUrl: url.origin, token };
}

export function eventTicketQrUrl(ticketId: string): string {
  const { baseUrl } = storageConfig();
  return `${baseUrl}/image/${ticketId}.svg`;
}

export async function storeEventTicketQr(ticketId: string): Promise<string> {
  const { baseUrl, token } = storageConfig();
  const svg = makeEventTicketQrSvg(ticketId);
  const response = await fetch(`${baseUrl}/upload/${ticketId}.svg`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'image/svg+xml; charset=utf-8',
    },
    body: svg,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Cloudflare could not store the ticket QR (HTTP ${response.status}).`);
  }

  return `${baseUrl}/image/${ticketId}.svg`;
}
