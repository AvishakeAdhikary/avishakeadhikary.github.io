import { llmsTxt } from "@/lib/llms";

export const dynamic = "force-static";

/** Plain-text summary for AI assistants and search tools (https://llmstxt.org). */
export function GET() {
  return new Response(llmsTxt(), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
