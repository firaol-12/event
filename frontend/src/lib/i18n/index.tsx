"use client";
// Interface language: English, Amharic or Afaan Oromo. The choice lives in localStorage (and a
// cookie for later server use). Server HTML is English; the chosen language applies on hydration.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { messages, type MessageKey } from "./messages";

export const LANGS = [
  { id: "en", label: "English", short: "EN" },
  { id: "am", label: "አማርኛ", short: "አማ" },
  { id: "om", label: "Afaan Oromoo", short: "OM" },
] as const;
export type Lang = (typeof LANGS)[number]["id"];

const KEY = "lang";
const listeners = new Set<() => void>();
const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.id === v);
function read(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    return isLang(v) ? v : "en";
  } catch {
    return "en";
  }
}
let current: Lang | null = null;
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      current = read();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}
function snapshot(): Lang {
  current ??= read();
  return current;
}

export function setLang(lang: Lang) {
  current = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // private mode: the choice lasts for this page only
  }
  document.cookie = `${KEY}=${lang}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, snapshot, () => "en");
}

type Vars = Record<string, string | number>;
export function translate(lang: Lang, key: MessageKey, vars?: Vars): string {
  let s: string = messages[lang][key] ?? messages.en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** `const t = useT(); t("nav.home")` or `t("tickets.count", { n: 3 })` */
export function useT() {
  const lang = useLang();
  return useCallback((key: MessageKey, vars?: Vars) => translate(lang, key, vars), [lang]);
}

/** For server components: `<T k="home.title" />` renders the text in the chosen language. */
export function T({ k, vars }: { k: MessageKey; vars?: Vars }) {
  return <>{useT()(k, vars)}</>;
}

/** Keeps <html lang> in step with the choice after hydration. */
export function LangSync() {
  const lang = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
