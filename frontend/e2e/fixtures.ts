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
