import { Buffer } from 'node:buffer';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabase-admin';
import { makeEventTicketQrPng } from '@/lib/event-tickets';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type TicketRow = { id: string; ticket_number: number };
type PngFile = { name: string; content: Buffer };

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let value = n;
    for (let bit = 0; bit < 8; bit++) value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    table[n] = value >>> 0;
  }
  return table;
})();

function crc32(data: Buffer) {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// Keep multiple-ticket downloads as a ZIP, now containing real PNG image files.
function makeZip(files: PngFile[]) {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let localOffset = 0;

  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8');
    const content = file.content;
    const checksum = crc32(content);
    const local = Buffer.alloc(30 + name.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x0021, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(content.length, 18);
    local.writeUInt32LE(content.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    name.copy(local, 30);
    localParts.push(local, content);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x0021, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(content.length, 20);
    central.writeUInt32LE(content.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(localOffset, 42);
    name.copy(central, 46);
    centralParts.push(central);

    localOffset += local.length + content.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(localOffset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirectory, end]);
}

export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get('reference')?.trim() || '';
  if (!/^RIENG-[A-Za-z0-9-]{20,100}$/.test(reference)) {
    return NextResponse.json({ error: 'A valid ticket payment reference is required.' }, { status: 400 });
  }

  try {
    const db = adminDb();
    const { data: order, error: orderError } = await db
      .from('event_ticket_orders')
      .select('id,ticket_count,payment_status')
      .eq('paystack_reference', reference)
      .maybeSingle();

    if (orderError) throw new Error('Ticket order could not be checked.');
    if (!order) return NextResponse.json({ error: 'Ticket order not found.' }, { status: 404 });
    if (order.payment_status !== 'paid') {
      return NextResponse.json({ error: 'Tickets can only be downloaded after payment is confirmed.' }, { status: 409 });
    }

    const { data: rows, error: ticketsError } = await db
      .from('event_tickets')
      .select('id,ticket_number')
      .eq('order_id', order.id)
      .order('ticket_number', { ascending: true });

    if (ticketsError) throw new Error('Issued tickets could not be loaded.');
    const tickets = (rows || []) as TicketRow[];
    if (tickets.length !== order.ticket_count) {
      return NextResponse.json({ error: 'The issued ticket records are incomplete. Please contact RIENG support.' }, { status: 409 });
    }

    const files: PngFile[] = tickets.map(ticket => ({
      name: `rieng-ticket-${String(ticket.ticket_number).padStart(2, '0')}.png`,
      content: makeEventTicketQrPng(ticket.id),
    }));

    if (files.length === 1) {
      return new NextResponse(files[0].content, {
        headers: {
          'Content-Type': 'image/png',
          'Content-Disposition': `attachment; filename="rieng-ticket-${tickets[0].ticket_number}.png"`,
          'Content-Length': String(files[0].content.length),
          'Cache-Control': 'private, no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const archive = makeZip(files);
    return new NextResponse(archive, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="rieng-tickets-${reference}.zip"`,
        'Content-Length': String(archive.length),
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('RIENG ticket PNG download failed:', error);
    return NextResponse.json({ error: 'Your PNG ticket download could not be prepared. Please try again.' }, { status: 500 });
  }
}
