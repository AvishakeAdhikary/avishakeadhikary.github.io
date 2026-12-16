/**
 * Facts about Avishake come from the personal knowledge base: its approved public export,
 * fetched for every build by `npm run knowledge` (scripts/sync-knowledge.mjs) into
 * src/content/knowledge/ (git-ignored, never edited by hand). This module turns that export
 * into the site's own content types (./types), so components never see the export format.
 *
 * What is public, and when, is decided by the knowledge base: anything not in the export
 * (private records, or embargoed ones before their date) does not exist for this site.
 * A field the site needs that the export lacks fails the build instead of rendering a gap.
 */
import type * as K from "./knowledge/v1/types/knowledge";
import assetsJson from "./knowledge/v1/assets.json";
import certificationsJson from "./knowledge/v1/certifications.json";
import contactJson from "./knowledge/v1/contact.json";
import educationJson from "./knowledge/v1/education.json";
import experienceJson from "./knowledge/v1/experience.json";
import honorsJson from "./knowledge/v1/honors.json";
import organizationsJson from "./knowledge/v1/organizations.json";
import personJson from "./knowledge/v1/person.json";
import projectsJson from "./knowledge/v1/projects.json";
import publicationsJson from "./knowledge/v1/publications.json";
import skillCategoriesJson from "./knowledge/v1/skill-categories.json";
import skillsJson from "./knowledge/v1/skills.json";
import testimonialsJson from "./knowledge/v1/testimonials.json";
import type {
  Certification,
  Degree,
  Honor,
  Month,
  Project,
  ProjectCategory,
  Publication,
  Role,
  RoleId,
  Skill,
  SkillCategory,
  Testimonial,
} from "./types";

type One<T> = { format: string; type: string; item: T };

const items = <T>(json: unknown) => (json as K.Collection<T>).items;
const item = <T>(json: unknown) => (json as One<T>).item;

/** A value the site cannot render without: missing means the export changed shape. */
function need<T>(value: T | undefined | null, what: string): T {
  if (value === undefined || value === null || (typeof value === "string" && !value)) {
    throw new Error(`knowledge: ${what} is missing from the public export`);
  }
  return value;
}

const slugOf = (id: string) => id.slice(id.indexOf(":") + 1);
/** The site shows months; the knowledge base may know the day. */
const month = (d: string) => d.slice(0, 7) as Month;

/**
 * Stable anchors (`#ckpt-minion`, terminal ids) for records the site already linked to.
 * Any other record gets its knowledge-base slug.
 */
const ROLE_KEYS: Record<string, RoleId> = {
  "experience:minion-ml-engineer": "minion",
  "experience:bvb-cs-teacher": "bvb",
  "experience:pts-ml-engineer": "pts",
  "experience:travarsa-web-developer-2022": "travarsa-2022",
  "experience:travarsa-web-designer-2020": "travarsa-2020",
  "education:amity-mca": "amity-mca",
  "education:amity-bca": "amity-bca",
};
const roleKey = (id: string): RoleId => ROLE_KEYS[id] ?? slugOf(id);

const organizations = new Map(items<K.Organization>(organizationsJson).map((o) => [o.id, o]));
const orgName = (id: string | undefined, what: string) => need(organizations.get(need(id, what))?.name, `${what} (${id})`);

/** Newest first; an ongoing record (`end: null`) sorts as now. */
const byRecency = <T extends { start: string; end?: string | null }>(a: T, b: T) =>
  (b.end === null ? "9999" : (b.end ?? b.start)).localeCompare(a.end === null ? "9999" : (a.end ?? a.start)) ||
  b.start.localeCompare(a.start);

// ── Person ──────────────────────────────────────────────────────────────────

const person = item<K.Person>(personJson);
const assets = new Map(items<K.Asset>(assetsJson).map((a) => [a.id, a]));
const email = need(
  items<K.ContactPoint>(contactJson).find((c) => c.kind === "email" && c.preferred)?.value,
  "preferred email",
);
const profileUrl = (key: string) => need(person.profiles?.[key]?.url, `profiles.${key}`);
const location = need(person.location, "person.location");

