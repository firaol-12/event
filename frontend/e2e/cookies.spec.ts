import { expect, test } from "./fixtures";
test.use({ consent: null });
test.describe("cookie banner", () => {
  test("asks first, and 'Only necessary' keeps nothing optional", async ({ page, context }) => {
    await page.goto("/events");
    const banner = page.getByRole("dialog", { name: "Allow cookies?" });
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Only necessary" }).click();
    await expect(banner).toBeHidden();
    // The language choice works now, but isn't remembered on the next visit
    await page.getByRole("button", { name: "Language" }).click();
    await page.getByRole("option", { name: "Afaan Oromoo" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Taatee itti aanu kee argadhu");
    expect(await page.evaluate(() => localStorage.getItem("lang"))).toBeNull();
    const fresh = await context.newPage();
    await fresh.goto("/events");
    await expect(fresh.getByRole("heading", { level: 1 })).toHaveText("Find your next event");
    await expect(fresh.getByRole("dialog", { name: "Allow cookies?" })).toBeHidden();
    const cookies = (await context.cookies()).map((c) => c.name);
    expect(cookies).toContain("ee_consent");
    expect(cookies).not.toContain("lang");
  });
  test("'Allow all' remembers the language, and cookie settings can withdraw it", async ({ page }) => {
    await page.goto("/events");
    await page.getByRole("button", { name: "Allow all cookies" }).click();
    await page.getByRole("button", { name: "Language" }).click();
    await page.getByRole("option", { name: "አማርኛ" }).click();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ቀጣዩን ዝግጅትዎን ያግኙ");
    // Withdraw from the footer (shown in Amharic now)
    await page.getByRole("button", { name: "የኩኪ ቅንብሮች" }).click();
    const banner = page.getByRole("dialog");
    await banner.getByRole("switch").uncheck({ force: true });
    await banner.getByRole("button", { name: "ምርጫዎቼን አስቀምጥ" }).click();
    expect(await page.evaluate(() => localStorage.getItem("lang"))).toBeNull();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your next event");
  });
});
