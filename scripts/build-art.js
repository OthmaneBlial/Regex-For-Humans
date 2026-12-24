// Draws the social cards, the README pictures and the VS Code icon from real readings.
// Run: npm run build:art
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { runJob } from "../bin/run-job.js";
import { compile, toRegExp } from "../index.js";
import { open } from "../src/read.js";
import { checkSpeed, runnable } from "../src/speed.js";
import { probeOf } from "../src/trace.js";
import { mend } from "../src/traps.js";
import { patternStretches, sentenceStretches, textStretches } from "../web/paint.js";
import { colorKeys } from "../web/rosetta.js";
import { escapeHtml, paintHtml } from "./reader-markup.js";
import { MARK } from "./site-shell.js";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const font = (await readFile(at("web/assets/recursive-latin-var.woff2"))).toString("base64");
const base = (await readFile(at("web/base.css"), "utf8")).replaceAll(
  "./assets/recursive-latin-var.woff2",
  `data:font/woff2;base64,${font}`,
);
const css = `${base}
html,body{margin:0;background:var(--bg)}
#art{position:relative;overflow:hidden;width:var(--w);background:var(--bg);color:var(--text)}
.band{display:flex;align-items:stretch;justify-content:center;height:var(--h);background:var(--panel);font:600 var(--f)/var(--h) Recursive;font-variation-settings:"MONO" 1,"CASL" 0;white-space:pre}
.band span{display:block;padding:0}
.band[data-walls]::before,.band[data-walls]::after{content:"";flex:1;background:var(--text)}
.say{padding:0 48px;font:500 var(--f)/1.45 Recursive;font-variation-settings:"MONO" 0,"CASL" 1;text-wrap:pretty}
.say [data-c]{padding:.12em .14em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.name{display:flex;align-items:center;gap:14px;font:600 var(--f) Recursive;font-variation-settings:"MONO" 0,"CASL" 1}
.name svg{width:1.3em;height:1.3em}
.mark-wall{fill:var(--text)}
.top{display:flex;justify-content:space-between;align-items:center;padding:0 48px;height:var(--h)}
.no{color:var(--bad)}.yes{color:var(--ok)}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:0 40px;padding:0 48px}
.rule{display:block;width:max-content;padding:10px 14px;font:600 27px/1.2 Recursive;font-variation-settings:"MONO" 1,"CASL" 0}`;

/** @param {string} source @param {string} text */
async function example(source, text) {
  const { reading, tree } = open(source);
  const { messages } = await runJob({
    kind: "trace",
    pattern: runnable(reading),
    text,
    probe: probeOf(tree),
    flags: tree.flags,
  });
  const [first] = messages[0].matches;
  if (!first || first[0] !== 0 || first[1] !== text.length)
    throw new Error(`${source} no longer takes ${text}`);
  return {
    reading,
    pattern: paintHtml(patternStretches({ ...reading, notes: [] })),
    sentence: paintHtml(sentenceStretches(reading)),
    text: paintHtml(textStretches(text, messages[0], reading)),
  };
}

const band = (html, height, size, walls = false) =>
  `<div class="band"${walls ? " data-walls" : ""} style="--h:${height}px;--f:${size}px">${html}</div>`;
const say = (html, size, style = "") => `<p class="say" style="--f:${size}px;${style}">${html}</p>`;
const name = (size) => `<span class="name" style="--f:${size}px">${MARK}Regex For Humans</span>`;

const link = await example(String.raw`^https://app.example\.com$`, "https://app-example.com");
const fixed = mend(link.reading);
if (fixed !== String.raw`^https://app\.example\.com$`) throw new Error(`Unexpected fix: ${fixed}`);

const trap = String.raw`^(\w+\s?)*$`;
const slow = await checkSpeed(trap, {}, runJob);
if (slow.status !== "slow" || !slow.fix || !slow.text) throw new Error("The slow example changed.");
const calm = await example(slow.fix.source, "two words");
const hang = await example(trap, "two words");

