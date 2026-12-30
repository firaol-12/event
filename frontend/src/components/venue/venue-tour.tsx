"use client";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Hand, MapPin, X } from "lucide-react";
import type { EventMedia, Hotspot } from "@eventsphere/shared";

const PanoramaViewer = dynamic(() => import("./panorama-viewer").then((m) => m.PanoramaViewer), {
  ssr: false,
  loading: () => <div className="grid size-full place-items-center text-white/70">Loading 360° view…</div>,
});

export function VenueTour({
  open,
  onClose,
  media,
  venue,
}: {
  open: boolean;
  onClose: () => void;
  media: EventMedia;
  venue: string;
}) {
  const [selected, setSelected] = useState<Hotspot | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => () => onClose(), [onClose]);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] bg-black/80 p-2 backdrop-blur-sm sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={`360° view of ${venue}`}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="relative mx-auto flex h-full max-w-6xl flex-col overflow-hidden rounded-[2rem] bg-neutral-900"
          >
            <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent p-4 text-white">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <MapPin className="size-4" /> {venue}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-white/70">
                  <Hand className="size-3.5" /> Drag to look around. Tap a dot to learn more.
                </p>
              </div>
              <button
                ref={closeRef}
                onClick={onClose}
                className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-white/25"
                aria-label="Close 360° view"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1">
              <PanoramaViewer url={media.url} hotspots={media.hotspots} caption={venue} onSelect={setSelected} />
            </div>
            <AnimatePresence>
              {selected && (
                <motion.div
                  key={selected.id}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 20, opacity: 0 }}
                  className="absolute bottom-16 left-4 z-10 max-w-xs rounded-2xl bg-white p-4 text-neutral-900 shadow-xl"
                >
                  <button onClick={() => setSelected(null)} className="absolute right-2 top-2 p-1 text-neutral-500" aria-label="Close hotspot">
                    <X className="size-4" />
                  </button>
                  <p className="font-semibold">{selected.label}</p>
                  <p className="mt-1 text-sm text-neutral-600">{selected.description}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
