"use client";
import { Turnstile } from "@marsidev/react-turnstile";
import { useTheme } from "next-themes";

// Cloudflare's public test key always passes. Set NEXT_PUBLIC_TURNSTILE_SITE_KEY for real use.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";

/** Gets a Turnstile token. The API must verify it with Cloudflare siteverify. */
export function HumanCheck({ onToken }: { onToken: (token: string) => void }) {
  const { resolvedTheme } = useTheme();
  return (
    <div>
      <Turnstile
        key={resolvedTheme}
        siteKey={SITE_KEY}
        onSuccess={onToken}
        onExpire={() => onToken("")}
        onError={() => onToken("")}
        // Only takes space when Cloudflare actually needs the visitor to click
        options={{ theme: resolvedTheme === "dark" ? "dark" : "light", size: "flexible", appearance: "interaction-only" }}
      />
    </div>
  );
}