const rules = 'start "INV-"\nbetween 2 and 6 digits\nend';
const written = compile(rules);
if (String(toRegExp(written)) !== String.raw`/^INV-\d{2,6}$/u`)
  throw new Error(`Unexpected regex: ${written.source}`);
const ruleColors = colorKeys(written.segments);

const readme = {
  hero: `${band(link.pattern, 176, 58, true)}
${say(link.sentence, 33, "margin:36px 0 34px")}
${band(link.text, 118, 58)}
${say(`It takes this address too. The dot matches any character`, 27, "margin:26px 0 40px")}`,
  slow: `<div class="top" style="--h:76px"><span class="say no" style="--f:27px;padding:0">Still running after 1 second</span></div>
${band(hang.pattern, 118, 52, true)}
${say(`${escapeHtml(`"a" × ${slow.build?.count} + "!"`)} is all it takes`, 27, "margin:22px 0 38px")}
<div class="top" style="--h:76px;border-top:1px solid var(--line)"><span class="say yes" style="--f:27px;padding:0">Same text, under 1 ms</span></div>
${band(calm.pattern, 118, 46, true)}
${say(`The same answer on ${slow.fix.texts.toLocaleString("en")} test texts`, 27, "margin:22px 0 38px")}`,
  rules: `<div class="top" style="--h:76px"><span class="say" style="--f:27px;padding:0">You write</span></div>
<div style="padding:0 48px 30px;display:grid;gap:4px">${written.segments
    .map(
      (segment, index) =>
        `<span class="rule" data-c="${ruleColors[index] ?? "s"}">${escapeHtml(segment.text)}</span>`,
    )
    .join("")}</div>
<div class="top" style="--h:76px;border-top:1px solid var(--line)"><span class="say" style="--f:27px;padding:0">You get</span></div>
${band(
  written.segments
    .map(
      ({ source }, index) =>
        `<span data-c="${ruleColors[index] ?? "s"}">${escapeHtml(source)}</span>`,
    )
    .join(""),
  130,
  58,
)}
<div style="height:40px"></div>`,
};

const card = `<div class="top" style="--h:112px">${name(34)}<span class="say" style="--f:25px;padding:0;color:var(--soft)">Free, open source, no AI</span></div>
${band(link.pattern, 190, 68, true)}
${say("Paste a regex. Read what it says", 60, "margin:30px 0 28px;letter-spacing:-0.02em")}
${band(link.text, 130, 68)}`;

const browser = await chromium.launch({ channel: process.env.CI ? "chromium" : "chrome" });
/** @param {string} html @param {string} path @param {{width: number, height?: number, theme?: string, scale?: number}} options */
async function draw(html, path, { width, height, theme = "light", scale = 1 }) {
  const page = await browser.newPage({
    viewport: { width, height: height ?? 900 },
    deviceScaleFactor: scale,
  });
  await page.setContent(
    `<!doctype html><html data-theme="${theme}"><style>${css}</style><div id="art" style="--w:${width}px;${height ? `height:${height}px` : ""}">${html}</div></html>`,
  );
  await page.evaluate(() => document.fonts.ready);
  const wide = await page
    .locator(".band")
    .evaluateAll((bands) => bands.some((node) => node.scrollWidth > node.clientWidth));
  if (wide) throw new Error(`${path}: a pattern is wider than the picture.`);
  await page.locator("#art").screenshot({ path: at(path) });
  await page.close();
  process.stdout.write(`${path}\n`);
}

await mkdir(at("site/assets/readme"), { recursive: true });
await mkdir(at("launch"), { recursive: true });
try {
  await draw(card, "site/assets/social-card.png", { width: 1200, height: 630 });
  await draw(card, "launch/github-social-preview.png", { width: 1280, height: 640 });
  for (const [key, html] of Object.entries(readme))
    for (const theme of ["light", "dark"])
      await draw(html, `site/assets/readme/${key}-${theme}.png`, { width: 1000, theme, scale: 2 });
  const icon = MARK.replace("<svg", '<svg style="display:block;width:256px;height:256px"');
  await draw(icon, "editors/vscode/icon.png", { width: 256, height: 256 });
} finally {
  await browser.close();
}
