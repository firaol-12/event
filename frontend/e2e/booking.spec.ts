import { expect, test } from "@playwright/test";
test("a customer books a free event, sees the QR ticket, then cancels it", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Customer" }).click();
  await expect(page).toHaveURL(/\/tickets/);
  await page.goto("/events/devfest-addis/book");
  await page.getByRole("button", { name: /Hold 1 seat/ }).click();
  await expect(page.getByText("Seats held for you")).toBeVisible();
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page).toHaveURL(/\/tickets\?new=/);
  await expect(page.getByText("You're going!")).toBeVisible();
  const id = new URL(page.url()).searchParams.get("new")!;
  await expect(page.getByRole("img", { name: "QR code for DevFest Addis 2027" }).first()).toBeVisible();
  // Leave the demo data as it was
  const res = await page.request.post(`/api/bookings/${id}/cancel`, { headers: { origin: new URL(page.url()).origin } });
  expect(res.ok()).toBe(true);
});
test("the organizer portal lists the organizer's events with edit actions", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Organizer" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Edit / }).first()).toBeVisible();
});
