import exported from "../../src/content/knowledge/v1/projects.json" with { type: "json" };
import { expect, test } from "./fixtures";

/**
 * Projects the personal knowledge base keeps off the web: the four Minion Technologies
 * projects until their release date (1 February 2027), and NexCode/NexGuild, which are
 * private (their repos are public on GitHub, so the sync must not list them either).
 * Anything withheld from the export this build used must have no page, cover, sitemap
 * entry, search entry or link. Runs against the build and, after deploy, live.
 */
const WATCHED = ["zoyemed", "phi-deidentification-pipeline", "agentic-crm-automation", "ptz-face-tracking", "nexcode", "nex-code", "nexguild", "nex-guild"];
const inExport = new Set(exported.items.map((p) => p.id.slice("project:".length)));
const WITHHELD = WATCHED.filter((s) => !inExport.has(s));

test.use({ viewport: { width: 1280, height: 860 }, site: { allow404: WITHHELD.map((s) => `/projects/${s}/`) } });

test("their pages and covers are not served", async ({ page }) => {
  test.skip(!WITHHELD.length, "everything watched has been released");
  for (const slug of WITHHELD) {
    expect((await page.request.get(`/projects/${slug}/`)).status(), `/projects/${slug}/`).toBe(404);
    expect((await page.request.get(`/covers/${slug}.svg`)).status(), `/covers/${slug}.svg`).toBe(404);
  }
  // A visitor who types the old address lands on the site's own 404 page.
  const res = await page.goto(`/projects/${WITHHELD[0]}/`);
  expect(res?.status()).toBe(404);
});

test("the sitemap and the terminal's index don't mention them", async ({ page }) => {
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  const index = await (await page.request.get("/search-index.json")).text();
  expect(sitemap).toContain("/projects/");
  for (const slug of WITHHELD) {
    expect(sitemap, `sitemap: ${slug}`).not.toContain(`/projects/${slug}/`);
    expect(index, `search index: ${slug}`).not.toContain(`/projects/${slug}/`);
  }
});

test("no public page links to them, and the Minion role stays public", async ({ page }) => {
  for (const path of ["/", "/projects/", "/work/", "/skills/"]) {
    await page.goto(path);
    const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    for (const slug of WITHHELD) expect(hrefs.filter((h) => h.includes(`/projects/${slug}/`)), `${path} → ${slug}`).toEqual([]);
  }
  await page.goto("/work/");
  const minion = page.locator("#ckpt-minion");
  await expect(minion).toContainText("Machine Learning Engineer");
  await expect(minion).toContainText("Minion Technologies");
  await expect(minion).toContainText("LoRA/QLoRA");
});
