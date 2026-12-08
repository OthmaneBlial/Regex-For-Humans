---
name: Regex For Humans
description: Rosetta — every controlled-English rule, the JavaScript regex fragment it compiles to, its plain-English explanation, and the characters it matches share one color.
colors:
  bg-dark: "#0a0b10"
  bg-2-dark: "#0e1016"
  line-dark: "#242836"
  muted-dark: "#8189a0"
  panel-2-dark: "#181b25"
  panel-dark: "#12141c"
  text-dark: "#eef0f6"
  text-2-dark: "#b0b6c6"
  accent-dark: "#e0e5ef"
  ok-dark: "#5fe0a2"
  bad-dark: "#ff7f90"
  bg-light: "#ffffff"
  bg-2-light: "#f6f7fb"
  line-light: "#e3e5ee"
  muted-light: "#5f667a"
  panel-light: "#ffffff"
  text-light: "#0c0e16"
  text-2-light: "#444b5f"
  accent-light: "#303842"
  ok-light: "#08633c"
  bad-light: "#a91d36"
  fragment-dark-r1: "#7db5ff"
  fragment-dark-r2: "#ffb26b"
  fragment-dark-r3: "#7fe3a9"
  fragment-dark-r4: "#ff93b8"
  fragment-dark-r5: "#f5d76e"
  fragment-dark-r6: "#6fe1ea"
  fragment-dark-r7: "#c8a6ff"
  fragment-dark-r8: "#ff9f80"
  fragment-dark-anchor: "#9d8cff"
  fragment-light-r1: "#1a56bd"
  fragment-light-r2: "#924600"
  fragment-light-r3: "#0b693e"
  fragment-light-r4: "#aa2059"
  fragment-light-r5: "#745800"
  fragment-light-r6: "#08626b"
  fragment-light-r7: "#652ec4"
  fragment-light-r8: "#a33208"
  fragment-light-anchor: "#503ae0"
typography:
  sans-homepage: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
  sans: "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
  display-italic: "Instrument Serif, 'Iowan Old Style', Georgia, serif"
  mono: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
rounded:
  inline-code: "5px"
  input: "8px"
  reader-frame: "12px"
  small: "6px"
  control: "10px"
  card: "16px"
  panel: "22px"
  pill: "999px"
---

# Regex For Humans design

## Overview

Regex For Humans uses the **Rosetta** visual language: every controlled-English rule, the regex fragment it writes, its plain-English breakdown, and the characters it consumes in a test string share one color. The homepage starts in **Read regex**. **Edit rules** uses the same workspace to compile English rules. The workshop opens with a single input for a regex, rules or a recipe search.

## Colors

- **Surfaces**: The homepage follows the chosen theme or system setting. Dark uses obsidian (`#0a0b10` / `#12141c`) and light uses neutral white (`#ffffff` / `#f6f7fb`).
- **Homepage chrome** uses pale gray (`#e0e5ef`) in dark mode and graphite (`#303842`) in light mode. Fragment colors are reserved for the regex, its reading and matched text. The workshop uses its existing accent for focus and selection.
- **Rosetta 8-hue palette**: `--r1` through `--r8` cycle across rule fragments and matched spans; `--r-anchor` marks zero-width anchors and boundaries; `--r-structure` marks structural group/alternation delimiters. Every light-mode hue and tint is tuned for WCAG 2.1 AA (`>= 4.5:1`) contrast.

## Typography

Self-hosted WOFF2 fonts (all OFL-licensed in `site/assets/fonts/` and `web/assets/`):
- **IBM Plex Sans** (variable): Homepage text and headline.
- **Inter** (variable): Workshop interface and body text.
- **Instrument Serif** (italic): Homepage display type and wordmark.
- **JetBrains Mono** (variable): Rules, compiled regexes, taken text slices, and exported source snippets (`font-variant-ligatures: none`).

## Layout

The homepage opens with an editorial heading above a full-width input. A charcoal surface carries the large color-linked regex in both themes. The test string sits beside that surface on a wide screen, with the fragment reading beneath both. On phones the paste field, pattern and test string stack. Keep the paste field and test text visible at 1440 × 900 and 390 × 844. Native source wraps inside its pane. The workshop places the entry, routing controls and links to its tools before the editor. Its recipe drawer sits beside the editor on a wide screen and below the work area on a phone.

## Elevation & Depth

Use borders to group the reader, recipe catalog and work areas. Fragment color provides emphasis. The reader runs one short opening sequence on arrival when motion is allowed. All details are already legible during that sequence.

## Shapes

Use small radii on controls, the 12 px frame on the reader and neutral hairlines between its sections.

## Components

- **Reader and editor** (`site/index.html`, `site/app.js`): The opening example shows a wildcard dot accepting `12x34`. The same color links the dot to the `x` it matches. The decimal-point action edits the English rule and retests the input. Read, edit, test and share within the same surface. Six recipes and the opening price example are available in the bottom row.
- **Live 9-Language Export** (`#export-tabs`, `src/export.js`): Real-time export of the active playground rules to JavaScript, TypeScript, Python, Rust, Go, Java, C#, PHP, and Ruby with idiomatic readable patterns and explicit semantic requirements/refusals.
- **Recipe Catalog & Vocabulary** (`site/recipes.html`, `scripts/build-site.js`): The shared recipes compile at build time into searchable and filterable cards (`IDs and codes`, `Dates, times, versions`, `Text, files, web`, `Captures and logs`) alongside a compiler-verified vocabulary reference.
- **Workshop & Language Guide** (`web/`): Unified Rosetta dark/light tokens, syntax-highlighted editor, step-by-step trace, interactive SVG structure diagram (`src/diagram.js`), test runner worker, capture explorer, group editor, pattern review, and 4-language UI (`EN`, `ZH-CN`, `ES`, `FR`).
- **README & Social Art** (`scripts/build-readme-art.js`, `scripts/build-share-card.js`): Both cards compare the actual price regex before and after the decimal-point edit. The website preview is 1200 × 630 and the repository upload file is 1280 × 640. The 1280 × 800 workshop screenshot comes from Chromium with the invoice recipe loaded.

## Do's and Don'ts

- Do show real compiler output (`compile()`, `regexToRules()`, `exportRegex()`); never hand-type regexes in visuals.
- Do keep regex and rule code blocks `dir="ltr"` inside RTL contexts.
- Do state pattern limits honestly ("shape only", "does not check").
- Don't animate when `prefers-reduced-motion: reduce` is active.
- Don't claim AI, telemetry, or network features; everything runs locally and deterministically.
