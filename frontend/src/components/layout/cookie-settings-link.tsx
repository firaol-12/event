"use client";
import { openCookieSettings } from "@/lib/consent";
import { T } from "@/lib/i18n";
export function CookieSettingsLink({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      <T k="cookie.settings" />
    </button>
  );
}
