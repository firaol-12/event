import { expect, test } from "./fixtures";
test("subscribe from the footer and confirm from the emailed link", async ({ page }) => {
  await page.goto("/about");
  const section = page.getByRole("region", { name: "Get new events first" });
  await section.scrollIntoViewIfNeeded();
  await section.getByRole("button", { name: "Subscribe" }).click();
  await expect(section.getByRole("alert")).toHaveText("Enter a valid email");
  const email = `e2e-${Date.now()}-${test.info().project.name}@example.com`;
  await section.getByPlaceholder("Your email").fill(email);
  await section.getByRole("button", { name: "Subscribe" }).click();
  await expect(section.getByRole("status")).toContainText(`open the link we sent to ${email}`);
  // With email off in development the page shows the link the email would contain
  await section.getByRole("link", { name: /open the confirmation link/ }).click();
  await expect(page.getByRole("heading", { name: "You're subscribed" })).toBeVisible();
  await expect(page.getByText(`${email} will hear about new events first.`)).toBeVisible();
});
test("a broken newsletter link says so", async ({ page }) => {
  await page.goto("/newsletter?unsubscribe=" + "x".repeat(43));
  await expect(page.getByRole("heading", { name: "This link didn't work" })).toBeVisible();
});
