import { degrees, roles } from "./knowledge";

/**
 * Work history and degrees, newest first, from the knowledge base (src/content/knowledge.ts).
 * The knowledge base decides what is public and when: Minion Technologies' fuller write-up
 * appears in its export, and therefore here, only once it is released (1 February 2027).
 */
export { degrees, honors, roles } from "./knowledge";

export const roleById = (id: string) => roles.find((r) => r.id === id);
export const degreeById = (id: string) => degrees.find((d) => d.id === id);
