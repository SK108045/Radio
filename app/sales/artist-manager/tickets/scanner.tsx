'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, CircleAlert, LoaderCircle, ScanLine } from 'lucide-react';

type ScanResult = {
  status: string;
  message?: string;
  event_title?: string;
  buyer_name?: string;
  ticket_number?: number;
  redeemed_at?: string;
  redeemed_by?: string;
};

type Detector = {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
};

function ticketIdFromQr(value: string) {
  const candidate = value.trim().replace(/^RIENGTICKET:/i, '');
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(candidate) ? candidate : '';
}

export default function EventTicketScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const busyRef = useRef(false);
  const lastScannedRef = useRef({ id: '', at: 0 });
  const [staffName, setStaffName] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState('');

  async function validateTicket(raw: string) {
    const ticketId = ticketIdFromQr(raw);
    if (!ticketId) {
      setError('That is not a valid RIENG ticket QR code.');
      setResult(null);
      return;
    }
    if (busyRef.current) return;

    busyRef.current = true;
    setPending(true);
    setError('');
    setResult(null);
    lastScannedRef.current = { id: ticketId, at: Date.now() };

    try {
      const response = await fetch('/api/events/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId, staffName }),
        cache: 'no-store',
      });
      const payload = await response.json();
      setResult(payload as ScanResult);
      if (!response.ok && !payload.status) setError(payload.error || payload.message || 'Ticket validation failed.');
      setManualCode('');
    } catch {
      setError('The ticket could not be checked. Check the connection and try again.');
    } finally {
      setPending(false);
      busyRef.current = false;
    }
  }

  async function startCamera() {
    setCameraError('');
    if (!staffName.trim()) {
      setCameraError('Enter the staff member’s name first.');
      return;
    }
    const BarcodeDetectorApi = (window as unknown as { BarcodeDetector?: new (options?: { formats: string[] }) => Detector }).BarcodeDetector;
    if (!BarcodeDetectorApi) {
      setCameraError('QR camera scanning is not supported in this browser. Use the manual ticket code field below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const detector = new BarcodeDetectorApi({ formats: ['qr_code'] });
      const scanFrame = async () => {
        if (!streamRef.current || !videoRef.current) return;
        const video = videoRef.current;
        if (video.readyState >= 2 && !busyRef.current) {
          try {
            const codes = await detector.detect(video);
            const rawValue = codes.find(code => code.rawValue)?.rawValue;
            const id = rawValue ? ticketIdFromQr(rawValue) : '';
            const last = lastScannedRef.current;
            const recentlyScanned = id && id === last.id && Date.now() - last.at < 2500;
            if (rawValue && !recentlyScanned) {
              await validateTicket(rawValue);
            }
          } catch {
            // Keep the camera active; the manual code entry is always available.
          }
        }
        if (streamRef.current) window.setTimeout(scanFrame, 250);
      };
      void scanFrame();
    } catch {
      setCameraError('Camera access was blocked or unavailable. Allow camera permission, or use manual code entry.');
      stopCamera();
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  }

  useEffect(() => () => stopCamera(), []);

  const isRedeemed = result?.status === 'redeemed';
  const alreadyUsed = result?.status === 'already_redeemed';

  return (
    <section className="rounded-2xl border border-white/10 bg-[#101010] p-5 sm:p-7">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-red-500/10 p-3 text-red-400"><ScanLine className="h-5 w-5" /></div>
        <div>
          <h2 className="text-xl font-black uppercase">Gate check-in</h2>
          <p className="text-sm text-white/45">Scan the ticket QR or enter its code manually.</p>
        </div>
      </div>

      <label className="block text-xs font-bold uppercase tracking-wider text-white/50">
        Staff member
        <input value={staffName} onChange={event => setStaffName(event.target.value)} placeholder="Your name" maxLength={120}
          className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none focus:border-red-500" />
      </label>

      <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-black">
        <video ref={videoRef} muted playsInline className={`aspect-video w-full object-cover ${cameraActive ? 'block' : 'hidden'}`} />
        {!cameraActive && <div className="flex aspect-video flex-col items-center justify-center gap-3 text-white/30">
          <Camera className="h-9 w-9" />
          <p className="text-xs font-bold uppercase tracking-widest">Camera preview</p>
        </div>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!cameraActive ? (
          <button type="button" onClick={startCamera} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-red-500">
            <Camera className="h-4 w-4" /> Start camera
          </button>
        ) : (
          <button type="button" onClick={stopCamera} className="rounded-lg border border-white/15 px-4 py-3 text-xs font-black uppercase tracking-wider text-white/70 hover:bg-white/5">Stop camera</button>
        )}
      </div>

      <form onSubmit={event => { event.preventDefault(); void validateTicket(manualCode); }} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <input value={manualCode} onChange={event => setManualCode(event.target.value)} placeholder="Paste ticket UUID or RIENGTICKET: code"
          className="h-12 min-w-0 flex-1 rounded-xl border border-white/10 bg-black px-4 text-sm text-white outline-none focus:border-red-500" />
        <button type="submit" disabled={pending || !manualCode.trim() || staffName.trim().length < 2}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-5 text-xs font-black uppercase tracking-wider text-white disabled:opacity-40">
          {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />} Verify
        </button>
      </form>

      {cameraError && <p role="alert" className="mt-3 text-sm text-amber-300">{cameraError}</p>}
      {error && <p role="alert" className="mt-3 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      {result && (
        <div className={`mt-5 rounded-xl border p-4 ${isRedeemed ? 'border-emerald-500/30 bg-emerald-500/10' : alreadyUsed ? 'border-amber-500/30 bg-amber-500/10' : 'border-red-500/30 bg-red-500/10'}`}>
          <div className="flex items-center gap-2">
            {isRedeemed ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <CircleAlert className="h-5 w-5 text-amber-300" />}
            <p className="font-bold text-white">{result.message || (isRedeemed ? 'Entry approved.' : 'Ticket status returned.')}</p>
          </div>
          {result.event_title && <p className="mt-3 text-sm text-white/75">{result.event_title}</p>}
          {result.buyer_name && <p className="mt-1 text-xs text-white/50">Ticket holder: {result.buyer_name}</p>}
          {result.ticket_number && <p className="mt-1 text-xs text-white/50">Ticket #{result.ticket_number}</p>}
          {result.redeemed_at && <p className="mt-1 text-xs text-white/40">Redeemed {new Date(result.redeemed_at).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' })}{result.redeemed_by ? ` by ${result.redeemed_by}` : ''}</p>}
        </div>
      )}
    </section>
  );
}
