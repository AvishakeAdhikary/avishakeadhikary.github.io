import { skillCategories } from "./knowledge";

/**
 * Skills by category, from the knowledge base. `icon.si` is a simple-icons slug (rendered
 * inline on the server, zero client JS); `icon.svg` is a key into media-manifest svgs for
 * brands simple-icons no longer ships; `icon.glyph` is a lucide icon name.
 * `production: true` = used in shipped, professional work.
 * `verified: true` = passed the LinkedIn Skill Assessment.
 */
export { skillCategories } from "./knowledge";

export const skillCount = skillCategories.reduce((n, c) => n + c.skills.length, 0);
