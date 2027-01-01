import Image from "next/image";
import Link from "next/link";
/**
 * Brand ticket logo (public/brand/logo.png, transparent, 2x for sharp screens).
 * `phoneSize` makes it smaller below the md breakpoint.
 */
export function Logo({ size = 38, phoneSize }: { size?: number; phoneSize?: number }) {
  const small = phoneSize ?? size;
  return (
    <Link href="/" className="flex shrink-0 items-center transition hover:scale-[1.03]" aria-label="Elite Events home">
      <Image
        src="/brand/logo.png"
        alt="Elite Events"
        width={Math.round((size * 291) / 176)}
        height={size}
        preload
        className="h-[var(--logo-s)] w-auto md:h-[var(--logo-l)]"
        style={{ "--logo-s": `${small}px`, "--logo-l": `${size}px` } as React.CSSProperties}
      />
    </Link>
  );
}
