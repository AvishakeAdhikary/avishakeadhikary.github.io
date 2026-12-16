import type { RepoOverride } from "./types";

/**
 * Curated projects come from the knowledge base (src/content/knowledge.ts); src/lib/projects.ts
 * enriches anything with a GitHub repo with live stats (stars, forks, languages, last push).
 * Public repos not curated there still appear automatically after the monthly sync, using
 * their README summary; tune them via `repoOverrides` below.
 */
export { projects } from "./knowledge";

/**
 * Curation for repos that come in via the GitHub sync. Repos not mentioned
 * here and not linked from `projects` are shown in the "More on GitHub" list.
 * For a curated project's repo, only `image` and `video` apply (when the
 * project doesn't set its own).
 */
export const repoOverrides: Record<string, RepoOverride> = {
  AvishakeAdhikary: { hide: true },
  // Private in the knowledge base (unfinished; may be scrapped). Their repos are public on
  // GitHub, so the sync would list them without these.
  NexCode: { hide: true },
  NexGuild: { hide: true },
  "avishakeadhikary.github.io": { hide: true },
  "discord-bot-slash-commands-deleter": { categories: ["systems"] },
  "Suit-Up-Lounge": { title: "Suit-Up Lounge", tagline: "Discord community website", categories: ["web"] },
  "All-in-One-Discord-Python-BOT": { title: "All-in-One Discord Bot (Python)", categories: ["ai", "llm"] },
  "All-in-One-Discord-JavaScript-BOT": { title: "All-in-One Discord Bot (TypeScript)", categories: ["web"] },
  "Neural-Nexus-Studios": { title: "Neural Nexus Studios", tagline: "Studio website (Next.js)", categories: ["web"] },
  blog: { title: "monolog", tagline: "Monospace Markdown blog (Next.js)", categories: ["web"] },
  TensorC: { title: "TensorC", tagline: "Tensors in C (work in progress)", categories: ["systems"] },
  HomeAssistantPlayitGGCustom: { title: "Playit.gg Home Assistant Add-on", categories: ["iot"] },
  My_Flutter_Card: { title: "My Flutter Card", categories: ["mobile"], image: "projects/fluttercard.png" },
  FirstReactRobotGenerator: { title: "First React Robot Generator", categories: ["web"], image: "projects/firstreactrobotgenerator.png" },
  // Curated in the knowledge base; the override adds its banner (a still frame plus the animated banner as video).
  "tone-sphere": { image: "projects/tonesphere.png", video: "projects/tonesphere.mp4" },
};
