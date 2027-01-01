"use client";
import { useEffect } from "react";
// Registers the service worker for offline support and faster repeat visits.
// Runs once after hydration; errors are silent (PWA is a progressive enhancement).
export function SwRegister() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
  }, []);
  return null;
}
