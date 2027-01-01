"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useHydrated } from "@/lib/session";
import { preferencesAllowed } from "@/lib/consent";
import { cn } from "@/lib/cn";
function useToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const dark = hydrated && resolvedTheme === "dark";
  function toggle() {
    setTheme(dark ? "light" : "dark");
    // next-themes saves the theme itself; without consent, keep it for this page only
    if (!preferencesAllowed()) setTimeout(() => localStorage.removeItem("theme"), 0);
  }
  return { dark, toggle };
}
export function ThemeToggle() {
  const { dark, toggle } = useToggle();
  return (
    <button
      type="button"
      onClick={toggle}
      className="grid size-9 place-items-center rounded-full text-fg transition hover:bg-surface-2"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  );
}
/** Full-width row with a switch, for the phone menu. */
export function ThemeSwitchRow({ label }: { label: string }) {
  const { dark, toggle } = useToggle();
  return (
    <button type="button" role="switch" aria-checked={dark} onClick={toggle} className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left hover:bg-surface-2">
      {dark ? <Moon className="size-5 text-muted" /> : <Sun className="size-5 text-muted" />}
      <span className="flex-1 font-medium">{label}</span>
      <span aria-hidden className={cn("relative h-6 w-11 rounded-full transition", dark ? "bg-primary" : "bg-fg/20")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", dark ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}
