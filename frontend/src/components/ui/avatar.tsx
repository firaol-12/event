import Image from "next/image";
import { cn } from "@/lib/cn";

/** Round avatar. `ring` draws the animated story-style gradient border. */
export function Avatar({
  src,
  alt,
  size = 40,
  ring = false,
  className,
}: {
  src: string;
  alt: string;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  const img = (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      className="aspect-square rounded-full object-cover"
      style={{ width: size, height: size }}
    />
  );
  if (!ring) return <span className={cn("inline-block shrink-0 rounded-full", className)}>{img}</span>;
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center rounded-full p-[3px]", className)}>
      <span className="story-ring absolute inset-0 animate-spin-slow rounded-full" aria-hidden />
      <span className="relative rounded-full bg-surface p-[2px]">{img}</span>
    </span>
  );
}

export function AvatarStack({ srcs, size = 32 }: { srcs: string[]; size?: number }) {
  return (
    <div className="flex -space-x-2.5">
      {srcs.map((s, i) => (
        <span key={s} className="rounded-full ring-2 ring-surface" style={{ zIndex: srcs.length - i }}>
          <Avatar src={s} alt="" size={size} />
        </span>
      ))}
    </div>
  );
}
