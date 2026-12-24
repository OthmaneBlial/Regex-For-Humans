---
name: Regex For Humans
description: Color fields. Each part of a regex, the words that explain it and the text that it matched share one flat color. Anchors are black walls.
colors:
  field-1: "#5aa5ff"
  field-2: "#ffd21f"
  field-3: "#ff7557"
  field-4: "#43cf7c"
  field-5: "#ff93cb"
  field-6: "#2ccbdc"
  field-7: "#ffa53a"
  field-8: "#b09bff"
  ink: "#101114"
  bg-light: "#ffffff"
  panel-light: "#f2f3f5"
  soft-light: "#545963"
  line-light: "#d9dce1"
  group-light: "#ccd1d8"
  ok-light: "#0a6b3b"
  bad-light: "#b3261e"
  bg-dark: "#15161a"
  panel-dark: "#1e2025"
  text-dark: "#f3f4f6"
  soft-dark: "#a9aeb9"
  line-dark: "#34373f"
  group-dark: "#8d95a3"
  ok-dark: "#6fdc9d"
  bad-dark: "#ff9d8c"
typography:
  code: "Recursive, MONO 1, CASL 0, weight 600"
  words: "Recursive, MONO 0, CASL 1"
  interface: "Recursive, MONO 0, CASL 0"
rounded:
  all: "0"
---

# Regex For Humans design

## Overview

The regex is the picture. It is set as large as its band allows, and each part that takes text is a field of flat color from the top of the band to the bottom. The same color fills the words that explain the part and the characters that it matched. Everything else is black, white and gray.

Direction chosen on 24 December 2026 from three real screens. The two others were a ribbon that folds the regex into its sentence (kept as a movement for the film) and a printed proof sheet. Rejected earlier by the owner: a transit map, cream paper, an invoice.

## Colors

- **Eight fields** (`--c1` to `--c8`) go to the parts that take text, in turn, from left to right. All of them carry ink text (`#101114`) at 6.9:1 or more, in both themes, so a part never changes color when the theme does.
- **Walls** (`^`, `$`, `\b`, lookaround edges) are the opposite of the page: black on white, white on black. When nothing stands around the pattern, its walls continue to the edge of the window.
- **Brackets and separators** are gray (`--group`).
- **Interface**: no accent color. The main action is ink on the page, the second one an outline. Green and red only say "matches" and "does not match", always with words.
- Never use a field color for decoration, a button or a link.

## Typography

One variable font, Recursive (SIL Open Font License, `web/assets/`), with three voices. `MONO 1` is what a machine reads: regexes, texts, code. `CASL 1` is what a person says: headings, the sentence, tool names. The middle voice is the interface. No other typeface.

## Layout

- The two bands, the regex and the text, run from edge to edge of the window. Words stay within the gutter (`--gutter`).
- Order on every page with a reader: regex, language, sentence and notes, text, verdict, texts to try, parts.
- Spacing is on a 4 px grid. Reading width stays under 44em. Touch targets are at least 36 px, main controls 44 px.
- Square corners everywhere. No shadow, gradient, glow, card border on one side, pill or icon tile.
- A long pattern gets smaller down to 19 px, then wraps.

## Components

- **Reader** (`web/live-reader.js`, `web/base.css`): the same one on the homepage, on 66 other pages and in the workshop. Pointing at a part fades the others in the three places.
- **Site pages** (`scripts/build-site.js`, `scripts/pages/`, `scripts/site-shell.js`, `web/site.css`, `web/page.js`): built from real readings. The build runs each printed example and fails when one is wrong.
- **Workshop** (`web/index.html`, `web/app.js`, `web/workshop.css`): the reader, then one row per tool. A tool opens when it is needed; `?tool=replace` opens one from a link.
- **Diagram** (`src/diagram.js`) and **picture of a reading** (`web/reading-image.js`) use the same fields.
- **Mark** (`web/favicon.svg`): a wall and three fields, 6, 11, 5 and 10 units wide in a box of 32.

## Do and do not

- Show real output from `read()`, `compile()` and the engine. Never type a reading by hand.
- Name what was not checked. "Not a proof" stays next to a speed result.
- Keep code `dir="ltr"` inside right-to-left text.
- Say with words what a color says: names, verdicts and underlines carry the meaning alone.
- Respect reduced motion and forced colors.
