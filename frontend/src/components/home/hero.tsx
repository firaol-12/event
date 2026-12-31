import Image from "next/image";
import { HERO_IMAGE } from "@/lib/data";

/**
 * Festival illustration behind a centred title and the ticket slider. The picture stops a
 * little above the bottom of the section, so the cards hang over its lower edge.
 * Text is white with festival-yellow, shadowed in the sky's deep blue so it reads on the sky.
 */
/** `children` is the slider, streamed in once events load. */
export function Hero({ children }: { children: React.ReactNode }) {
  return (
    <section className="relative w-full pb-2">
      <div className="absolute inset-x-0 top-0 bottom-0 overflow-hidden md:bottom-[110px]">
        <Image
          src={HERO_IMAGE}
          alt="Friends celebrating at a street festival with flags, drums and confetti"
          fill
          preload
          sizes="100vw"
          quality={85}
          className="object-cover object-[68%_70%] md:object-[50%_75%]"
        />
        {/* Deeper sky blue behind the text, fading out before the characters */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a4fae]/55 via-[#0a4fae]/15 to-transparent" />
      </div>

      <div className="relative px-4 pt-24 text-center text-white [text-shadow:0_2px_14px_rgba(0,45,120,0.45)] md:pt-36">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/95 sm:text-sm">
          <span className="text-[#ffd84d]">•</span> EventSphere Events <span className="text-[#ffd84d]">•</span>
        </p>
        <h1 className="mx-auto mt-3 max-w-3xl font-display text-[36px] leading-[1.05] sm:text-6xl lg:text-7xl">
          Find your next <span className="text-[#ffd84d]">celebration</span>
        </h1>
      </div>

      <div className="relative mt-5 pb-3 text-white md:mt-12 md:pb-0 md:pt-24 lg:pt-32">
        {children}
      </div>
    </section>
  );
}
