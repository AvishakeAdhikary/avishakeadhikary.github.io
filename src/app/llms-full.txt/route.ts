import { llmsFullTxt } from "@/lib/llms";

export const dynamic = "force-static";

/** The llms.txt brief plus every project, skill, honor and certification on the site. */
export function GET() {
  return new Response(llmsFullTxt(), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
