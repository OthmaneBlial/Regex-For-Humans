---
name: Regex For Humans
description: Rosetta — every controlled-English rule, the JavaScript regex fragment it compiles to, its plain-English explanation, and the characters it matches share one color.
colors:
  bg-dark: "#0a0b10"
  bg-2-dark: "#0e1016"
  panel-dark: "#12141c"
  text-dark: "#eef0f6"
  text-2-dark: "#b0b6c6"
  accent-dark: "#e0e5ef"
  ok-dark: "#5fe0a2"
  bad-dark: "#ff7f90"
  bg-light: "#ffffff"
  bg-2-light: "#f6f7fb"
  panel-light: "#ffffff"
  text-light: "#0c0e16"
  text-2-light: "#444b5f"
  accent-light: "#303842"
  ok-light: "#08633c"
  bad-light: "#a91d36"
  rosetta-dark:
    r1: "#7db5ff"
    r2: "#ffb26b"
    r3: "#7fe3a9"
    r4: "#ff93b8"
    r5: "#f5d76e"
    r6: "#6fe1ea"
    r7: "#c8a6ff"
    r8: "#ff9f80"
    anchor: "#9d8cff"
  rosetta-light:
    r1: "#1a56bd"
    r2: "#924600"
    r3: "#0b693e"
    r4: "#aa2059"
    r5: "#745800"
    r6: "#08626b"
    r7: "#652ec4"
    r8: "#a33208"
    anchor: "#503ae0"
typography:
  sans-homepage: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
  sans: "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
  display-italic: "Instrument Serif, 'Iowan Old Style', Georgia, serif"
  mono: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
rounded:
  small: "6px"
  control: "10px"
  card: "16px"
  panel: "22px"
  pill: "999px"
---

# Regex For Humans design (`rewrite/v2` — Rosetta)

## Overview

Regex For Humans uses the **Rosetta** visual language: every controlled-English rule, the regex fragment it writes, its plain-English breakdown, and the characters it consumes in a test string share one color. Visitors can work in **both directions** directly on the homepage (`English → Regex` and `Regex → English`) or open the full browser Workshop (`/workshop/`).

## Colors

- **Surfaces**: Dark obsidian (`#0a0b10` / `#12141c`) is the default on the homepage; crisp white paper (`#ffffff` / `#f6f7fb`) is available via system preference or the persistent theme toggle (`theme.js`).
- **Homepage chrome** uses pale gray (`#e0e5ef`) in dark mode and graphite (`#303842`) in light mode. Fragment colors are reserved for the regex, its reading and matched text. The workshop uses its existing accent for focus and selection.
- **Rosetta 8-hue palette**: `--r1` through `--r8` cycle across rule fragments and matched spans; `--r-anchor` marks zero-width anchors and boundaries; `--r-structure` marks structural group/alternation delimiters. Every light-mode hue and tint is tuned for WCAG 2.1 AA (`>= 4.5:1`) contrast.

## Typography

Self-hosted WOFF2 fonts (all OFL-licensed in `site/assets/fonts/` and `web/assets/`):
- **IBM Plex Sans** (variable): Homepage text and headline.
- **Inter** (variable): Workshop interface and body text.
- **Instrument Serif** (italic): Existing secondary editorial headings and wordmark.
- **JetBrains Mono** (variable): Rules, compiled regexes, taken text slices, and exported source snippets (`font-variant-ligatures: none`).

## Homepage & Workshop Components

- **Bidirectional Playground** (`site/index.html`, `site/app.js`): Live-painted rules editor (`#pg-rules` + `#pg-rules-paint`), regex fragment viewer (`#pg-regex`), clickable fragment breakdown (`#pg-fragments`), caret/hover cross-highlighting, live test tracer (`#pg-text` + `#pg-text-paint` + `#pg-trace`), and six curated example chips.
- **Live 9-Language Export** (`#export-tabs`, `src/export.js`): Real-time export of the active playground rules to JavaScript, TypeScript, Python, Rust, Go, Java, C#, PHP, and Ruby with idiomatic readable patterns and explicit semantic requirements/refusals.
- **Recipe Catalog & Vocabulary** (`scripts/build-site.js`): All 42 recipes compiled at build time into filterable cards (`IDs and codes`, `Dates, times, versions`, `Text, files, web`, `Captures and logs`) plus a 20-row compiler-verified vocabulary reference.
- **Workshop & Language Guide** (`web/`): Unified Rosetta dark/light tokens, syntax-highlighted editor, step-by-step trace, interactive SVG structure diagram (`src/diagram.js`), test runner worker, capture explorer, group editor, pattern review, and 4-language UI (`EN`, `ZH-CN`, `ES`, `FR`).
- **README & Social Art** (`scripts/build-readme-art.js`, `scripts/build-share-card.js`): Generates the Rosetta-colored README banner, 6-recipe animated SVG reel, and 1200×630 PNG social preview card from real compiler output.

## Do's and Don'ts

- Do show real compiler output (`compile()`, `regexToRules()`, `exportRegex()`); never hand-type regexes in visuals.
- Do keep regex and rule code blocks `dir="ltr"` inside RTL contexts.
- Do state pattern limits honestly ("shape only", "does not check").
- Don't animate when `prefers-reduced-motion: reduce` is active.
- Don't claim AI, telemetry, or network features; everything runs locally and deterministically.
