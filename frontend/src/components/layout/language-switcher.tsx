"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Languages } from "lucide-react";
import { LANGS, setLang, useLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/cn";
export function LanguageSwitcher({ className }: { className?: string }) {
  const lang = useLang();
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className={cn("relative", className)} ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-1 rounded-full px-2 text-xs font-semibold hover:bg-surface-2"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("lang.choose")}
      >
        <Languages className="size-[18px]" />
        <span className="hidden sm:inline">{LANGS.find((l) => l.id === lang)?.short}</span>
      </button>
      {open && (
        <ul role="listbox" aria-label={t("lang.choose")} className="absolute right-0 top-11 z-[60] w-44 rounded-2xl border border-line bg-surface p-1.5 shadow-xl">
          {LANGS.map((l) => (
            <li key={l.id}>
              <button
                role="option"
                aria-selected={l.id === lang}
                lang={l.id}
                onClick={() => {
                  setLang(l.id);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-surface-2"
              >
                {l.label}
                {l.id === lang && <Check className="size-4 text-primary" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
