import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { roles } from "@/content/experience";
import { citeName, toProject, toRole } from "@/content/knowledge";
import exported from "@/content/knowledge/v1/projects.json";
import { getProjects, projectsForRole } from "@/lib/projects";
import { buildSearchIndex } from "@/lib/search-index";

/**
 * What is public, and when, is decided by the personal knowledge base: the site renders its
 * approved public export and nothing else. These tests pin that contract.
 */

const MINION = { id: "experience:minion-ml-engineer", type: "experience", organization: "organization:minion-technologies", role: "Machine Learning Engineer", start: "2025-06", end: null, location: "Kolkata, India · On-site" } as const;

describe("knowledge adapter", () => {
  it("shows a role's fuller write-up only when the export carries it", () => {
    const base = { ...MINION, summary: "Public summary.", highlights: ["Public highlight."], skills: ["PyTorch"] };
    expect(toRole(base)).toMatchObject({ id: "minion", org: "Minion Technologies", summary: "Public summary.", end: null });
    const released = { ...base, detail: { summary: "Released summary.", highlights: ["Released highlight."], skills: ["vLLM"] } };
    expect(toRole(released)).toMatchObject({ summary: "Released summary.", highlights: ["Released highlight."], skills: ["vLLM"] });
  });

  it("keeps month precision and stable anchors", () => {
    const pts = toRole({ id: "experience:pts-ml-engineer", type: "experience", organization: "organization:pts-consulting-services", role: "Machine Learning Engineer | Graduate Engineer", start: "2023-08-03", end: "2024-01-22", location: "Kolkata, India · On-site", summary: "s" });
    expect(pts).toMatchObject({ id: "pts", start: "2023-08", end: "2024-01" });
    expect(toRole({ ...MINION, id: "experience:new-role", summary: "s" }).id).toBe("new-role");
  });

  it("fails the build when a field the site needs is missing", () => {
    expect(() => toRole({ ...MINION })).toThrow(/summary is missing/);
    expect(() => toRole({ ...MINION, organization: "organization:unknown", summary: "s" })).toThrow(/organization/);
    expect(() => toProject({ id: "project:x", type: "project", title: "X", tagline: "t", description: "d", start: "2024-01", categories: ["games"] })).toThrow(/no label/);
  });

  it("maps a project's context to its role and its GitHub repository to `repo`", () => {
    const p = toProject({ id: "project:koyox", type: "project", title: "KoyoX", tagline: "t", description: "d", start: "2023-10", end: "2024-01", context: "experience:pts-ml-engineer", repository: { host: "github", full_name: "AvishakeAdhikary/AI-Job-Assistant-ChatApp" }, categories: ["ai"] });
    expect(p).toMatchObject({ slug: "koyox", roleId: "pts", repo: "AI-Job-Assistant-ChatApp", categories: ["ai"] });
  });

  it("cites authors with initials", () => {
    expect(citeName("Soma Debnath")).toBe("S. Debnath");
    expect(citeName("D. K. Kole")).toBe("D. K. Kole");
    expect(citeName("A. Adhikary")).toBe("A. Adhikary");
  });
});

describe("only published knowledge reaches the site", () => {
  const published = new Set(exported.items.map((p) => p.id.slice("project:".length)));

  it("lists exactly the exported projects as curated projects", () => {
    const curated = getProjects().filter((p) => !p.auto).map((p) => p.slug);
    expect(curated.sort()).toEqual([...published].sort());
  });

  it("gives the terminal's index no project the site does not list", () => {
    const listed = new Set(getProjects().map((p) => p.slug));
    for (const d of buildSearchIndex().docs) {
      const m = /^\/projects\/([^/]+)\//.exec(d.url);
      if (m) expect(listed.has(m[1]!), d.url).toBe(true);
    }
  });

  it("lists Minion projects only once the knowledge base has released them", () => {
    const minionInExport = exported.items.filter((p) => (p as { context?: string }).context === MINION.id).length;
    expect(projectsForRole("minion")).toHaveLength(minionInExport);
    expect(roles.find((r) => r.id === "minion")).toMatchObject({ org: "Minion Technologies", title: "Machine Learning Engineer", start: "2025-06", end: null });
  });

  it("keeps repos that are private in the knowledge base off the site, though GitHub lists them", () => {
    const slugs = getProjects().map((p) => p.slug);
    for (const s of ["nexcode", "nex-code", "nexguild", "nex-guild"]) expect(slugs, s).not.toContain(s);
  });
});

describe("this public repository", () => {
  /** Employer-internal Minion details: they live only in the knowledge base until released. */
  const SENSITIVE = ["11,631", "zonal masking", "MedGemma-27B", "multi-terabyte", "kiosk enforcement", "minionDetailed"];

  it("keeps no unreleased Minion write-up in its source", () => {
    const root = path.resolve(import.meta.dirname, "../../src");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (p !== path.join(root, "content", "knowledge")) walk(p);
        } else if (/\.(ts|tsx|json|md|css)$/.test(e.name)) files.push(p);
      }
    };
    walk(root);
    for (const f of files) {
      const text = fs.readFileSync(f, "utf8");
      for (const s of SENSITIVE) expect(text.includes(s), `${path.relative(root, f)} contains "${s}"`).toBe(false);
    }
  });
});

describe("globe", () => {
  it("draws a point per region a published project runs in, and only then", async () => {
    const { deploymentPoints, GLOBE_POINTS } = await import("@/content/places");
    const zoyemed = { slug: "zoyemed", title: "ZoyeMed", deployments: [{ provider: "Scaleway", region: "Paris" }, { provider: "Scaleway", region: "Warsaw" }] };
    expect(deploymentPoints([zoyemed]).map((p) => p.label)).toEqual(["Paris: Scaleway cloud running ZoyeMed", "Warsaw: Scaleway cloud running ZoyeMed"]);
    expect(() => deploymentPoints([{ ...zoyemed, deployments: [{ provider: "X", region: "Atlantis" }] }])).toThrow(/Atlantis/);
    const released = exported.items.some((p) => p.id === "project:zoyemed");
    expect(GLOBE_POINTS.some((p) => p.label.includes("Scaleway"))).toBe(released);
  });
});