export const profile = {
  name: need(person.name?.full, "person.name.full"),
  firstName: need(person.name?.given, "person.name.given"),
  lastName: need(person.name?.family, "person.name.family"),
  headline: need(person.headline, "person.headline"),
  focus: need(person.focus, "person.focus"),
  tagline: need(person.tagline, "person.tagline"),
  summary: need(person.summary, "person.summary"),
  openTo: need(person.open_to, "person.open_to"),
  location: {
    city: need(location.city, "location.city"),
    region: need(location.region, "location.region"),
    country: need(location.country, "location.country"),
    countryCode: need(location.country_code, "location.country_code"),
    lat: need(location.lat, "location.lat"),
    lng: need(location.lng, "location.lng"),
    timezone: need(location.timezone, "location.timezone"),
  },
  email,
  /** The redacted public résumé (no phone, no birth year). */
  resume: "/data/AvishakeAdhikaryResume.pdf",
  site: profileUrl("site"),
  socials: {
    github: profileUrl("github"),
    linkedin: profileUrl("linkedin"),
    scholar: profileUrl("scholar"),
    blog: profileUrl("blog"),
  },
  /** Media-manifest key of the portrait. */
  photo: need(assets.get(need(person.photo, "person.photo"))?.path, "portrait asset"),
  languages: need(person.languages, "person.languages"),
  /** Owner-confirmed figures that exceed what any public listing shows. */
  claims: {
    certifications: need(person.claims?.certifications, "claims.certifications"),
    programmingLanguages: need(person.claims?.programmingLanguages, "claims.programmingLanguages"),
    frameworks: need(person.claims?.frameworks, "claims.frameworks"),
  },
};

// ── Roles, degrees, honors ──────────────────────────────────────────────────

export function toRole(e: K.Experience): Role {
  // The fuller write-up appears in the export only once the knowledge base releases it.
  const text = e.detail?.summary ? e.detail : e;
  return {
    id: roleKey(e.id),
    kind: "work",
    org: orgName(e.organization, `${e.id} organization`),
    short: e.short,
    orgUrl: e.org_url,
    title: need(e.role, `${e.id} role`),
    stages: e.stages?.map((s) => ({ title: s.title, start: month(s.start), end: month(s.end), note: s.note })),
    employment: e.employment as Role["employment"],
    start: month(need(e.start, `${e.id} start`)),
    end: e.end === null || e.end === undefined ? null : month(e.end),
    location: need(e.location, `${e.id} location`),
    summary: need(text.summary, `${e.id} summary`),
    highlights: text.highlights ?? [],
    skills: text.skills ?? [],
    image: e.image,
  };
}

export const roles: Role[] = items<K.Experience>(experienceJson)
  .map(toRole)
  .sort((a, b) => byRecency({ start: a.start, end: a.end }, { start: b.start, end: b.end }));

export const degrees: Degree[] = items<K.Education>(educationJson)
  .filter((e) => e.level === "degree")
  .map((e) => ({
    id: roleKey(e.id),
    degree: need(e.credential?.name, `${e.id} credential`),
    short: need(e.credential?.short, `${e.id} credential.short`),
    school: orgName(e.institution, `${e.id} institution`),
    institute: need(e.school, `${e.id} school`),
    start: month(need(e.start, `${e.id} start`)),
    end: month(need(e.end ?? undefined, `${e.id} end`)),
    cgpa: need(e.grades?.cgpa, `${e.id} cgpa`),
    division: need(e.grades?.division, `${e.id} division`),
    sgpa: e.grades?.sgpa ?? [],
    mediumOfInstruction: "English" as const,
    coursework: e.coursework ?? [],
    roles: e.roles ?? [],
    certificates: e.certificates,
    image: e.image,
  }))
  .sort((a, b) => b.start.localeCompare(a.start));

export const honors: Honor[] = items<K.Honor>(honorsJson)
  .map((h) => ({
    title: need(h.title, `${h.id} title`),
    issuer: need(h.issuer, `${h.id} issuer`),
    date: month(need(h.date, `${h.id} date`)),
    roleId: h.relates_to ? roleKey(h.relates_to) : undefined,
    description: need(h.description, `${h.id} description`),
    image: h.image,
  }))
  .sort((a, b) => b.date.localeCompare(a.date));

// ── Projects ────────────────────────────────────────────────────────────────

/** Categories the projects page has a filter and label for (CATEGORY_LABEL in lib/projects). */
const SITE_CATEGORIES = new Set<string>(["ai", "agents", "cv", "llm", "web", "mobile", "desktop", "systems", "iot"]);

function categoriesOf(p: K.Project): ProjectCategory[] {
  const all = p.categories ?? [];
  const unknown = all.filter((c) => !SITE_CATEGORIES.has(c));
  if (unknown.length) throw new Error(`knowledge: ${p.id} uses categories this site has no label for: ${unknown.join(", ")}`);
  return all as ProjectCategory[];
}

