import { expect, test } from "./fixtures";

// Static pages are built once: the copyright year must follow the visitor's clock, not the build.
test("the footer's copyright year is the visitor's current year", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2031-06-01T10:00:00Z"));
  await page.goto("/about/");
  await expect(page.locator("footer").getByText(/© 2031 /)).toBeVisible();
});
