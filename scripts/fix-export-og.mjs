#!/usr/bin/env node
/**
 * Give Next.js social-card images a file extension after a static export.
 * Canonical copy: design-language/templates/scripts/fix-export-og.mjs (components/opengraph.md).
 *
 * `opengraph-image.tsx` / `twitter-image.tsx` export as files named `opengraph-image` with no
 * extension. GitHub Pages serves those as application/octet-stream, and link previewers that
 * require an image content type (LinkedIn among them) drop the card. This renames each one to
 * `.png` / `.jpg` by its actual bytes and rewrites every reference in the exported HTML and
 * RSC payloads. Idempotent; runs on every platform.
 *
 *   "build": "next build && node scripts/fix-export-og.mjs"
 */
import fs from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve(import.meta.dirname, "..", process.argv[2] ?? "out");
const NAME = /^(opengraph-image|twitter-image)(-[\w-]+)?$/;

/** @param {Buffer} b */
const extOf = (b) => (b.subarray(1, 4).toString("latin1") === "PNG" ? ".png" : b[0] === 0xff && b[1] === 0xd8 ? ".jpg" : null);

const renamed = new Map(); // base name → extension
let files = 0;
const texts = [];
async function walk(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walk(full);
    else if (NAME.test(e.name)) {
      const ext = extOf(await fs.readFile(full));
      if (!ext) throw new Error(`fix-export-og: ${path.relative(OUT, full)} is not a PNG or JPEG`);
      await fs.rename(full, full + ext);
      renamed.set(e.name, ext);
      files++;
    } else if (/\.(html|txt|json|xml)$/.test(e.name)) texts.push(full);
  }
}
await walk(OUT);

let rewritten = 0;
if (renamed.size) {
  const names = [...renamed.keys()].map((n) => n.replace(/[-]/g, "\\-"));
  // A reference ends where the URL does: before ?query, a quote, a backslash or whitespace.
  const ref = new RegExp(`/(${names.join("|")})(?=[?"'\\\\\\s<)])`, "g");
  for (const f of texts) {
    const s = await fs.readFile(f, "utf8");
    const t = s.replace(ref, (m, name) => `${m}${renamed.get(name)}`);
    if (t !== s) {
      await fs.writeFile(f, t);
      rewritten++;
    }
  }
}
console.log(`fix-export-og: ${files} card image(s) given an extension, ${rewritten} file(s) rewritten`);
