import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsletterLink } from "@/components/layout/newsletter-link";
export const metadata: Metadata = { title: "Newsletter" };
export default function NewsletterPage() {
  return (
    <Suspense>
      <NewsletterLink />
    </Suspense>
  );
}
