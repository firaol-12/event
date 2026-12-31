"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, CameraOff, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CheckInResult, RecentTicket } from "@eventsphere/shared";
import { api, ApiRequestError } from "@/lib/api";


// BarcodeDetector is available in Chromium-based browsers; others fall back to manual entry.
interface Detector { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> }
declare global {
  interface Window { BarcodeDetector?: new (o: { formats: string[] }) => Detector }
}

export function CheckIn() {
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [recent, setRecent] = useState<RecentTicket[]>([]);
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const supported = typeof window !== "undefined" && !!window.BarcodeDetector;

  const loadRecent = useCallback(
    () => api<RecentTicket[]>("/organizer/tickets/recent", { cache: "no-store" }).then(setRecent).catch(() => undefined),
    [],
  );
  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  // The API only finds tickets for this organizer's own events
  const submit = useCallback(
    async (token: string) => {
      if (!token.trim()) return;
      setCode("");
      try {
        setResult(await api<CheckInResult>("/organizer/check-in", { method: "POST", json: { qrToken: token.trim() } }));
        void loadRecent();
      } catch (err) {
        setResult({ ok: false, message: err instanceof ApiRequestError ? err.message : "Could not reach the server" });
      }
    },
    [loadRecent],
  );

  useEffect(() => {
    if (!scanning) return;
    let stream: MediaStream | undefined;
    let raf = 0;
    let stopped = false;
    const detector = new window.BarcodeDetector!({ formats: ["qr_code"] });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!videoRef.current || stopped) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        let last = "";
        const tick = async () => {
          if (stopped || !videoRef.current) return;
          const codes = await detector.detect(videoRef.current).catch(() => []);
          const v = codes[0]?.rawValue;
          if (v && v !== last) {
            last = v;
            void submit(v);
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setCamError("Camera permission denied or not available.");
        setScanning(false);
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [scanning, submit]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Ticket check-in</h1>
        <p className="mt-1 text-sm text-muted">Scan the guest&apos;s QR code or type the ticket code.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl bg-surface p-6 shadow-sm">
          <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl bg-neutral-900">
            {scanning ? (
              <>
                <video ref={videoRef} className="size-full object-cover" muted playsInline />
                <div className="absolute inset-10 rounded-3xl border-4 border-white/80" />
                <motion.div className="absolute inset-x-10 h-0.5 bg-accent shadow-[0_0_12px_var(--accent)]" animate={{ top: ["15%", "85%", "15%"] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} />
              </>
            ) : (
              <p className="p-6 text-center text-sm text-white/60">{supported ? "Camera is off" : "This browser can't scan QR codes. Use manual entry."}</p>
            )}
          </div>
          {camError && <p className="mt-2 text-xs text-accent">{camError}</p>}
          <Button className="mt-4 w-full" variant={scanning ? "outline" : "primary"} disabled={!supported} onClick={() => { setCamError(null); setScanning((s) => !s); }}>
            {scanning ? <><CameraOff className="size-4" /> Stop camera</> : <><Camera className="size-4" /> Start camera</>}
          </Button>
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); submit(code); }}>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ES-xxxxxxxx" maxLength={80} className="h-11 flex-1 rounded-full bg-surface-2 px-4 text-sm outline-none focus:ring-2 focus:ring-primary" aria-label="Ticket code" />
            <Button type="submit" variant="dark">Check in</Button>
          </form>
        </section>

        <section className="space-y-4">
          <AnimatePresence mode="wait">
            {result && (
              <motion.div
                key={result.message + (result.booking?.id ?? "")}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className={`flex items-center gap-4 rounded-3xl p-6 ${result.ok ? "bg-green-500 text-white" : "bg-accent text-white"}`}
                role="status"
              >
                {result.ok ? <CheckCircle2 className="size-10" /> : <XCircle className="size-10" />}
                <div>
                  <p className="text-lg font-bold">{result.message}</p>
                  {result.booking && <p className="text-sm text-white/85">{result.booking.eventTitle} · {result.booking.quantity} guest(s)</p>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="rounded-3xl bg-surface p-6 shadow-sm">
            <h2 className="font-bold">Recent tickets for your events</h2>
            <p className="text-xs text-muted">Click one to check it in without the camera.</p>
            <ul className="mt-3 space-y-2">
              {recent.map((t) => (
                <li key={t.bookingId}>
                  <button onClick={() => submit(t.qrToken)} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-left text-sm hover:bg-line">
                    <span className="truncate">{t.eventTitle} · {t.quantity} guest(s)</span>
                    <span className="shrink-0 text-xs text-muted">{t.checkedInAt ? "✓ in" : "not scanned"}</span>
                  </button>
                </li>
              ))}
              {recent.length === 0 && <li className="text-sm text-muted">No tickets sold for your upcoming events yet.</li>}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
