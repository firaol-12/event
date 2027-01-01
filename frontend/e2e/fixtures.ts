import { test as base, expect } from "@playwright/test";
/**
 * Most tests start as a visitor who already allowed all cookies, so the banner stays out of
 * the way. Tests of the banner itself use `test.use({ consent: null })`.
 */
export const test = base.extend<{ consent: "all" | "necessary" | null }>({
  consent: ["all", { option: true }],
  context: async ({ context, consent, baseURL }, provide) => {
    if (consent) await context.addCookies([{ name: "ee_consent", value: `1:${consent}`, url: baseURL! }]);
    await provide(context);
  },
});
export { expect };
import type { Page } from "@playwright/test";
/** Picks an interface language: from the navbar on laptops, from the menu on phones. */
export async function chooseLanguage(page: Page, isMobile: boolean, label: string) {
  if (isMobile) {
    await page.getByRole("button", { name: /^Open menu|^ምናሌ ክፈት|^Baafata bani/ }).click();
    await page.locator("#phone-menu").getByRole("radio", { name: label }).click();
    await page.getByRole("button", { name: /^Close menu|^ምናሌ ዝጋ|^Baafata cufi/ }).click();
  } else {
    await page.getByRole("button", { name: "Language" }).click();
    await page.getByRole("option", { name: label }).click();
  }
}
