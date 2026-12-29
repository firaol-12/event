"use client";
import { Turnstile } from "@marsidev/react-turnstile";
import { useTheme } from "next-themes";

// Cloudflare's public test key always passes. Set NEXT_PUBLIC_TURNSTILE_SITE_KEY for real use.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";

/** Gets a Turnstile token. The API must verify it with Cloudflare siteverify. */
export function HumanCheck({ onToken }: { onToken: (token: string) => void }) {
  const { resolvedTheme } = useTheme();
  return (
    <div className="min-h-[65px]">
      <Turnstile
        key={resolvedTheme}
        siteKey={SITE_KEY}
        onSuccess={onToken}
        onExpire={() => onToken("")}
        onError={() => onToken("")}
        options={{ theme: resolvedTheme === "dark" ? "dark" : "light", size: "flexible" }}
      />
    </div>
  );
}
