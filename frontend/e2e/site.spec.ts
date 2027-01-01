import { chooseLanguage, expect, test } from "./fixtures";
test.describe("home", () => {
  test("shows the hero and the event slider", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Find your next");
    await expect(page.getByRole("link", { name: /Get Tickets/ }).first()).toBeVisible();
  });
  test("switches to Amharic and keeps it after a reload", async ({ page, isMobile }) => {
    await page.goto("/events");
    await chooseLanguage(page, isMobile, "አማርኛ");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ቀጣዩን ዝግጅትዎን ያግኙ");
    await expect(page.locator("html")).toHaveAttribute("lang", "am");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ቀጣዩን ዝግጅትዎን ያግኙ");
  });
  test("dark mode toggles the theme class", async ({ page, isMobile }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    if (isMobile) {
      await page.getByRole("button", { name: /^Open menu/ }).click();
      await page.getByRole("switch", { name: "Dark mode" }).click();
    } else {
      await page.getByRole("button", { name: "Switch to dark mode" }).first().click();
    }
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});
test.describe("phone layout", () => {
  test("the chat button never covers the slider's Next", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    // A short screen puts Prev / Next exactly where the chat button sits
    await page.setViewportSize({ width: 390, height: 710 });
    await page.goto("/");
    const next = page.getByRole("button", { name: "Next event" }).last();
    await expect(next).toBeVisible();
    const box = (await next.boundingBox())!;
    const onTop = () => page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("button")?.getAttribute("aria-label"), [box.x + box.width / 2, box.y + box.height / 2]);
    // Allow for the chat button's 200 ms fade, nothing longer
    await expect.poll(onTop, { timeout: 1000 }).toBe("Next event");
    await next.click();
    await expect(page.getByText(/^2 \/ \d+$/)).toBeVisible();
  });
});
test.describe("phone navbar", () => {
  test("shows only the logo and the menu button; the menu holds everything else", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/events");
    const bar = page.getByRole("navigation", { name: "Main" });
    const visible = await bar.locator("a:visible, button:visible").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim()));
    expect(visible).toEqual(["Elite Events home", "Open menu"]);
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.locator("#phone-menu");
    for (const name of ["Home", "Events", "Organizers", "About", "Search events", "Sign in", "Sign up"]) {
      await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(menu.getByRole("radiogroup", { name: "Language" })).toBeVisible();
    await expect(menu.getByRole("switch", { name: "Dark mode" })).toBeVisible();
    await menu.getByRole("link", { name: "Organizers", exact: true }).click();
    await expect(page).toHaveURL(/\/organizers$/);
    await expect(menu).toBeHidden();
  });
});
test.describe("sign-in pages", () => {
  test("forgot password answers without revealing accounts", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    // Next keeps the login page mounted but hidden, so pick the visible field
    await page.getByPlaceholder("Email address").filter({ visible: true }).fill("nobody@example.com");
    // Cloudflare's test widget passes on its own; wait until it has produced a token
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText(/If nobody@example.com has an account/)).toBeVisible();
  });
});
