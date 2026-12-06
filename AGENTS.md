# AGENTS.md — Regex For Humans (`rewrite/v2`)

This file coordinates work between **Claude Code** (primary agent when active) and **Antigravity / Gemini** (relay agent when Claude Code stops or hits a usage/time limit) on the `rewrite/v2` complete rewrite of `Regex-For-Humans`.

---

## Multi-Agent Handoff Protocol

1. **Priority**: Claude Code has primary ownership when active. Antigravity steps in seamlessly whenever Claude Code pauses or hits its limit, and hands back cleanly when Claude Code returns.
2. **First action on pickup**:
   - Read `PROGRESS.md` in full.
   - Run `git status` and `git log -n 5 --oneline` to confirm workspace state.
   - Do **not** revert or overwrite the other agent's finished work unless fixing a verified bug or continuing an explicit unfinished change noted in `PROGRESS.md`.
3. **Before stopping or handing off**:
   - Update `PROGRESS.md` with completed items, in-progress items, exact file paths touched, and test/check results actually observed.
   - Leave the working tree in a clean, runnable state (or clearly document any half-wired files in `PROGRESS.md`).
4. **Always verify claims**: Only record tests or builds as passing in `PROGRESS.md` if you ran them after your latest edit and saw them pass.

---

## Repository & Branch Context

- **Active branch**: `rewrite/v2`
- **Origin (fork)**: `git@github.com:ChaimaaAouloul/Regex-For-Humans.git`
- **Upstream**: `git@github.com:OthmaneBlial/Regex-For-Humans.git`
- **Target deliverable**: A complete, cohesive, high-craft rewrite (visual design, interactive homepage playground, workshop UX, readable multi-language exports, compiler/analysis polish, artwork, tests, docs) ready for a comprehensive pull request against `upstream/main`.

---

## Architecture & Directory Map

- `index.js`, `index.d.ts`: Public ESM entry point and TypeScript definitions (`compile`, `toRegExp`, `regexToRules`, `analyze`, `exportRegex`, `toSVG`, `CompileError`, etc.).
- `src/`: Core deterministic compiler, parser, AST, reverse translator (`regex-to-rules.js`), analyzer (`analyze.js`), explainer (`explain.js`), SVG diagrammer (`diagram.js`), cross-engine exporter (`export.js`), group editor (`edit-group.js`), flags (`flags.js`). **Zero runtime dependencies.**
- `bin/regex-for-humans.js`: CLI (`--explain`, `--reverse`, `--json`, `--flags`, `--target`, etc.).
- `site/`: Public landing page (`index.html`, `styles.css`, `app.js`, `theme.js`, `favicon.svg`, `sitemap.xml`, `assets/`).
- `web/`: Interactive Browser Workshop & Syntax Guide (`index.html`, `language.html`, `styles.css`, `language.css`, `app.js`, `theme.js`, `syntax.js`, `match-worker.js`, `translations.js` for EN / ZH-CN / ES / FR, etc.).
- `scripts/`: Build, asset generation, and verification scripts:
  - `build-web.js`: Builds `web/` + `src/` + `docs/` + `index.js` into `dist/` with content-hashed `?v=...` URLs.
  - `build-pages-workshop.js`: Copies `dist/` into `site/workshop/` and versions `site/index.html` asset URLs (and injects generated recipes/vocab if configured).
  - `build-readme-art.js`: Generates `site/assets/readme-banner.svg`, `site/assets/social-card.svg`, `site/assets/readme-reel.svg` from real compiler output.
  - `build-share-card.js`: Renders `site/assets/social-card.png` (1200×630) via Playwright.
  - `verify-exports.js`: Runs cross-engine semantic parity tests against local Python, Ruby, Go, Java, C#, PHP runtimes.
  - `verify-package.js`: Validates npm tarball contents and public API.
- `test/`:
  - `test/*.test.js`: Node test suite (447+ tests).
  - `test/site/*.spec.js`: Playwright homepage tests (`npm run test:site`).
  - `test/browser/*.spec.js`: Playwright workshop desktop + mobile tests (`npm run test:browser`).
  - `test/compat/*.spec.js`: Cross-browser compatibility tests (`npm run test:compat`).
  - `test/fixtures/product-scenarios.json`: 34 canonical recipes (single source of truth for recipes, homepage, workshop, README, docs).

---

## Essential Commands

```sh
npm run check          # Biome format/lint + tsc --noEmit + doc links check
npm test               # All Node unit/integration tests
npm run build          # Build static workshop into dist/
npm run build:pages    # Build dist/ and assemble full site/ (with site/workshop/)
npm run test:site      # Playwright homepage tests + axe-core WCAG AA checks
npm run test:browser   # Playwright workshop tests (desktop + mobile)
npm run test:exports   # Cross-language parity against installed engines
npm run verify         # Full release verification gate
```

---

## Non-Negotiable Contracts & Principles

1. **Deterministic, local, zero-dependency**: Never add npm runtime dependencies or claim AI/network behavior. Every regex shown in UI or art must come from real `compile()` / `regexToRules()` / `exportRegex()` output.
2. **Rosetta Design System (`rewrite/v2`)**:
   - **Typography**: `Inter`, `Instrument Serif` (italic display accent), `JetBrains Mono` (self-hosted WOFF2 in `site/assets/fonts/` and `web/assets/`).
   - **Color**: Dark default (`#0a0b10`) + crisp Light mode (`#ffffff`), controlled via `[data-theme="dark"|"light"]` set pre-paint by `theme.js`. Eight WCAG-accessible Rosetta hues (`--r1`..`--r8`, plus `--r-anchor` and `--r-structure`) visually link each English rule, its compiled regex fragment, its explanation row, and its matched characters.
   - **Accessibility & Security**: WCAG 2.1 AA (0 `axe-core` violations across light/dark and 320px/1280px), strict CSP (`default-src 'self'`), keyboard-navigable, `prefers-reduced-motion: reduce` respected everywhere, RTL-safe (`dir="ltr"` on regex/code blocks).
3. **Rule vocabulary stays English**: UI chrome translates to EN / ZH-CN / ES / FR, while controlled-English rule keywords remain invariant.
4. **Honest limits**: Always state what patterns do *not* validate (e.g., shape-only patterns vs calendar/range validation) and preserve all explicit unsupported-feature diagnostics.
5. **Code formatting**: `biome check .` (2-space indent, double quotes, 100-char line width) and `npm run typecheck` (`tsc --noEmit` with JSDoc types) must pass with zero errors.