export function toProject(p: K.Project): Project {
  const repo = p.repository?.host === "github" ? p.repository.full_name.split("/")[1] : undefined;
  return {
    slug: slugOf(p.id),
    title: need(p.title, `${p.id} title`),
    tagline: need(p.tagline, `${p.id} tagline`),
    description: need(p.description, `${p.id} description`),
    highlights: p.highlights,
    roleId: p.context ? roleKey(p.context) : undefined,
    start: month(need(p.start, `${p.id} start`)),
    end: p.end === null ? null : p.end ? month(p.end) : undefined,
    tech: p.tech ?? [],
    categories: categoriesOf(p),
    links: p.links ?? {},
    image: p.image,
    video: p.video,
    featured: p.featured,
    metrics: p.metrics,
    repo,
    status: p.status,
    deployments: (p as { deployments?: Project["deployments"] }).deployments,
  };
}

export const projects: Project[] = items<K.Project>(projectsJson).map(toProject);

// ── Skills ──────────────────────────────────────────────────────────────────

const skillsByCategory = new Map<string, K.Skill[]>();
for (const s of items<K.Skill>(skillsJson)) {
  if (!s.category) continue; // uncategorised skills are vocabulary, not part of the skills page
  const list = skillsByCategory.get(s.category) ?? [];
  list.push(s);
  skillsByCategory.set(s.category, list);
}

export const skillCategories: SkillCategory[] = items<K.SkillCategory>(skillCategoriesJson)
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  .map((c) => ({
    id: slugOf(c.id),
    title: need(c.title, `${c.id} title`),
    blurb: need(c.blurb, `${c.id} blurb`),
    skills: (skillsByCategory.get(c.id) ?? [])
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((s): Skill => ({ name: need(s.name, `${s.id} name`), icon: s.icon as Skill["icon"], verified: s.verified, production: s.production })),
  }));

// ── Publications, certifications, testimonials ──────────────────────────────

const PUBLICATION_KIND: Record<NonNullable<K.Publication["kind"]>, Publication["kind"]> = {
  "journal-article": "Journal article",
  "book-chapter": "Book chapter",
  "conference-paper": "Conference paper",
  preprint: "Preprint",
  thesis: "Thesis",
};

/** "Soma Debnath" → "S. Debnath": the site cites authors with initials. */
export const citeName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  const family = parts.pop() ?? "";
  return [...parts.map((p) => (p.endsWith(".") ? p : `${p[0]}.`)), family].join(" ");
};

export const publications: Publication[] = items<K.Publication>(publicationsJson)
  .map((p) => {
    const title = need(p.title, `${p.id} title`);
    return {
      title,
      authors: need(p.authors, `${p.id} authors`).map(citeName),
      selfIndex: need(p.self_index, `${p.id} self_index`),
      venue: need(p.venue, `${p.id} venue`),
      publisher: p.publisher,
      pages: p.pages,
      date: need(p.published, `${p.id} published`),
      doi: p.doi,
      url: need(p.url, `${p.id} url`),
      isbn: p.isbn,
      kind: PUBLICATION_KIND[need(p.kind, `${p.id} kind`)],
      scholarTitle: p.scholar_title ?? title,
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

/** Editorial rank from the knowledge base; unranked records go last. */
const rank = (r: { order?: number }) => r.order ?? Number.MAX_SAFE_INTEGER;

export const certifications: Certification[] = items<K.Certification>(certificationsJson)
  .sort((a, b) => (b.date ?? "").slice(0, 7).localeCompare((a.date ?? "").slice(0, 7)) || rank(a) - rank(b))
  .map((c) => ({
    name: need(c.name, `${c.id} name`),
    issuer: need(c.issuer, `${c.id} issuer`),
    date: month(need(c.date, `${c.id} date`)),
    expired: c.expired,
    highlight: c.highlight,
    tags: c.tags?.filter((t): t is NonNullable<Certification["tags"]>[number] => t !== "other"),
  }));

export const testimonials: Testimonial[] = items<K.Testimonial>(testimonialsJson)
  .sort((a, b) => rank(a) - rank(b) || (b.date ?? "").localeCompare(a.date ?? ""))
  .map((t) => ({
  quote: need(t.quote, `${t.id} quote`),
  name: need(t.name, `${t.id} name`),
  title: need(t.title, `${t.id} title`),
  relationship: need(t.relationship, `${t.id} relationship`),
  date: t.date ? month(t.date) : undefined,
  roleId: t.experience ? roleKey(t.experience) : undefined,
  coauthor: t.coauthor,
  source: need(t.source, `${t.id} source`) as Testimonial["source"],
}));
