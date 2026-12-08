// Renders the README images in light and dark from real readings and compiler output.
// Run: node scripts/build-readme-images.js
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { compile, explain, toRegExp } from "../index.js";
import { escapeHtml } from "./site-pattern.js";

const font = (name) =>
  `data:font/woff2;base64,${readFileSync(new URL(`../site/assets/fonts/${name}.woff2`, import.meta.url)).toString("base64")}`;
const css = `
@font-face{font-family:Plex;src:url(${font("ibm-plex-sans-latin-var")});font-weight:100 700}
@font-face{font-family:Inst;src:url(${font("instrument-serif-italic-latin")});font-style:italic}
@font-face{font-family:JB;src:url(${font("jetbrains-mono-latin-var")});font-weight:100 800}
:root{--bg:#f6f7fb;--panel:#fff;--line:#dfe2ec;--ink:#0c0e16;--mut:#5f667a;--a:#503ae0;--c1:#1a56bd;--c2:#924600;--c3:#0b693e;--ok:#08633c;--no:#a91d36;--mark:#303842;--markink:#fff}
.dark{--bg:#0d0f16;--panel:#14161f;--line:#272b39;--ink:#eef0f6;--mut:#9aa2b6;--a:#b3a5ff;--c1:#7db5ff;--c2:#ffb26b;--c3:#7fe3a9;--ok:#5fe0a2;--no:#ff7f90;--mark:#e0e5ef;--markink:#0a0b10}
*{margin:0;box-sizing:border-box}body{background:transparent;color:var(--ink);font-family:Plex}
#art{width:1000px;background:var(--bg);border:1px solid var(--line);border-radius:22px;overflow:hidden;position:relative}
code,.mono{font-family:JB;font-variant-ligatures:none;white-space:pre}
.a{--c:var(--a)}.c1{--c:var(--c1)}.c2{--c:var(--c2)}.c3{--c:var(--c3)}.ok{--c:var(--ok)}.no{--c:var(--no)}
.f{color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);border-bottom:3px solid var(--c);border-radius:6px 6px 3px 3px}
.slash{color:var(--mut)}
.pill{color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);border-radius:99px;padding:5px 16px;font-weight:600;font-size:19px}
.hero{padding:44px 56px 50px;text-align:center}.logo{display:flex;gap:13px;align-items:center;justify-content:center;font-weight:600;font-size:27px;letter-spacing:-.02em}.logo i{font:italic 400 30px Inst;color:var(--mut)}
.logo svg{width:38px}.logo rect{fill:var(--mark)}.logo path{stroke:var(--markink);stroke-width:2.6;stroke-linecap:round;fill:none}.logo circle{fill:var(--markink)}
.hero h1{font:italic 400 98px/1 Inst;letter-spacing:-.02em;white-space:nowrap;margin:30px 0 42px}
.gloss{display:flex;justify-content:center;align-items:flex-start}.gloss>div{display:flex;flex-direction:column;align-items:center}.gloss .g{font:600 52px/1 JB;padding:13px 7px;margin:0 2px}.gloss .s{padding:13px 0;font:600 52px/1 JB}
.gloss span.m{margin-top:13px;font-size:20px;color:var(--c);font-weight:500;white-space:nowrap}
.hero p{margin-top:36px;font-size:31px;line-height:1.35;text-wrap:balance}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.two>div{padding:38px 44px 42px}.two>div+div{border-left:1px solid var(--line)}
.two h2{font:italic 400 48px/1 Inst;margin-bottom:24px}.two .rx{font:600 40px/1.5 JB;white-space:pre;font-variant-ligatures:none}.rx .f{padding:3px 3px}
.row{display:flex;justify-content:space-between;align-items:center;margin-top:20px;font:500 27px JB;padding:13px 18px;background:var(--panel);border:1px solid var(--line);border-radius:12px}.row .pill{font-family:Plex}
.why{margin-top:22px;font-size:22px;line-height:1.4;color:var(--mut)}.why b{color:var(--c2)}
.rules{font:500 29px/1.75 JB;white-space:pre;color:var(--c)}.rules div{color:var(--c)}`;
const logo = `<div class="logo"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="8"/><path d="M9.5 23 13 9M19 23l3.5-14"/><circle cx="16" cy="16.5" r="2.2"/></svg><span>Regex <i>for</i> Humans</span></div>`;

const zip = explain(/^\d{5}(?:-\d{4})?$/).summary;
const loose = /^\d+.\d{2}$/u;
const exact = /^\d+\.\d{2}$/u;
const rules = 'start "INV-"\nbetween 2 and 6 digits\nend';
const built = toRegExp(compile(rules));
const part = (text, color) => `<span class="f ${color}">${escapeHtml(text)}</span>`;
const row = (regex, text) =>
  `<div class="row"><span>${text}</span>${regex.test(text) ? '<span class="pill ok">✓ Match</span>' : '<span class="pill no">× No match</span>'}</div>`;
if (String(built) !== String.raw`/^INV-\d{2,6}$/u`)
  throw new Error(`Update the write image for ${built}`);

const art = {
  hero: `<div class="hero">${logo}<h1>Read between the slashes.</h1><div class="gloss">
<div><span class="s slash">/</span></div><div class="a"><span class="g f">^</span><span class="m">start</span></div><div class="c1"><span class="g f">\\d{5}</span><span class="m">5 digits</span></div><div class="c2"><span class="g f">(?:-\\d{4})?</span><span class="m">optionally, “-” and 4 digits</span></div><div class="a"><span class="g f">$</span><span class="m">end</span></div><div><span class="s slash">/</span></div></div>
<p>${escapeHtml(zip)}</p></div>`,
  bug: `<div class="two"><div><h2>It looks right.</h2><div class="rx"><span class="slash">/</span>^${part("\\d+", "c1")}${part(".", "c2")}${part("\\d{2}", "c3")}$<span class="slash">/</span></div>${row(loose, "12.34")}${row(loose, "12x34")}<p class="why">The bare dot matches <b>any character</b>.</p></div>
<div><h2>Now it is.</h2><div class="rx"><span class="slash">/</span>^${part("\\d+", "c1")}${part("\\.", "c2")}${part("\\d{2}", "c3")}$<span class="slash">/</span></div>${row(exact, "12.34")}${row(exact, "12x34")}<p class="why">One click makes it <b>a real decimal point</b>.</p></div></div>`,
  write: `<div class="two"><div><h2>You write</h2><div class="rules"><div class="c1">start "INV-"</div><div class="c2">between 2 and 6 digits</div><div class="a">end</div></div></div>
<div><h2>You get</h2><div class="rx" style="padding-top:28px"><span class="slash">/</span>${part("^INV-", "c1")}${part("\\d{2,6}", "c2")}${part("$", "a")}<span class="slash">/u</span></div></div></div>`,
};
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1040, height: 900 },
  deviceScaleFactor: 2,
});
for (const theme of ["light", "dark"]) {
  for (const [name, markup] of Object.entries(art)) {
    await page.setContent(
      `<style>${css}</style><body class="${theme}"><div id="art">${markup}</div>`,
    );
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#art").screenshot({
      path: fileURLToPath(new URL(`../site/assets/readme/${name}-${theme}.png`, import.meta.url)),
      omitBackground: true,
    });
  }
}
await browser.close();
