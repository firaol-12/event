import Image from "next/image";
import Link from "next/link";

/** Brand ticket logo (public/brand/logo.png, transparent, 2x for sharp screens). */
export function Logo({ size = 38 }: { size?: number }) {
  return (
    <Link href="/" className="flex shrink-0 items-center transition hover:scale-[1.03]" aria-label="Elite Events home">
      <Image
        src="/brand/logo.png"
        alt="Elite Events"
        width={Math.round((size * 291) / 176)}
        height={size}
        preload
        className="h-auto"
        style={{ height: size, width: "auto" }}
      />
    </Link>
  );
}
