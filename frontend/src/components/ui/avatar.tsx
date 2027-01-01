"use client";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
// Dark enough for white letters in light and dark mode (at least 4.5:1 contrast)
const COLORS = ["#6d28d9", "#4338ca", "#0369a1", "#0f766e", "#15803d", "#b45309", "#c2410c", "#be185d"];
/** The same name always gets the same color. */
function colorFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return COLORS[h % COLORS.length];
}
/** First letter of the name, whole characters only (Amharic letters and emoji stay intact). */
function initial(name: string) {
  const first = name.trim();
  if (!first) return "?";
  const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(first)[Symbol.iterator]().next().value;
  return (seg?.segment ?? first[0]).toLocaleUpperCase();
}
/** The letter avatar on its own, for places that draw their own frame. */
export function InitialAvatar({ name, size, className }: { name: string; size: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn("grid aspect-square shrink-0 select-none place-items-center rounded-full font-bold leading-none text-white", className)}
      style={{ width: size, height: size, backgroundColor: colorFor(name), fontSize: Math.round(size * 0.42) }}
    >
      {initial(name)}
    </span>
  );
}
/**
 * Round avatar. Without a picture (or if it fails to load) it shows the first letter of
 * `name` on a colored circle. `ring` draws the animated story-style gradient border.
 */
export function Avatar({
  src,
  name,
  alt,
  size = 40,
  ring = false,
  className,
}: {
  src?: string | null;
  /** Used for the letter and its color when there is no picture */
  name: string;
  alt?: string;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const img =
    src && broken !== src ? (
      <Image
        src={src}
        alt={alt ?? name}
        width={size}
        height={size}
        className="aspect-square rounded-full object-cover"
        style={{ width: size, height: size }}
        onError={() => setBroken(src)}
      />
    ) : (
      <InitialAvatar name={name} size={size} />
    );
  if (!ring) return <span className={cn("inline-block shrink-0 rounded-full", className)}>{img}</span>;
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center rounded-full p-[3px]", className)}>
      <span className="story-ring absolute inset-0 animate-spin-slow rounded-full" aria-hidden />
      <span className="relative rounded-full bg-surface p-[2px]">{img}</span>
    </span>
  );
}
