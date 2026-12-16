@AGENTS.md

## Claude Code specifics

- MCP servers are configured in `.mcp.json`:
  - **shadcn**: search/view/add registry components (`npx shadcn@latest add <item>`).
    After adding, check the generated import uses `@/lib/utils` and restyle variants to the
    design tokens. Don't add Aceternity/Magic UI-style animated components; build the
    effect in CSS per the performance rules.
  - **playwright**: verify UI changes in a real browser. Build, serve `out/` (`npm start`),
    then snapshot/screenshot pages and read console errors.
- Verify loop for any UI change: `npm run check`, `npm run test:e2e` and `npm run test:dev`,
  then a Playwright MCP pass at mobile and desktop widths.
- Content facts come from the knowledge base (`personal-knowledge-base`, private), never
  from edits here. If a fact is wrong or missing, say so and ask the owner; don't patch it in
  site code. For local work run the dev server with a knowledge preview (see AGENTS.md,
  `npm run knowledge`).
