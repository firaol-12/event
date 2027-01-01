"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Cookie, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TicketFrame } from "@/components/ui/ticket-frame";
import { closeCookieSettings, setConsent, useConsent, useSettingsOpen } from "@/lib/consent";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/cn";
/**
 * Asks once which cookies the visitor allows, in the site's ticket frame. It comes back from
 * "Cookie settings" in the footer. Nothing optional is stored until the visitor answers.
 */
export function CookieBanner() {
  const consent = useConsent();
  const reopened = useSettingsOpen();
  const t = useT();
  const [choosing, setChoosing] = useState(false);
  // null = not touched yet: show the saved choice (or on, for a first visit)
  const [draft, setPrefs] = useState<boolean | null>(null);
  const prefs = draft ?? consent?.preferences ?? true;
  // undefined = still hydrating, so the banner never flashes for people who already answered
  const show = consent !== undefined && (consent === null || reopened);
  const detailed = choosing || reopened;
  function answer(preferences: boolean) {
    setConsent(preferences);
    setPrefs(null);
    setChoosing(false);
  }
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="cookie"
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-title"
          aria-describedby="cookie-text"
          // data-chat-avoid moves the chat button out of the way while this is on screen
          data-chat-avoid
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: "spring", damping: 26, stiffness: 260 }}
          className="fixed inset-x-3 bottom-3 z-[95] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[400px]"
        >
          <TicketFrame
            topHeight={64}
            top={
              <div className="flex h-full items-center gap-3 bg-primary/10 px-5">
                <span className="grid size-10 place-items-center rounded-xl bg-surface text-primary">
                  <Cookie className="size-5" />
                </span>
                <h2 id="cookie-title" className="flex-1 font-display text-xl leading-tight">{t("cookie.title")}</h2>
                {consent && (
                  <button onClick={() => { closeCookieSettings(); setPrefs(null); }} className="grid size-9 place-items-center rounded-full hover:bg-surface" aria-label={t("cookie.close")}>
                    <X className="size-4" />
                  </button>
                )}
              </div>
            }
            bodyClassName="p-5 pt-4"
          >
            <p id="cookie-text" className="text-sm text-muted">
              {t("cookie.text")} <span className="font-medium text-fg">{t("cookie.noTracking")}</span>
            </p>
            {detailed && (
              <div className="mt-4 space-y-2">
                <div className="flex items-start gap-3 rounded-2xl bg-surface-2 p-3">
                  <Lock className="mt-0.5 size-4 shrink-0 text-muted" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{t("cookie.necessaryTitle")}</p>
                    <p className="text-xs text-muted">{t("cookie.necessaryText")}</p>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-muted">{t("cookie.always")}</span>
                </div>
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-surface-2 p-3">
                  <Cookie className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{t("cookie.prefsTitle")}</span>
                    <span className="block text-xs text-muted">{t("cookie.prefsText")}</span>
                  </span>
                  <input type="checkbox" role="switch" checked={prefs} onChange={(e) => setPrefs(e.target.checked)} className="peer sr-only" aria-label={t("cookie.prefsTitle")} />
                  <span
                    aria-hidden
                    className={cn(
                      "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-2 peer-focus-visible:ring-primary",
                      prefs ? "bg-primary" : "bg-fg/20",
                    )}
                  >
                    <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", prefs ? "left-[22px]" : "left-0.5")} />
                  </span>
                </label>
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => answer(false)}>{t("cookie.necessary")}</Button>
              {detailed ? (
                <Button size="sm" onClick={() => answer(prefs)}>{t("cookie.save")}</Button>
              ) : (
                <Button size="sm" onClick={() => answer(true)}>{t("cookie.allow")}</Button>
              )}
            </div>
            {!detailed && (
              <button onClick={() => setChoosing(true)} className="mx-auto mt-2 block text-xs font-semibold text-primary underline-offset-4 hover:underline">
                {t("cookie.customize")}
              </button>
            )}
          </TicketFrame>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
