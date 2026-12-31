import Image from "next/image";
import Link from "next/link";
import { HERO_IMAGE } from "@/lib/data";

/**
 * Two-panel sign-in layout: a brand panel (festival art under a purple wash, big headline)
 * and the form. Phones get a short banner above the form instead of the side panel.
 */
export function AuthShell({
  title,
  subtitle,
  panelTitle,
  panelText,
  children,
}: {
  title: string;
  subtitle: string;
  panelTitle: React.ReactNode;
  panelText: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-3 pb-10 pt-24 sm:px-6 sm:pt-28">
      <div className="grid gap-3 rounded-[2rem] bg-surface p-3 shadow-xl shadow-primary/5 sm:p-4 lg:grid-cols-[1fr_1.05fr] lg:gap-4">
        <BrandPanel title={panelTitle} text={panelText} />
        <div className="flex flex-col justify-center px-3 pb-6 pt-4 sm:px-8 sm:pb-10 lg:px-12 lg:py-10 xl:px-16">
          <div className="mx-auto w-full max-w-md">
            <Link href="/" className="mx-auto hidden w-fit lg:block" aria-label="EventSphere home">
              <Image src="/brand/logo.png" alt="EventSphere" width={86} height={52} className="h-[52px] w-auto" />
            </Link>
            <h1 className="mt-2 text-center font-display text-4xl leading-tight sm:text-[2.6rem] lg:mt-4">{title}</h1>
            <p className="mt-1 text-center text-sm text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BrandPanel({ title, text }: { title: React.ReactNode; text: string }) {
  return (
    <div className="relative min-h-[230px] sm:min-h-[260px] overflow-hidden rounded-[1.5rem] bg-primary text-white lg:min-h-[640px]">
      <Image
        src={HERO_IMAGE}
        alt=""
        fill
        sizes="(max-width: 1024px) 100vw, 560px"
        className="object-cover object-[72%_85%] lg:object-[62%_100%]"
      />
      {/* Brand purple from the top, fading so the festival crowd shows at the bottom */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#7c5cff] via-[#7c5cff]/85 to-[#7c5cff]/0 lg:via-[#7c5cff]/75 lg:via-45%" />
      <div className="absolute -right-16 -top-16 size-56 rounded-full bg-[#f2725b]/35 blur-3xl" aria-hidden />
      <div className="relative p-6 sm:p-8 lg:p-10">
        <Image src="/brand/logo.png" alt="" width={66} height={40} className="h-10 w-auto lg:hidden" />
        <h2 className="mt-4 max-w-sm font-display text-3xl leading-[1.1] sm:text-4xl lg:mt-0 lg:text-[2.75rem]">{title}</h2>
        <p className="mt-4 hidden max-w-xs text-sm text-white/85 sm:block">{text}</p>
      </div>
    </div>
  );
}

/** The highlighted words in the panel headline, with a hand-drawn underline in festival yellow. */
export function Underlined({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap text-[#ffd84d]">
      {children}
      <svg viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-[#ffd84d]" aria-hidden>
        <path d="M2 9 C 50 2, 120 2, 198 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>
  );
}
