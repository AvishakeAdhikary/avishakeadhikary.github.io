/**
 * Design tokens, read from the stylesheet that defines them (src/app/globals.css),
 * so the published /design/tokens.json can never drift from what the site renders.
 * The design-language repo builds its token files from this export.
 */

export interface DesignTokens {
  format: "avishake-design-tokens/1";
  source: string;
  /** Custom properties on :root, in source order (the default red-signal theme). */
  base: Record<string, string>;
  /** Per-theme overrides (:root[data-theme="…"]). */
  themes: Record<string, Record<string, string>>;
  /** Tailwind 4 `@theme inline` mapping (utility names → custom properties). */
  theme_inline: Record<string, string>;
  /** sRGB hex for every literal oklch() color, for stacks that cannot use OKLCH. */
  hex: Record<string, string>;
  fonts: { family: string; variable: string; role: string }[];
}

const FONTS: DesignTokens["fonts"] = [
  { family: "JetBrains Mono", variable: "--font-jetbrains-mono", role: "display, headings and UI" },
  { family: "Inter", variable: "--font-inter", role: "long-form body copy" },
  { family: "Geist Mono", variable: "--font-geist-mono", role: "HUD labels and terminal voice" },
];

/** Top-level blocks `selector { body }`, with nested blocks kept inside the body. */
function blocks(css: string): { selector: string; body: string }[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out: { selector: string; body: string }[] = [];
  let depth = 0;
  let start = 0;
  let selStart = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "{") {
      if (depth === 0) {
        start = i + 1;
        out.push({ selector: src.slice(selStart, i).trim(), body: "" });
      }
      depth++;
    } else if (c === "}") {
      depth--;
      if (depth === 0) {
        out[out.length - 1].body = src.slice(start, i);
        selStart = i + 1;
      }
    } else if (c === ";" && depth === 0) {
      selStart = i + 1;
    }
  }
  return out;
}

/** Declarations at the top level of a block body (nested blocks such as @keyframes are skipped). */
function declarations(body: string): Record<string, string> {
  let depth = 0;
  let flat = "";
  for (const c of body) {
    if (c === "{") {
      // Drop the nested rule's prelude (e.g. `@keyframes caret`), keep everything before it.
      if (depth === 0) flat = flat.slice(0, flat.lastIndexOf(";") + 1);
      depth++;
    } else if (c === "}") depth--;
    else if (depth === 0) flat += c;
  }
  const out: Record<string, string> = {};
  // Values may contain `;` inside quoted data URIs, so split on `;` followed by a new declaration.
  for (const m of flat.matchAll(/(--[\w-]+)\s*:\s*([\s\S]*?)\s*;(?=\s*(?:--[\w-]+\s*:|$))/g)) out[m[1]] = m[2].trim();
  return out;
}

const OKLCH = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)$/;

/** CSS Color 4 OKLCH → sRGB hex (gamut-clipped), with alpha when present. */
export function oklchToHex(value: string): string | null {
  const m = OKLCH.exec(value.trim());
  if (!m) return null;
  const [l, c, h] = [Number(m[1]), Number(m[2]), (Number(m[3]) * Math.PI) / 180];
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
  const gamma = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  const byte = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0");
  const alpha = m[4] === undefined ? "" : byte(Number(m[4]));
  return `#${lin.map((x) => byte(gamma(x))).join("")}${alpha}`;
}

export function parseDesignTokens(css: string, source = "src/app/globals.css"): DesignTokens {
  const tokens: DesignTokens = { format: "avishake-design-tokens/1", source, base: {}, themes: {}, theme_inline: {}, hex: {}, fonts: FONTS };
  for (const { selector, body } of blocks(css)) {
    if (selector === ":root") Object.assign(tokens.base, declarations(body));
    else if (selector === "@theme inline") Object.assign(tokens.theme_inline, declarations(body));
    else {
      const theme = /^:root\[data-theme="([\w-]+)"\]$/.exec(selector)?.[1];
      if (theme) tokens.themes[theme] = { ...tokens.themes[theme], ...declarations(body) };
    }
  }
  const addHex = (prefix: string, vars: Record<string, string>) => {
    for (const [k, v] of Object.entries(vars)) {
      const hex = oklchToHex(v);
      if (hex) tokens.hex[prefix + k] = hex;
    }
  };
  addHex("", tokens.base);
  for (const [name, vars] of Object.entries(tokens.themes)) addHex(`${name}:`, vars);
  return tokens;
}
