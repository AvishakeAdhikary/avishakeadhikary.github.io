import type { MetadataRoute } from "next";
import { profile } from "@/content/profile";

export const dynamic = "force-static";

/**
 * This robots.txt sits at the origin root, so it governs every site under
 * avishakeadhikary.github.io (portfolio, blog, OS, 3D, Neural Nexus Studios, ...).
 *
 * Owner decision: text stays open to everyone, including AI assistants (llms.txt exists for
 * them), but photos must not be used to train models or generate likenesses. Crawlers that
 * collect AI training data are therefore kept away from image files only. robots.txt is
 * advisory; /.well-known/tdmrep.json states the same reservation in machine-readable form.
 */
export const AI_TRAINING_AGENTS = [
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Meta-ExternalAgent",
  "Bytespider",
  "cohere-training-data-crawler",
];

export const IMAGE_PATTERNS = ["/*.webp$", "/*.avif$", "/*.jpg$", "/*.jpeg$", "/*.png$", "/*.gif$", "/*.heic$", "/media/img/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: AI_TRAINING_AGENTS, allow: "/", disallow: IMAGE_PATTERNS },
    ],
    sitemap: `${profile.site}/sitemap.xml`,
  };
}
