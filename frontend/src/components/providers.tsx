"use client";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";
import { LangSync } from "@/lib/i18n";
import { CookieBanner } from "@/components/layout/cookie-banner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <LangSync />
        {children}
        <CookieBanner />
      </MotionConfig>
    </ThemeProvider>
  );
}
