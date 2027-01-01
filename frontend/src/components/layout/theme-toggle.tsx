"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useHydrated } from "@/lib/session";
import { preferencesAllowed } from "@/lib/consent";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const dark = hydrated && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => {
        setTheme(dark ? "light" : "dark");
        // next-themes saves the theme itself; without consent, keep it for this page only
        if (!preferencesAllowed()) setTimeout(() => localStorage.removeItem("theme"), 0);
      }}
      className="grid size-9 place-items-center rounded-full text-fg transition hover:bg-surface-2"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  );
}
