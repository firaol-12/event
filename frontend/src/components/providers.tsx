"use client";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";
import { LangSync } from "@/lib/i18n";
import { CookieBanner } from "@/components/layout/cookie-banner";
import { PwaPrompt } from "@/components/layout/pwa-prompt";
import { SwRegister } from "@/components/layout/sw-register";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <LangSync />
        {children}
        <CookieBanner />
        <PwaPrompt />
        <SwRegister />
      </MotionConfig>
    </ThemeProvider>
  );
}
