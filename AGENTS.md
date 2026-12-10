# OpenCode Agent Instructions — Distinct Homeries

## Read Order
1. Read `BRAIN.MD` first (full project context).
2. Read `agents/README.md` (prompt index + skills).
3. Execute prompts `agents/00-scaffold.md` through `agents/22-deploy.md` in numeric order.
4. After each prompt, read its output in `agents/output/XX-*.md` before starting the next.

## Rules
- Do NOT skip prompts or reorder them.
- Do NOT proceed to next prompt until current output file exists.
- Design prompts (01-04) loop until user approves; do NOT auto-advance.
- Install skills listed in each prompt before executing.
- Follow all constraints and "Do NOT" rules in each prompt exactly.
- Write all outputs to `agents/output/` as specified.
- Ask clarifying questions if a prompt is ambiguous; do NOT invent details.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

Before building or changing UI, read DESIGN.md.
