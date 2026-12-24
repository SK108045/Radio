import 'server-only';

import { Buffer } from 'node:buffer';
import { deflateSync } from 'node:zlib';
import qrcode from 'qrcode-generator';
import { radioBackendFetch, radioBackendUrl } from '@/lib/radio-backend';

export { EVENT_TICKET_TIERS } from '@/lib/event-ticket-tiers';

type QrMatrix = {
  addData(value: string): void;
  make(): void;
  getModuleCount(): number;
  isDark(row: number, column: number): boolean;
};

const PNG_CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let value = n;
    for (let bit = 0; bit < 8; bit++) {
      value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    }
    table[n] = value >>> 0;
  }
  return table;
})();

function pngCrc32(data: Buffer) {
  let crc = 0xffffffff;
  for (const byte of data) crc = PNG_CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  typeBuffer.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(pngCrc32(Buffer.concat([typeBuffer, data])), 8 + data.length);
  return chunk;
}

export function makeEventTicketQrPng(ticketId: string): Buffer {
  const qr = qrcode(0, 'M') as unknown as QrMatrix;
  qr.addData(`RIENGTICKET:${ticketId}`);
  qr.make();

  // Render the QR matrix as a clean, high-resolution grayscale PNG.
  const moduleCount = qr.getModuleCount();
  const scale = 8;
  const margin = 4;
  const dimension = (moduleCount + margin * 2) * scale;
  const stride = dimension + 1;
  const pixels = Buffer.alloc(stride * dimension, 0xff);

  for (let y = 0; y < dimension; y++) pixels[y * stride] = 0;

  for (let row = 0; row < moduleCount; row++) {
    for (let column = 0; column < moduleCount; column++) {
      if (!qr.isDark(row, column)) continue;
      const left = (column + margin) * scale;
      const top = (row + margin) * scale;
      for (let dy = 0; dy < scale; dy++) {
        const rowOffset = (top + dy) * stride + 1 + left;
        pixels.fill(0, rowOffset, rowOffset + scale);
      }
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(dimension, 0);
  header.writeUInt32BE(dimension, 4);
  header[8] = 8;  // 8-bit grayscale
  header[9] = 0;  // grayscale color type
  header[10] = 0; // compression method
  header[11] = 0; // filter method
  header[12] = 0; // no interlace

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const imageData = deflateSync(pixels, { level: 9 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', header),
    pngChunk('IDAT', imageData),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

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
