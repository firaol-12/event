import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { T } from "@/lib/i18n";

/**
 * Compact two-panel layout for sign-in and registration, sized to fit one screen.
 * No site navbar or footer here; a "Back to home" link and the theme switch replace them.
 * Laptop: art panel beside the form. Phone and tablet: a short art banner above it.
 */
export function AuthShell({
  title,
  subtitle,
  panelTitle,
  panelText,
  image,
  imageAlt,
  children,
}: {
  title: React.ReactNode;
  subtitle: React.ReactNode;
  panelTitle: React.ReactNode;
  panelText: React.ReactNode;
  image: string;
  imageAlt: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col px-3 py-3 sm:px-6 sm:py-5">
      <div className="mx-auto flex w-full max-w-[920px] items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface hover:text-fg">
          <ArrowLeft className="size-4" /> <T k="auth.back" />
        </Link>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center py-3">
        <div className="grid w-full max-w-[920px] gap-3 rounded-[1.75rem] bg-surface p-2.5 shadow-xl shadow-primary/5 sm:p-3 lg:grid-cols-[0.95fr_1fr]">
          <div className="relative h-20 overflow-hidden rounded-[1.25rem] bg-primary text-white sm:h-32 lg:h-auto lg:min-h-[520px]">
            <Image src={image} alt={imageAlt} fill preload sizes="(max-width: 1024px) 100vw, 440px" className="object-cover object-[50%_45%] lg:object-bottom" />
            {/* Brand purple from the top, fading so the characters show at the bottom */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#7c5cff]/90 via-[#7c5cff]/50 to-transparent lg:bg-gradient-to-b lg:from-[#7c5cff] lg:via-[#7c5cff]/70 lg:via-40% lg:to-transparent" />
            <div className="absolute -right-12 -top-12 hidden size-44 rounded-full bg-[#f2725b]/35 blur-3xl lg:block" aria-hidden />
            <div className="relative flex h-full items-center p-5 lg:block lg:h-auto lg:p-8">
              <h2 className="max-w-[16rem] font-display text-xl leading-[1.1] sm:max-w-xs sm:text-2xl lg:max-w-sm lg:text-[2.1rem]">{panelTitle}</h2>
              <p className="mt-3 hidden max-w-xs text-sm text-white/85 lg:block">{panelText}</p>
            </div>
          </div>

          <div className="flex flex-col justify-center px-3 pb-4 pt-1 sm:px-8 lg:px-10 lg:py-6">
            <div className="mx-auto w-full max-w-sm">
              <Link href="/" className="mx-auto hidden w-fit sm:block" aria-label="Elite Events home">
                <Image src="/brand/logo.png" alt="Elite Events" width={60} height={36} className="h-9 w-auto" />
              </Link>
              <h1 className="mt-1 text-center font-display text-[1.75rem] leading-tight sm:mt-2 sm:text-3xl">{title}</h1>
              <p className="mt-0.5 text-center text-xs text-muted sm:text-sm">{subtitle}</p>
              <div className="mt-5">{children}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The highlighted words in the panel headline, with a hand-drawn underline in festival yellow. */
export function Underlined({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap text-[#ffd84d]">
      {children}
      <svg viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2.5 w-full text-[#ffd84d]" aria-hidden>
        <path d="M2 9 C 50 2, 120 2, 198 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>
  );
}
