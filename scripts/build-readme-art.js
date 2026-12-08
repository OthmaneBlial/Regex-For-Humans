// Draws the README banner, the social card and the README example reel from real compiler
// output, in the homepage's interlinear-gloss style. Run: node scripts/build-readme-art.js
import { readFileSync, writeFileSync } from "node:fs";
import { compile } from "../index.js";

const recipes = JSON.parse(
  readFileSync(new URL("../test/fixtures/product-scenarios.json", import.meta.url), "utf8"),
);
const recipe = (id) => recipes.find((item) => item.id === id);

const SERIF = "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif";
const SANS = "'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const STYLE = `<style>
.paper{fill:#fff}.edge{fill:none;stroke:#e3e5ee;stroke-width:2}.ink{fill:#0c0e16}.ink2{fill:#444b5f}.ink3{fill:#5f667a}
.blue{fill:#5a43ef}.wash{fill:#eeebfe}.brace{fill:none;stroke:#5a43ef;stroke-width:1.6}.span{fill:none;stroke:#5f667a;stroke-width:1}
.sc{letter-spacing:.08em}
.c1{fill:#1a56bd;stroke:#1a56bd}.c2{fill:#924600;stroke:#924600}.c3{fill:#0b693e;stroke:#0b693e}.c4{fill:#aa2059;stroke:#aa2059}
.c5{fill:#745800;stroke:#745800}.c6{fill:#08626b;stroke:#08626b}.c7{fill:#652ec4;stroke:#652ec4}.c8{fill:#a33208;stroke:#a33208}.ca{fill:#503ae0;stroke:#503ae0}
.t-c1{fill:#1a56bd}.t-c2{fill:#924600}.t-c3{fill:#0b693e}.t-c4{fill:#aa2059}.t-c5{fill:#745800}.t-c6{fill:#08626b}.t-c7{fill:#652ec4}.t-c8{fill:#a33208}.t-ca{fill:#503ae0}
.w-c1{fill:#e5edfc}.w-c2{fill:#faecdf}.w-c3{fill:#e2f3ea}.w-c4{fill:#f9e6ee}.w-c5{fill:#f5eed7}.w-c6{fill:#e1f2f4}.w-c7{fill:#eee7fa}.w-c8{fill:#fae9e2}.w-ca{fill:#ebe8fd}
@media (prefers-color-scheme:dark){
.paper{fill:#0a0b10}.edge{stroke:#242836}.ink{fill:#eef0f6}.ink2{fill:#b0b6c6}.ink3{fill:#8189a0}
.blue{fill:#9d8cff}.wash{fill:#1f1c38}.brace{stroke:#9d8cff}.span{stroke:#5f667a}
.c1{fill:#7db5ff;stroke:#7db5ff}.c2{fill:#ffb26b;stroke:#ffb26b}.c3{fill:#7fe3a9;stroke:#7fe3a9}.c4{fill:#ff93b8;stroke:#ff93b8}
.c5{fill:#f5d76e;stroke:#f5d76e}.c6{fill:#6fe1ea;stroke:#6fe1ea}.c7{fill:#c8a6ff;stroke:#c8a6ff}.c8{fill:#ff9f80;stroke:#ff9f80}.ca{fill:#9d8cff;stroke:#9d8cff}
.t-c1{fill:#7db5ff}.t-c2{fill:#ffb26b}.t-c3{fill:#7fe3a9}.t-c4{fill:#ff93b8}.t-c5{fill:#f5d76e}.t-c6{fill:#6fe1ea}.t-c7{fill:#c8a6ff}.t-c8{fill:#ff9f80}.t-ca{fill:#9d8cff}
.w-c1{fill:#192338}.w-c2{fill:#2d2219}.w-c3{fill:#182a22}.w-c4{fill:#2e1c26}.w-c5{fill:#2b2718}.w-c6{fill:#16292d}.w-c7{fill:#231d36}.w-c8{fill:#2e1f1b}.w-ca{fill:#1f1c38}
}
</style>`;

const xml = (text) =>
  String(text).replace(
    /[&<>"]/gu,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

const bracketKinds = new Set(["group", "alternation", "assertion"]);
const opens = (s) => s.edge === "start" && bracketKinds.has(s.kind);
const closes = (s) => s.edge === "end" && bracketKinds.has(s.kind);
const structural = (s) => s.kind === "group" && !s.capturing && !s.modifiers && !s.repetition;

function meaning(s) {
  if (s.kind === "alternation" && s.edge === "branch") return { text: "OR", caps: true };
  if (s.kind === "anchor" || s.kind === "boundary")
    return { text: s.text.toUpperCase(), caps: true };
  if (opens(s) || closes(s)) return { text: "" };
  return { text: s.text };
}

function spanLabel(s) {
  const text = s.text.replace(/\s*\{$/u, "");
  const named = /^capture "(.+)"$/u.exec(text);
  if (named) return `CAPTURE ${named[1]}`;
  if (s.kind === "alternation") return "ONE OF";
  if (s.repetition?.kind === "exact") return `${s.repetition.min} TIMES`;
  return text.toUpperCase();
}

/** Which characters each atom takes from `sample`, by wrapping atoms in captures (see site/app.js). */
function takes(segments, compiled, sample) {
  const parts = [];
  const atoms = new Map();
  let count = 0;
  for (const [index, s] of segments.entries()) {
    if (s.kind === "backreference" && typeof s.reference !== "string") return new Map();
    if (opens(s) && s.kind === "group" && s.capturing) count += 1;
    if (
      opens(s) ||
      closes(s) ||
      s.edge === "branch" ||
      s.kind === "anchor" ||
      s.kind === "boundary" ||
      !s.source
    )
      parts.push(s.source);
    else {
      atoms.set(index, ++count);
      parts.push(`(${s.source})`);
    }
  }
  const flags = compiled.flags.replace(/[gyd]/gu, "");
  const found = new RegExp(parts.join(""), `${flags}d`).exec(sample);
  const result = new Map();
  if (!found) throw new Error(`Sample ${sample} does not match ${compiled.source}`);
  for (const [index, group] of atoms) {
    const span = found.indices[group];
    if (span && span[1] > span[0])
      result.set(index, sample.slice(span[0], span[1]).replaceAll(" ", "␣"));
  }
  return result;
}

/** Lay out one gloss: regex row, meaning row, group brackets and (optionally) what each part takes. */
function gloss(id, sample, size) {
  const compiled = compile(recipe(id).rules);
  const segments = compiled.segments;
  if (segments.map((s) => s.source).join("") !== compiled.source)
    throw new Error(`${id}: segments`);
  const R = size;
  const M = Math.round(R * 0.42);
  const gap = R * 0.42;
  const taken = sample ? takes(segments, compiled, sample) : new Map();
  const columns = [];
  let x = 0;
  let hueIndex = 0;
  for (const [index, s] of segments.entries()) {
    if (!s.source) continue;
    const joint = opens(s) || closes(s);
    const fs = joint ? R * 0.42 : R;
    const codeW = s.source.length * fs * 0.6;
    const m = meaning(s);
    const labelW = m.text.length * M * (m.caps ? 0.62 : 0.5);
    const width = joint ? codeW + gap * 0.5 : Math.max(codeW, labelW) + gap;
    const hue = joint
      ? "ink3"
      : s.kind === "anchor" || s.kind === "boundary"
        ? "ca"
        : `c${(hueIndex++ % 8) + 1}`;
    columns.push({ index, s, joint, fs, codeW, m, x, width, hue, take: taken.get(index) });
    x += width;
  }
  const spans = [];
  const stack = [];
  for (const [index, s] of segments.entries()) {
    if (opens(s)) stack.push(index);
    else if (closes(s)) {
      const open = stack.pop();
      if (open === undefined || structural(segments[open])) continue;
      const inside = columns.filter((c) => c.index > open && c.index < index);
      if (!inside.length) continue;
      spans.push({
        label: spanLabel(segments[open]),
        from: inside[0].x,
        to: inside.at(-1).x + inside.at(-1).width - gap,
        depth: stack.filter((item) => !structural(segments[item])).length,
      });
    }
  }
  const depth = spans.reduce((most, span) => Math.max(most, span.depth + 1), 0);
  const yCode = R;
  const yBrace = R * 1.3;
  const yMean = yBrace + M * 1.7;
  const spanRow = M * 2.6;
  const ySpan0 = yMean + M * 1.6;
  const yTake = ySpan0 + depth * spanRow + (sample ? R * 0.35 : 0);
  const out = [];
  for (const c of columns) {
    const cx = c.x + (c.width - (c.joint ? gap * 0.5 : gap)) / 2;
    const left = cx - c.codeW / 2;
    out.push(
      `<text x="${left.toFixed(1)}" y="${(c.joint ? yCode - R * 0.12 : yCode).toFixed(1)}" font-size="${c.fs.toFixed(1)}" textLength="${c.codeW.toFixed(1)}" lengthAdjust="spacingAndGlyphs" class="${c.joint ? "ink3" : `t-${c.hue}`}" font-family="${MONO}">${xml(c.s.source)}</text>`,
    );
    if (c.joint) continue;
    const b0 = left;
    const b1 = left + c.codeW;
    out.push(
      `<path class="brace ${c.hue}" fill="none" d="M${b0.toFixed(1)} ${yBrace - 6} V${yBrace} H${b1.toFixed(1)} V${yBrace - 6}"/>`,
    );
    if (c.m.text)
      out.push(
        `<text x="${cx.toFixed(1)}" y="${yMean.toFixed(1)}" font-size="${c.m.caps ? M * 0.78 : M}" text-anchor="middle" class="meaning ${c.m.caps ? "ink2 sc" : "ink"}" font-family="${SANS}">${xml(c.m.text)}</text>`,
      );
    if (c.take) {
      const w = c.take.length * M * 0.62 + M * 0.9;
      out.push(
        `<rect class="w-${c.hue}" x="${(cx - w / 2).toFixed(1)}" y="${(yTake - M * 1.1).toFixed(1)}" width="${w.toFixed(1)}" height="${(M * 1.55).toFixed(1)}" rx="3"/>`,
        `<text x="${cx.toFixed(1)}" y="${yTake.toFixed(1)}" font-size="${M}" text-anchor="middle" class="t-${c.hue}" font-family="${MONO}">${xml(c.take)}</text>`,
      );
    }
  }
  for (const span of spans) {
    // The innermost bracket sits nearest the fragments.
    const y = ySpan0 + (depth - 1 - span.depth) * spanRow;
    out.push(
      `<path class="span" d="M${span.from.toFixed(1)} ${y - 6} V${y} H${span.to.toFixed(1)} V${y - 6}"/>`,
      `<text x="${((span.from + span.to) / 2).toFixed(1)}" y="${(y + M * 1.1).toFixed(1)}" font-size="${(M * 0.74).toFixed(1)}" text-anchor="middle" class="ink2 sc" font-family="${SERIF}">${xml(span.label)}</text>`,
    );
  }
  const height = (sample ? yTake + M * 0.6 : ySpan0 + depth * spanRow) + 4;
  return { body: out.join("\n"), width: x - gap, height, compiled };
}

function placed(g, x, y, maxWidth, maxHeight) {
  const scale = Math.min(1, maxWidth / g.width, maxHeight / g.height);
  const left = x + (maxWidth - g.width * scale) / 2;
  return `<g transform="translate(${left.toFixed(1)} ${y}) scale(${scale.toFixed(3)})">\n${g.body}\n</g>`;
}

function card(width, height, animated = false) {
  const rules = "start\none or more digits\nany character\n2 digits\nend";
  const before = compile(rules);
  const after = compile(rules.replace("any character", '"."'));
  const test = (compiled, value) => new RegExp(compiled.source, compiled.flags).test(value);
  if (!test(before, "12x34") || test(after, "12x34") || !test(after, "12.34"))
    throw new Error("Price artwork verdicts drifted.");
  const inset = animated ? 30 : 60;
  const titleY = animated ? 61 : 132;
  const titleSize = animated ? 42 : 86;
  const split = width / 2;
  const trackTop = animated ? 110 : 218;
  const labelSize = animated ? 24 : 34;
  const patternSize = animated ? 33 : 51;
  const caseSize = animated ? 25 : 37;
  const trackHeight = height - trackTop;
  const track = (x, label, compiled, wildcard, result, color) => {
    const highlighted = compiled.segments
      .map(({ source }) => {
        const literal = xml(source);
        return source === wildcard ? `<tspan class="t-c2 proof-dot">${literal}</tspan>` : literal;
      })
      .join("");
    return `<text x="${x}" y="${trackTop + trackHeight * 0.15}" font-size="${labelSize}" class="ink2" font-family="${SANS}">${label}</text>
<text x="${x}" y="${trackTop + trackHeight * 0.44}" font-size="${patternSize}" class="ink" font-family="${MONO}">/${highlighted}/${compiled.flags}</text>
<text x="${x}" y="${trackTop + trackHeight * 0.77}" font-size="${caseSize}" class="ink" font-family="${MONO}">12x34 <tspan class="${color}" font-family="${SANS}">${result}</tspan></text>`;
  };
  const motion = animated
    ? `<style>
@media (prefers-reduced-motion:no-preference) {
  .proof-dot { animation:emphasize 7s ease-out infinite; }
}
@keyframes emphasize {
  0%,20%,100% { opacity:1; }
  10% { opacity:.62; }
}
</style>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">One dot changes what a price regex matches</title>
<desc id="desc">The wildcard price pattern matches 12x34. Escaping the dot makes it require a decimal point. The edited regex rejects 12x34 and still matches 12.34.</desc>
${STYLE}
${motion}
<rect class="paper" width="${width}" height="${height}"/>
<rect class="edge" x="1" y="1" width="${width - 2}" height="${height - 2}"/>
<text x="${inset}" y="${titleY}" font-size="${titleSize}" class="ink" font-style="italic" font-family="${SERIF}">${animated ? "One dot changes the match" : "Read between the slashes."}</text>
<line class="span" x1="${inset}" x2="${width - inset}" y1="${trackTop - 14}" y2="${trackTop - 14}"/>
<line class="span" x1="${split}" x2="${split}" y1="${trackTop}" y2="${height - trackHeight * 0.12}"/>
${track(inset, "Wildcard dot", before, ".", "Matches", "t-c3")}
${track(split + inset * 0.55, "Literal dot", after, "\\.", "No match", "t-c4")}
${animated ? "" : `<text x="${width - inset}" y="${height - 38}" font-size="24" text-anchor="end" class="ink2" font-family="${SANS}">Regex For Humans</text>`}
</svg>
`;
}

const REEL = [
  ["clock-time", "23:59"],
  ["log-fields", "WARN code=404"],
  ["repeated-word", "hello hello"],
  ["date-shape", "2026-09-30"],
  ["file-extension", "notes.md"],
  ["version-shape", "1.12.0"],
];

function reel() {
  const width = 1200;
  const height = 420;
  const seconds = 4;
  const total = REEL.length * seconds;
  const frames = REEL.map(([id, sample], k) => {
    const r = recipe(id);
    const g = gloss(id, sample, 44);
    const rules = r.rules
      .trim()
      .split("\n")
      .map((line) => line.trim())
      .join("  ");
    const lines = [];
    let current = "";
    for (const word of rules.split("  ")) {
      if ((current + word).length > 92) {
        lines.push(current.trim());
        current = "";
      }
      current += `${word}   `;
    }
    lines.push(current.trim());
    if (lines.length > 2) lines[1] += " …";
    const ruleText = lines
      .slice(0, 2)
      .map(
        (line, i) =>
          `<text x="64" y="${112 + i * 26}" font-size="17" class="ink" font-family="${MONO}">${xml(line)}</text>`,
      )
      .join("\n");
    return `<g class="frame" style="animation-delay:${k * seconds}s"${k === 0 ? "" : ' opacity="0"'}>
<text x="64" y="64" font-size="15" class="ink3 sc" font-family="${SERIF}">(${k + 1}) RULES</text>
<text x="${width - 64}" y="64" font-size="22" text-anchor="end" class="ink" font-family="${SERIF}">${xml(r.title)}</text>
${ruleText}
<text x="64" y="186" font-size="15" class="blue" font-family="${MONO}">↓ compile()   /${xml(g.compiled.source)}/${g.compiled.flags}</text>
${placed(g, 64, 210, width - 128, height - 236)}
</g>`;
  });
  const fade = (seconds / total) * 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">Six recipes, glossed</title>
<desc id="desc">An animation cycling through six recipes: 24-hour time, log fields, a repeated word, a date, a file extension and a version. Each shows its rules, the compiled regex, the meaning of every fragment and what it matches in a sample.</desc>
${STYLE.replace(
  "</style>",
  `.frame{animation:cycle ${total}s infinite both}
.frame:not(:first-of-type){opacity:0;animation-fill-mode:forwards}
@keyframes cycle{0%,${(fade - 1).toFixed(1)}%{opacity:1}${fade.toFixed(1)}%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.frame{animation:none}.frame:first-of-type{opacity:1}}
</style>`,
)}
<rect class="paper" width="${width}" height="${height}" rx="20"/>
<rect class="edge" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="19"/>
${frames.join("\n")}
</svg>
`;
}

const assets = new URL("../site/assets/", import.meta.url);
writeFileSync(new URL("readme-banner.svg", assets), card(880, 264, true));
writeFileSync(new URL("social-card.svg", assets), card(1200, 630));
writeFileSync(new URL("readme-reel.svg", assets), reel());
process.stdout.write(
  "Built readme-banner.svg, social-card.svg and readme-reel.svg in site/assets.\n",
);
