'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

type Props = {
  reference: string;
  ticketCount: number;
};

export default function AutoDownloadTickets({ reference, ticketCount }: Props) {
  const [status, setStatus] = useState('Preparing your PNG ticket download…');
  const downloadUrl = `/api/events/ticket-download?reference=${encodeURIComponent(reference)}`;

  useEffect(() => {
    const storageKey = `rieng-ticket-download:${reference}`;

    try {
      if (window.sessionStorage.getItem(storageKey) === 'started') {
        setStatus('Your ticket download was already started in this tab.');
        return;
      }
    } catch {
      // Continue without the duplicate-download guard when browser storage is unavailable.
    }

    const timer = window.setTimeout(() => {
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = '';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();

      try {
        window.sessionStorage.setItem(storageKey, 'started');
      } catch {
        // The manual download link remains available below.
      }

      setStatus('Your PNG ticket download has started. Check your browser downloads.');
    }, 800);

    return () => window.clearTimeout(timer);
  }, [downloadUrl, reference]);

  return (
    <div className="mt-6 flex flex-col gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-bold text-emerald-200">{status}</p>
        <p className="mt-1 text-xs leading-relaxed text-emerald-100/55">
          {ticketCount === 1
            ? 'Your ticket QR is downloading as a PNG image.'
            : `All ${ticketCount} ticket QR images are bundled as PNG files in one ZIP download.`}
        </p>
      </div>
      <a
        href={downloadUrl}
        download
        className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-black uppercase tracking-wider text-black transition hover:bg-emerald-400"
      >
        <Download className="h-4 w-4" /> Download PNG
      </a>
    </div>
  );
}
