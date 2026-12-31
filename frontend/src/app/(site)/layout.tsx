import { Suspense } from "react";
import { Navbar, NavbarFallback } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ChatWidget } from "@/components/chat/chat-widget";

/** Every page except sign-in and registration: navbar, footer and the assistant. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* The navbar reads the URL; on routes rendered per request it streams in with the page */}
      <Suspense fallback={<NavbarFallback />}>
        <Navbar />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
      <ChatWidget />
    </>
  );
}
