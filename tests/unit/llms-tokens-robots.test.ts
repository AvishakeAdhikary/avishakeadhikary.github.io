import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import robots, { AI_TRAINING_AGENTS, IMAGE_PATTERNS } from "@/app/robots";
import { projects as published } from "@/content/knowledge";
import { oklchToHex, parseDesignTokens } from "@/lib/design-tokens";
import { llmsFullTxt, llmsTxt } from "@/lib/llms";
import { getProjects } from "@/lib/projects";

const css = fs.readFileSync(path.resolve(import.meta.dirname, "../../src/app/globals.css"), "utf8");

describe("design tokens export", () => {
  const t = parseDesignTokens(css);

  it("reads the default theme, the phosphor override and the Tailwind mapping from globals.css", () => {
    expect(t.base["--signal"]).toBe("oklch(0.637 0.237 25.3)");
    expect(t.base["--radius"]).toBe("0.75rem");
    expect(t.themes.phosphor["--signal"]).toBe("oklch(0.82 0.21 145)");
    expect(t.theme_inline["--color-signal"]).toBe("var(--signal)");
    expect(t.theme_inline["--radius-xl"]).toBe("calc(var(--radius) + 4px)");
    expect(t.theme_inline["--animate-caret"]).toContain("caret");
    // Nested @keyframes are not tokens.
    expect(Object.keys(t.theme_inline).some((k) => k.includes("keyframes"))).toBe(false);
  });

  it("keeps data-URI cursor values whole even though they contain semicolons", () => {
    expect(t.base["--cur"]).toMatch(/^url\("data:image\/svg\+xml;utf8,.*"\) 11 11, auto$/);
    expect(t.themes.phosphor["--cur"]).toContain("%235cf08a");
  });

  it("converts OKLCH to sRGB hex, with alpha", () => {
    expect(oklchToHex("oklch(1 0 0)")).toBe("#ffffff");
    expect(oklchToHex("oklch(0 0 0)")).toBe("#000000");
    expect(t.hex["--signal"]).toBe("#fb2c36");
    expect(t.hex["--signal-glow"]).toMatch(/^#fb2c36[0-9a-f]{2}$/);
    expect(t.hex["phosphor:--signal"]).toMatch(/^#[0-9a-f]{6}$/);
    expect(oklchToHex("var(--signal)")).toBeNull();
  });
});

describe("llms.txt", () => {
  it("serves the knowledge base's person brief plus this site's pages and endpoints", () => {
    const txt = llmsTxt();
    expect(txt.startsWith("# Avishake Adhikary\n")).toBe(true);
    expect(txt).toContain("## How to contact");
    expect(txt).toContain("/llms-full.txt");
    expect(txt).toContain("/design/tokens.json");
    expect(txt).toContain("https://avishakeadhikary.github.io/projects/");
  });

  it("lists every project the site shows, and nothing it hides", () => {
    const full = llmsFullTxt();
    for (const p of getProjects()) expect(full).toContain(`### ${p.title}\n`);
    for (const hidden of ["NexCode", "NexGuild"]) expect(full).not.toContain(`### ${hidden}`);
    // Curated projects come only from the published export.
    for (const p of published) expect(full).toContain(`/projects/${p.slug}/`);
  });

  it("never carries private details", () => {
    const text = llmsTxt() + llmsFullTxt();
    expect(text).not.toMatch(/(?<![\d/.])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/);
    expect(text).not.toMatch(/\b2001\b/);
    for (const s of ["11,631", "zonal masking", "MedGemma-27B", "multi-terabyte", "kiosk enforcement"]) expect(text).not.toContain(s);
  });
});

describe("robots.txt", () => {
  const r = robots();
  const rules = Array.isArray(r.rules) ? r.rules : [r.rules];

  it("keeps the whole origin open to everyone", () => {
    expect(rules[0]).toEqual({ userAgent: "*", allow: "/" });
  });

  it("keeps AI-training crawlers away from image files only", () => {
    const ai = rules.find((x) => Array.isArray(x.userAgent));
    expect(ai?.userAgent).toEqual(AI_TRAINING_AGENTS);
    expect(ai?.allow).toBe("/");
    expect(ai?.disallow).toEqual(IMAGE_PATTERNS);
    for (const ext of ["webp", "jpg", "png", "avif"]) expect(IMAGE_PATTERNS).toContain(`/*.${ext}$`);
  });

  it("matches the TDM reservation file", () => {
    const tdm = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../public/.well-known/tdmrep.json"), "utf8"));
    expect(tdm.map((x: { location: string }) => x.location)).toEqual(IMAGE_PATTERNS.map((p) => p.replace(/\$$/, "").replace(/\/$/, "/*")));
    expect(tdm.every((x: { "tdm-reservation": number }) => x["tdm-reservation"] === 1)).toBe(true);
  });
});
