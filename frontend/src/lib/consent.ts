"use client";
// Cookie consent. Necessary storage (sign-in, the Google sign-in check, Cloudflare's security
// check, and this choice itself) is always on. "Preferences" covers what only makes the site
// remember you: language, theme and the assistant's chat history. Without consent none of it
// is written, and withdrawing consent deletes it.
import { useSyncExternalStore } from "react";

export const CONSENT_COOKIE = "ee_consent";
/** Bump when the categories change, so everyone is asked again. */
const VERSION = "1";
const MAX_AGE = 180 * 24 * 3600; // ask again after about six months

export type Consent = { preferences: boolean } | null;
const listeners = new Set<() => void>();
let settingsOpen = false;

function readCookie(): Consent {
  const m = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
  if (!m) return null;
  const [v, prefs] = decodeURIComponent(m[1]).split(":");
  return v === VERSION && (prefs === "all" || prefs === "necessary") ? { preferences: prefs === "all" } : null;
}
let cached: { raw: string; value: Consent } | null = null;
function snapshot(): Consent {
  // Same object while the cookie is unchanged, as useSyncExternalStore requires
  if (!cached || cached.raw !== document.cookie) cached = { raw: document.cookie, value: readCookie() };
  return cached.value;
}
const emit = () => listeners.forEach((l) => l());
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Preference storage this site writes. Kept here so withdrawing consent can remove all of it. */
function clearPreferenceStorage() {
  try {
    for (const k of Object.keys(localStorage)) if (k === "lang" || k === "theme" || k.startsWith("chat:")) localStorage.removeItem(k);
  } catch {
    // storage blocked: nothing was saved
  }
  document.cookie = "lang=; path=/; max-age=0; samesite=lax";
}

export function setConsent(preferences: boolean) {
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${VERSION}:${preferences ? "all" : "necessary"}; path=/; max-age=${MAX_AGE}; samesite=lax${secure}`;
  if (!preferences) clearPreferenceStorage();
  else {
    // Keep what the visitor already chose in this tab
    try {
      const lang = sessionStorage.getItem("lang");
      if (lang) {
        localStorage.setItem("lang", lang);
        document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
      }
    } catch {
      // storage blocked
    }
  }
  settingsOpen = false;
  emit();
}

/** True only when the visitor allowed preference storage. Safe to call anywhere in the browser. */
export function preferencesAllowed() {
  return typeof document !== "undefined" && snapshot()?.preferences === true;
}

/** `undefined` during server render and hydration, then the stored choice (null = not asked yet). */
export function useConsent(): Consent | undefined {
  return useSyncExternalStore(subscribe, snapshot, () => undefined);
}

/** The footer's "Cookie settings" link reopens the banner with the choices shown. */
export function openCookieSettings() {
  settingsOpen = true;
  emit();
}
export function useSettingsOpen() {
  return useSyncExternalStore(subscribe, () => settingsOpen, () => false);
}
export function closeCookieSettings() {
  settingsOpen = false;
  emit();
}
