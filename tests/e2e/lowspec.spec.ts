import { expect, test } from "./fixtures";
import { assertBudget, measure, prepare } from "../lowspec.mjs";

/**
 * Low-spec budgets: the CPU slowed 4x through the DevTools protocol, WebGL in software
 * (headless Chromium has no GPU), a laptop-sized viewport. Motion stays Full, as visitors
 * get it by default.
 *
 * These are lab numbers on a deliberately harsh profile, set with headroom over the
 * measured baseline (2026-12-15, noted per key) so they catch regressions. INP here is
 * not field INP: every frame also renders the hero canvas and globe in software GL
 * (~90 ms per interaction even for a key-up), and closing a native modal dialog
 * re-evaluates `inert` for the whole page.
 */
const PAGES = ["/", "/projects/", "/skills/"];

const LOAD_BUDGET = {
  lcp: 2500, // Core Web Vitals "good"; measured 660-1064 ms
  domNodes: 1500, // at load; measured 1145 on /
  heapMB: 40, // measured 10-15 MB
  webglContexts: 1,
};
const INTERACTION_BUDGET = {
  inp: 900, // measured 616-744 ms (palette close, see above)
  maxLongTask: 1200, // after load; measured 549-865 ms
  heapMB: 40,
  webglContexts: 1,
};

test.use({ viewport: { width: 1366, height: 768 } });

for (const route of PAGES) {
  test(`${route} stays inside the low-spec budget`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "CPU throttling and heap metrics need the DevTools protocol");
    const probe = await prepare(page, { cpu: 4 });
    await page.goto(route, { waitUntil: "load" });
    await page.locator("html[data-ready]").waitFor({ state: "attached" });
    const loaded = await page.evaluate(() => performance.now());
    const atLoad = await measure(page, probe);
    test.info().annotations.push({ type: "low-spec load", description: JSON.stringify(atLoad) });
    assertBudget(atLoad, LOAD_BUDGET);

    // A typical first interaction: open the command palette, type, close it.
    await page.keyboard.press("Control+k");
    const search = page.getByRole("combobox", { name: "Search the site" });
    await expect(search).toBeVisible();
    await page.keyboard.type("proj");
    await page.keyboard.press("Escape");
    await expect(search).toBeHidden();
    await page.waitForTimeout(1500);

    const after = await measure(page, probe, { sinceMs: loaded });
    test.info().annotations.push({ type: "low-spec interaction", description: JSON.stringify(after) });
    assertBudget(after, INTERACTION_BUDGET);
  });
}
