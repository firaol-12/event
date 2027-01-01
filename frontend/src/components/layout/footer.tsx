import Link from "next/link";
import { Logo } from "./logo";
import { T } from "@/lib/i18n";
import { CookieSettingsLink } from "./cookie-settings-link";
import type { MessageKey } from "@/lib/i18n/messages";
const cols: { title: MessageKey; links: [MessageKey, string][] }[] = [
  { title: "footer.discover", links: [["nav.events", "/events"], ["nav.organizers", "/organizers"], ["footer.mapView", "/events?view=map"]] },
  { title: "nav.organizers", links: [["footer.host", "/register?type=organizer"], ["menu.portal", "/dashboard"], ["footer.checkin", "/dashboard/check-in"]] },
  { title: "footer.company", links: [["nav.about", "/about"], ["menu.tickets", "/tickets"], ["nav.signIn", "/login"]] },
];
export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo size={44} />
          <p className="max-w-xs text-sm text-muted">
            <T k="footer.tagline" />
          </p>
          <p className="text-xs text-muted"><T k="footer.testMode" /></p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="mb-3 text-sm font-semibold"><T k={c.title} /></h3>
            <ul className="space-y-2 text-sm text-muted">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-fg">
                    <T k={label} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">
        <T k="footer.copy" /> · <CookieSettingsLink className="underline-offset-4 hover:text-fg hover:underline" />
      </div>
    </footer>
  );
}
