import type { Metadata } from "next";
import { TicketFrame } from "@/components/ui/ticket-frame";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Elite Events handles account, booking and browser data.",
};

const sections = [
  {
    title: "Information we use",
    text: "Creating an account or signing in can provide a name, email address, password, Google account identifier, verified-email status and optional avatar. Booking and event activity can include your bookings, ticket quantities and QR ticket, event and organizer activity, reviews, follows, organizer messages, support requests and in-app notifications.",
  },
  {
    title: "Browser storage",
    text: "The site uses an essential sign-in cookie and stores a cookie for this privacy choice. If you allow preferences, it may remember language, theme and assistant chat history in browser storage. Assistant history is kept separately for each account or visitor. Cookie settings are available in the footer.",
  },
  {
    title: "Third-party services",
    text: "Google sign-in receives the information you authorize for sign-in. Stripe Checkout receives the buyer name and email and booking details needed to process a card payment; card entry is handled by Stripe. Gmail SMTP through Nodemailer sends verification, reset, booking, reminder and newsletter email. Cloudflare Turnstile runs a security check. Google Gemini is used for assistant responses only when a Gemini API key is configured; otherwise the assistant uses built-in rules.",
  },
  {
    title: "Maps and media",
    text: "Event maps use OpenStreetMap map tiles, which receive normal requests for the map area viewed. Uploaded event media is stored on local server storage or, when configured, an S3-compatible service such as Cloudflare R2.",
  },
  {
    title: "Newsletter",
    text: "Subscribing stores the submitted email address, language choice and confirmation or unsubscribe status. A confirmation email is sent before a subscription is confirmed. The unsubscribe link is available in newsletter email.",
  },
  {
    title: "Assistant",
    text: "Messages you send to the assistant are sent to the site server so it can find events or show and manage your bookings. It can create a support request containing the message and, if signed in, associate it with your account. Saved chat history may remain in browser storage only if you allow preferences.",
  },
  {
    title: "Account deletion",
    text: "Account settings contain a deletion action. When it is used, the account row is kept with a removed name and email and a customer role because past bookings and organizer check-ins may refer to it. The deletion action cannot be completed while there are upcoming tickets or upcoming published events.",
  },
  {
    title: "Sharing and contact",
    text: "Information is sent to the services described above when a relevant feature is used. There is no separate advertising or analytics service disclosed in this page. Questions or privacy requests can be sent to feranegash604@gmail.com.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 pt-28">
      <span className="text-sm font-semibold text-primary">Privacy</span>
      <h1 className="mt-1 font-display text-4xl sm:text-5xl">Privacy at Elite Events</h1>
      <p className="mt-4 max-w-3xl text-lg text-muted">
        This page describes the data flows implemented in the current Elite Events code.
        It does not add commitments beyond the behavior of the site.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {sections.map((section) => (
          <TicketFrame
            key={section.title}
            topHeight={52}
            top={
              <div className="flex h-full items-center px-5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Elite Events
                </span>
              </div>
            }
          >
            <h2 className="font-display text-2xl leading-tight">{section.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{section.text}</p>
          </TicketFrame>
        ))}
      </div>
      <p className="mt-10 text-sm text-muted">
        Contact: <a className="font-medium text-primary underline-offset-4 hover:underline" href="mailto:feranegash604@gmail.com">feranegash604@gmail.com</a>
      </p>
    </div>
  );
}
