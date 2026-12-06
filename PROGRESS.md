# PROGRESS.md — `rewrite/v2` Complete Rewrite Tracker

**Branch:** `rewrite/v2`
**Last updated by:** Antigravity
**Current status:** Core rewrite completed across `src/export.js`, `src/diagram.js`, `site/`, `web/`, `scripts/`, `DESIGN.md`, and `test/site/`. Running final verification gates before PR & outreach.

---

## Workstream Status

### 1. Setup & Baseline
- [x] Forked `OthmaneBlial/Regex-For-Humans` to `ChaimaaAouloul/Regex-For-Humans` (`origin`), kept `upstream`.
- [x] Installed dependencies (`npm install`) and created branch `rewrite/v2`.
- [x] Baseline Node test suite verified (`447` passed, `0` failed).
- [x] Created `AGENTS.md` and `PROGRESS.md` for seamless Claude Code ↔ Antigravity collaboration.

### 2. Cross-Language Export Readability (`src/export.js`)
- [x] Replaced unreadable `\u00xx` / `\x{xx}` hex-escaped ASCII in `literal()` and `classSource()` with human-readable ASCII characters and ranges (`#`, `[0-9A-Fa-f]`, `INV-`, `[^0-9]`, etc.) while keeping strict semantic parity and metacharacter escaping across Python, Rust, Go, Java, C#, PHP, and Ruby.
- [x] Removed redundant `(?:...)` wrappers around plain groups, single-child alternations, single character classes, and unquantified literals.
- [x] Upgraded `snippet()` (`formatPattern`) to emit idiomatic readable source literals (`/.../u`, `r"..."`, `r#"..."#`, `` `...` ``, `@"..."`, `'~...~u'`) with safe fallback to escaped strings when control/bidi chars or delimiters require it.
- [x] Verified `test/export.test.js` (6/6 pass) and live native parity against Python 3.12 (1,364 comparisons), Ruby 3.2 (1,248 comparisons), and Go 1.22 (1,010 comparisons) — 3,622/3,622 passed (note: local `javac` is 1.8.0_514 alongside Java 17 JRE, so `Main.java` `var` syntax fails under `javac 1.8`).

### 3. Homepage Rewrite (`site/`)
- [x] **Claude Code**: Added self-hosted fonts (`Inter`, `Instrument Serif`, `JetBrains Mono` + OFL licenses) to `site/assets/fonts/`.
- [x] **Claude Code**: Rewrote `site/index.html`, `site/styles.css`, `site/theme.js`, `site/favicon.svg` with the **Rosetta** design.
- [x] Fixed Biome lint/format & ARIA table/fieldset issues in `site/index.html`, `site/styles.css`, and `site/favicon.svg`, and tuned light-mode Rosetta/status contrast to pass WCAG 2.1 AA (`>= 4.5:1`).
- [x] Rewrote `site/app.js` for the Rosetta homepage:
  - Theme toggle (`#theme-toggle` + `localStorage`), header scroll shadow, scroll reveal, and animated flow diagram (`prefers-reduced-motion` safe).
  - Bidirectional live Playground (`#mode-write` English → Regex and `#mode-read` Regex → English), 6 interactive example chips, Rosetta color-synced painting across `#pg-rules-paint`, `#pg-regex`, `#pg-fragments`, and `#pg-text-paint`, caret/hover cross-highlighting, live match trace (`#pg-trace`), clickable test sample pills (`#pg-samples`), and deep workshop links (`#pg-open`).
  - Live 9-language Export tabs (`#export-tabs`) driven by active playground rules.
  - Category filter chips (`#recipe-grid` `[data-group]`) and copy buttons (`[data-copy]`) with toast (`#copy-status`).
- [x] Created `scripts/build-site.js` and integrated into `npm run build:pages` to inject all 34 compiler-verified Rosetta-colored recipes and 20 vocabulary rows into `site/index.html`.

### 4. Workshop & Language Guide Rewrite (`web/`)
- [x] Copied self-hosted `Inter`, `Instrument Serif`, and `JetBrains Mono` fonts to `web/assets/`.
- [x] Unified `web/index.html`, `web/language.html`, `web/styles.css`, `web/language.css`, and `web/favicon.svg` with the Rosetta design system (obsidian dark & crisp light themes, indigo-violet accent, WCAG AA syntax contrast on both `--input-paper` and `--rule-mark`).
- [x] Upgraded `src/diagram.js` SVG rail/tile/accent palette to match Rosetta.
- [x] Verified `test/browser/accessibility.spec.js`, `theme.spec.js`, `syntax.spec.js`, `exports.spec.js`, and `diagram.spec.js` (41/41 desktop tests passed).

### 5. Artwork & Documentation
- [x] Updated `scripts/build-readme-art.js` to the Rosetta color-linked palette and regenerated `readme-banner.svg`, `readme-reel.svg`, `social-card.svg`, and `social-card.png` (1200×630).
- [x] Captured fresh `site/assets/workshop-preview.png` (1280×800) from the redesigned Workshop.
- [x] Updated `DESIGN.md` to document the `rewrite/v2` Rosetta system.

### 6. Tests, Commits, Pull Request & Outreach
- [x] Rewrote `test/site/landing.spec.js` and `test/site/content.spec.js` for the Rosetta homepage.
- [x] `npm run check` (`biome check .` + `tsc --noEmit` + `docs:check`) passed cleanly (0 errors; 435 links in 43 files).
- [x] `npm test` passed (`447` pass, `0` fail, `4` skipped).
- [x] `npm run build:pages` passed.
- [x] `npm run test:site` passed (`32/32` desktop + mobile tests, WCAG 2.1 AA, dark & light, 320px & 1280px).
- [x] `npm run test:package` passed (`regex-for-humans-0.1.0-dev.13.tgz` verified in clean consumer).
- [x] Selected `test/browser/` desktop checks (`accessibility`, `theme`, `syntax`, `exports`, `diagram`) passed (`41/41`).
- [x] Committed & pushed 5 milestone commits + progress update to `origin/rewrite/v2`.
- [x] Opened Pull Request against upstream: https://github.com/OthmaneBlial/Regex-For-Humans/pull/2
- [ ] Send Gmail message to Othmane Blial (`blial.othmane@gmail.com`) — **Blocked in CLI/agent sandbox**: no Gmail MCP/SMTP integration is configured in this environment, so a ready-to-send draft has been prepared for the user to send from Gmail.

---

## Handoff Log

- **2026-12-06 — Claude Code**: Created fork & `rewrite/v2`, ran baseline 447 tests, added self-hosted fonts (`Inter`, `Instrument Serif`, `JetBrains Mono`), rewrote `site/index.html`, `site/styles.css`, `site/theme.js`, `site/favicon.svg`. Hit 5-hour limit before writing `site/app.js` and fixing `src/export.js`.
- **2026-12-06 — Antigravity**: Picked up relay. Created `AGENTS.md` & `PROGRESS.md`. Completed human-readable cross-language exports (`src/export.js`, verified 3,622 Python/Ruby/Go comparisons), completed `site/app.js` + `scripts/build-site.js` + `site/` contrast/lint fixes, redesigned `web/` Workshop & Language Guide + `src/diagram.js`, updated `scripts/build-readme-art.js` + artwork + `DESIGN.md`, updated `test/site/` (32/32 pass), verified `npm test` (447 pass) & `npm run test:package` & `npm run check`, pushed `origin/rewrite/v2`, and opened PR #2 (`https://github.com/OthmaneBlial/Regex-For-Humans/pull/2`).
