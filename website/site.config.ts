// Per-repo settings. Everything else in website/ is the shared docs template
// (templates/docs-fumadocs); keep repo-specific values here.
export const site = {
  name: "c-stdlib",
  repo: "manuel-software/c-stdlib",
  branch: "master",
  // label shown as ~/<path> in the header, lowercase like the design system
  path: "c-stdlib",
  description: "A C utility library: memory, string, character, conversion, output and linked-list functions, tested against the C library and playable in the browser through WebAssembly.",
  // GitHub Pages project path; overridden by DOCS_BASE_PATH (empty for a custom domain)
  basePath: process.env.DOCS_BASE_PATH ?? "/c-stdlib",
  // the browser demo lives at <basePath>/demo/ (web/dist copied in by scripts/sync.mjs)
  demo: true,
  portfolio: "https://manuel.software/projects/c-stdlib",
  // public URL of the site (for absolute link-preview URLs); no trailing slash
  url: process.env.SITE_URL ?? "https://c-stdlib.manuel.software/",
  // 1200×630 link-preview card, rendered by web/scripts/og.mjs into docs/assets/
  ogImage: "assets/og.jpg",
  ogAlt: "c-stdlib: a C utility library, run in the browser",
};
