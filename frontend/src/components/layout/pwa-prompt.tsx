"use client";
// PWA install prompt. It waits until the cookie banner is answered so both don't clash.
// The browser fires "beforeinstallprompt" when the app is installable; we store it and
// show our own panel. iOS never fires the event, so on Safari we show a manual "add to
// home screen" hint instead.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Share, X } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useConsent } from "@/lib/consent";
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const DISMISSED_KEY = "pwa-dismissed";
function wasDismissed() {
  try { return !!localStorage.getItem(DISMISSED_KEY); } catch { return false; }
}
function dismiss() {
  try { localStorage.setItem(DISMISSED_KEY, "1"); } catch {}
}
function isIos() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as { MSStream?: unknown }).MSStream;
}
function isInStandaloneMode() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}
export function PwaPrompt() {
  const consent = useConsent();
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);
  // Capture the browser's install event
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  // Show only once cookie consent is answered (not null) and only once per browser
  useEffect(() => {
    if (consent === undefined || consent === null) return; // consent not yet answered
    if (wasDismissed()) return;
    if (isInStandaloneMode()) return;
    const isIosInstallable = isIos() && !isInStandaloneMode();
    if (prompt || isIosInstallable) {
      // Small delay so it doesn't pop up the instant the cookie banner closes
      const t = setTimeout(() => setShow(true), 1200);
      return () => clearTimeout(t);
    }
  }, [consent, prompt]);
  function close() {
    dismiss();
    setShow(false);
  }
  async function install() {
    if (!prompt) return close();
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") dismiss();
    setShow(false);
  }
  const ios = isIos();
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: "spring", damping: 26, stiffness: 260 }}
          className="fixed inset-x-3 bottom-3 z-[95] sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[360px]"
          // data-chat-avoid keeps the chat button out of the way while this is visible
          data-chat-avoid
          role="dialog"
          aria-labelledby="pwa-title"
        >
          {/* Horizontal ticket shape */}
          <div className="flex items-stretch overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl ticket-h [--cut:88px] [--r:11px]">
            <span className="hidden w-[88px] shrink-0 place-items-center sm:grid">
              <Image src="/brand/pwa/icon-192.png" alt="" width={56} height={56} className="rounded-2xl" />
            </span>
            <span className="my-4 hidden border-l-2 border-dashed border-line sm:block" aria-hidden />
            <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 sm:hidden">
                  <Image src="/brand/pwa/icon-192.png" alt="" width={44} height={44} className="shrink-0 rounded-xl" />
                </div>
                <div className="min-w-0 flex-1">
                  <p id="pwa-title" className="font-bold leading-snug">Add Elite Events to your home screen</p>
                  <p className="mt-0.5 text-xs text-muted">Open it like a native app — no browser bar.</p>
                </div>
                <button onClick={close} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-surface-2" aria-label="Dismiss">
                  <X className="size-4" />
                </button>
              </div>
              {ios ? (
                <p className="rounded-2xl bg-surface-2 px-3 py-2 text-xs text-muted">
                  Tap <Share className="inline-block size-3.5 align-text-bottom text-sky" /> <strong>Share</strong> in Safari, then <strong>Add to Home Screen</strong>.
                </p>
              ) : (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={close} className="flex-1">Not now</Button>
                  <Button size="sm" onClick={install} className="flex-1"><Download className="size-4" /> Install</Button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
