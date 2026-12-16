import { expect, hiddenContent, layoutProblems, ROUTES, scrollThrough, test, VIEWPORTS } from "./fixtures";
import { checkSocialCard } from "../og.mjs";

test.use({ site: { allow404: ["/does-not-exist/"] } });

for (const vp of VIEWPORTS) {
  test.describe(`${vp.width}px`, () => {
    test.use({ viewport: vp });
    for (const route of ROUTES) {
      test(`${route} renders cleanly`, async ({ page }) => {
        const res = await page.goto(route, { waitUntil: "load" });
        expect(res?.status()).toBe(route.startsWith("/does-not-exist") ? 404 : 200);
        await page.waitForTimeout(500);
        await scrollThrough(page);
        // A diffusion image may wait up to 1.2 s for its pixels before playing; nothing may stay armed.
        await expect.poll(() => hiddenContent(page), { timeout: 3000 }).toEqual({ stuck: 0, hiddenTokens: 0 });
        expect(await layoutProblems(page)).toEqual([]);
      });
    }
  });
}

// Regression: CI Firefox runs headed and its pointer rested on a project card, so the card's
// hover zoom (clipped by its frame on purpose) was reported as overflow.
test("a hovered card is measured at rest", async ({ page }) => {
  await page.goto("/projects/", { waitUntil: "load" });
  await scrollThrough(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  const cover = page.locator("figure.diffuse").first();
  await cover.scrollIntoViewIfNeeded();
  await cover.hover({ force: true }); // the card's stretched link sits on top
  expect(await layoutProblems(page)).toEqual([]);
});

test("the home page stays inside its performance budget", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "JS heap is only measurable in Chromium");
  await page.goto("/");
  await page.waitForTimeout(1500);
  const { dom, heap } = await page.evaluate(() => ({
    dom: document.getElementsByTagName("*").length,
    heap: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0,
  }));
  expect(dom).toBeLessThan(1500);
  expect(heap / 1048576).toBeLessThan(40);
});

test("every page has a social card", async ({ request, browserName }, info) => {
  test.skip(browserName !== "chromium", "HTML check, browser-independent");
  // next dev points metadata at localhost by design; the card is checked on the real export.
  test.skip(info.project.name === "dev", "social cards are checked on the production export");
  for (const route of ROUTES.filter((r) => !r.startsWith("/does-not-exist"))) await checkSocialCard(request, `.${route}`, { site: "https://avishakeadhikary.github.io" });
});
