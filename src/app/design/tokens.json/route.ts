import fs from "node:fs";
import path from "node:path";
import { parseDesignTokens } from "@/lib/design-tokens";

export const dynamic = "force-static";

/** The design system's tokens, read from the stylesheet itself (consumed by the design-language repo). */
export function GET() {
  const css = fs.readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
  return Response.json(parseDesignTokens(css));
}
