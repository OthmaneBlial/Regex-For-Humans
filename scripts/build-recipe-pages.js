import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { compile, exportRegex, regexToRules, toRegExp, toSVG } from "../index.js";
import { quoteText } from "../src/display.js";
import { createFixtureLink } from "../web/fixtures.js";
import { sheet } from "./cheat-sheet.js";
import { colorSegments, escapeHtml as html, renderColoredRegex } from "./site-pattern.js";

const site = new URL("../site/", import.meta.url);
const base = "https://othmaneblial.github.io/Regex-For-Humans/";
const pages = JSON.parse(readFileSync(new URL("./recipe-pages.json", import.meta.url), "utf8"));
const guides = JSON.parse(readFileSync(new URL("./guide-pages.json", import.meta.url), "utf8"));
const recipes = JSON.parse(
  readFileSync(new URL("../test/fixtures/product-scenarios.json", import.meta.url), "utf8"),
);
const home = readFileSync(new URL("index.html", site), "utf8");
const stylesheet = /\.\/styles\.css\?v=[\da-f]+/u.exec(home)?.[0];
assert.ok(stylesheet, "Build the Pages stylesheet before generating recipe pages");

function writeReference(route, title, lead, interactive, body) {
  const prefix = "../".repeat(route.split("/").length);
  const path = new URL(`${route}/`, site);
  mkdirSync(path, { recursive: true });
  writeFileSync(
    new URL("index.html", path),
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${html(lead)}">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'">
  <title>${html(title)} · Regex For Humans</title>
  <link rel="canonical" href="${base}${route}/">
  <link rel="icon" type="image/svg+xml" href="${prefix}favicon.svg">
  <link rel="stylesheet" href="${prefix}${stylesheet.slice(2)}">
  <link rel="stylesheet" href="${prefix}reference.css">
  <script src="${prefix}theme.js"></script>
  ${interactive ? `<script type="module" src="${prefix}recipe-page.js"></script>` : ""}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-row">
      <a class="brand" href="${prefix}">Regex For Humans</a>
      <nav class="catalog-nav" aria-label="Main navigation"><a href="${prefix}recipes.html">Recipes</a><a href="${prefix}#playground">Reader</a></nav>
    </div>
  </header>
  <main class="wrap reference" id="main" tabindex="-1">
    <div class="section-head"><h1>${html(title)}</h1><p>${html(lead)}</p></div>
    ${body}
  </main>
</body>
</html>
`,
  );
}

function examples(values) {
  return `<ul>${values.map((value) => `<li><code>${html(quoteText(value))}</code></li>`).join("")}</ul>`;
}

function libraryOutput(rules, flags) {
  return [
    ["Python", "python"],
    ["Go", "go"],
    ["Java", "java"],
  ]
    .map(([label, target]) => {
      try {
        const { code } = exportRegex(rules, { flags, target });
        return `<details><summary>${label}</summary><pre><code>${html(code)}</code></pre></details>`;
      } catch (error) {
        if (error.code !== "EXPORT_LOOKAROUND") throw error;
        return `<details><summary>${label}</summary><p>${html(error.message)}</p></details>`;
      }
    })
    .join("\n        ");
}

for (const { slug, id, title, lead, related } of pages) {
  const recipe = recipes.find((item) => item.id === id);
  assert.ok(recipe, id);
  const { rules, flags, positive, negative, note, matchMode: mode } = recipe;
  const compiled = compile(rules, { flags });
  assert.equal(compiled.source, recipe.source, id);
  for (const [texts, expected] of [
    [positive, true],
    [negative, false],
  ]) {
    for (const text of texts) {
      const match = toRegExp(compiled).exec(text);
      assert.equal(
        Boolean(match && (mode === "search" || match[0] === text)),
        expected,
        `${id}: ${quoteText(text)}`,
      );
    }
  }
  const colors = colorSegments(compiled.segments);
  const reading = compiled.segments
    .flatMap((segment, index) =>
      segment.source
        ? [
            `<li><code data-c="${colors[index]}">${html(segment.source)}</code> <span>${html(segment.text)}</span></li>`,
          ]
        : [],
    )
    .join("\n          ");
  const links = related
    .map((other) => {
      const page = pages.find((candidate) => candidate.slug === other);
      assert.ok(page, `Related recipe ${other}`);
      return `<li><a href="../${page.slug}/">${html(page.title)}</a></li>`;
    })
    .join("");
  const sample = positive[0];
  const match = toRegExp(compiled).exec(sample);
  const captures = match.length - 1;
  writeReference(
    `regex/${slug}`,
    title,
    lead,
    true,
    `    <div class="reference-pattern"><code id="recipe-pattern" dir="ltr">${renderColoredRegex(compiled)}</code><button class="button" type="button" id="copy-pattern" hidden>Copy regex</button></div>
    <p id="copy-status" role="status"></p>
    <section aria-labelledby="tester-title">
      <h2 id="tester-title">Try it on text</h2>
      <form id="recipe-test" data-source="${html(compiled.source)}" data-flags="${html(compiled.flags)}" data-mode="${mode}" data-captures="${captures}">
        <label for="test-text">Test text</label>
        <textarea id="test-text" maxlength="2000" rows="2" spellcheck="false" disabled>${html(sample)}</textarea>
        <button class="button" type="submit" disabled>Test</button>
        <output for="test-text" role="status">Matched ${html(quoteText(match[0]))} at index ${match.index}.</output>
      </form>
      <noscript><p>Editing and testing text requires JavaScript. The verified examples below are available as text.</p></noscript>
      <p><a class="text-link" href="../../workshop/?example=${id}">Open editable rules and tests in the workshop ↗</a></p>
    </section>
    <section aria-labelledby="reads-title">
      <h2 id="reads-title">Read each part</h2>
      <ol class="reference-reading">
          ${reading}
      </ol>
    </section>
    <section aria-labelledby="examples-title">
      <h2 id="examples-title">Examples and limits</h2>
      <div class="reference-examples"><div><h3>Matches</h3>${examples(positive)}</div><div><h3>Rejects</h3>${examples(negative)}</div></div>
      <p>${html(note)}</p>
    </section>
    <section aria-labelledby="languages-title">
      <h2 id="languages-title">Use it in another language</h2>
      ${libraryOutput(rules, flags)}
    </section>
    <nav aria-label="Related recipes"><h2>Related recipes</h2><ul>${links}</ul></nav>
  `,
  );
}

const matchLabel = (match) => (match === null ? "No match" : html(quoteText(match)));

for (const guide of guides) {
  const { route, title, lead, rules, flags, input, match, reject, note } = guide;
  const compiled = compile(rules, { flags });
  const pattern = toRegExp(compiled);
  const result = pattern.exec(input);
  assert.equal(result?.[0] ?? null, match, route);
  assert.equal(pattern.exec(reject), null, route);
  if (guide.groups) assert.deepEqual({ ...result.groups }, guide.groups, route);
  const fixture = {
    format: "regex-for-humans-tests",
    version: 1,
    rules,
    flags: compiled.flags,
    mode: "search",
    cases: [
      { text: input, expected: true },
      { text: reject, expected: false },
    ],
  };
  const link = new URL(createFixtureLink(JSON.stringify(fixture), `${base}workshop/`)).hash;
  let visual = "";
  if (guide.before) {
    const before = toRegExp(compile(guide.before, { flags: guide.beforeFlags }));
    const first = before.exec(input)?.[0] ?? null;
    assert.equal(first, guide.beforeMatch, route);
    if (Object.hasOwn(guide, "beforeNext"))
      assert.equal(before.exec(input)?.[0] ?? null, guide.beforeNext, route);
    if (guide.beforeReject) assert.equal(before.exec(reject)?.[0], guide.beforeReject, route);
    visual = `<section><h2>Before</h2><pre><code>${html(before)}</code></pre><p>First call on <code>${html(quoteText(input))}</code> gives <code>${matchLabel(first)}</code>.</p>${Object.hasOwn(guide, "beforeNext") ? `<p>The next call on the same input gives <code>${matchLabel(guide.beforeNext)}</code>.</p>` : ""}${guide.beforeReject ? `<p>It also matches <code>${matchLabel(guide.beforeReject)}</code>.</p>` : ""}</section>`;
  }
  writeReference(
    route,
    title,
    lead,
    false,
    `
    ${visual}
    <section>
      <h2>${guide.before ? "After" : "Example"}</h2>
      <div class="reference-pattern"><code>${renderColoredRegex(compiled)}</code></div>
      <p>On <code>${html(quoteText(input))}</code>, the match is <code>${matchLabel(match)}</code>.</p>
      ${guide.groups ? `<p>The groups object contains <code>${html(JSON.stringify(guide.groups))}</code>.</p>` : ""}
      <p>On <code>${html(quoteText(reject))}</code>, there is no match.</p>
      <p><a class="text-link" href="../../workshop/${link}">Try this example in the workshop ↗</a></p>
    </section>
    ${guide.before ? "" : '<figure class="reference-diagram" tabindex="0" aria-label="Scrollable railroad diagram"><img src="./diagram.svg" alt="Railroad diagram of the example above"></figure>'}
    <section><h2>${guide.before ? "When to use the fix" : "Common mistake"}</h2><p>${html(note)}</p></section>
    <nav aria-label="Related guides"><h2>Related guides</h2><ul>${guides
      .filter((other) => other.route !== route && other.route.split("/")[0] === route.split("/")[0])
      .map((other) => `<li><a href="../../${other.route}/">${html(other.title)}</a></li>`)
      .join("")}</ul></nav>
  `,
  );
  if (!guide.before) writeFileSync(new URL(`${route}/diagram.svg`, site), toSVG(rules, { flags }));
}

function sheetExample([token, , source, input, expected, flags = "u", kind, replaced]) {
  const literal = `/${source}/${flags}`;
  let regex;
  try {
    regex = new RegExp(source, flags);
  } catch (error) {
    if (kind !== "modern" || !(error instanceof SyntaxError)) throw error;
  }
  if (kind === "replacement") {
    assert.equal(input.replace(regex, expected), replaced, token);
    const translated = regexToRules(regex);
    const fixture = {
      format: "regex-for-humans-tests",
      version: 1,
      rules: translated.rules,
      flags: compile(translated.rules, { flags: translated.flags }).flags,
      mode: "search",
      cases: [
        {
          text: input,
          expected: true,
          expect: { replacement: { template: expected, result: replaced } },
        },
      ],
    };
    return {
      href: `../workshop/${new URL(createFixtureLink(JSON.stringify(fixture), `${base}workshop/`)).hash}`,
      text: `${quoteText(expected)} → ${quoteText(replaced)}`,
    };
  }
  if (regex) assert.equal(regex.exec(input)?.[0], expected, token);
  return {
    href: `../#read=${encodeURIComponent(JSON.stringify({ pattern: literal, text: input }))}`,
    text: `${quoteText(input)} → ${quoteText(expected)}`,
  };
}

const sheetTitle = "JavaScript regex cheat sheet";
const sheetLead =
  "Look up a JavaScript regex construct or flag and open an example. The print layout fits on one A4 sheet.";
writeReference(
  "cheat-sheet",
  sheetTitle,
  sheetLead,
  false,
  `
    <div class="reference-sheet">
      ${sheet
        .map(
          ([heading, rows]) => `
      <table>
        <caption>${html(heading)}</caption>
        <thead><tr><th scope="col">Syntax</th><th scope="col">Meaning</th><th scope="col">Example</th></tr></thead>
        <tbody>
          ${rows
            .map((entry) => {
              const [label, meaning] = entry;
              const example = sheetExample(entry);
              return `<tr><th scope="row"><a href="${html(example.href)}"><code>${html(label)}</code></a></th><td>${html(meaning)}</td><td><code>${html(example.text)}</code></td></tr>`;
            })
            .join("\n          ")}
        </tbody>
      </table>`,
        )
        .join("\n      ")}
    </div>
    <p class="sheet-note">Set operations and properties of strings use <code>v</code>. Scoped flags require a recent JavaScript engine. Unicode-aware case folding can expand <code>\u005cw</code> with <code>i</code>.</p>
`,
);

const sitemapPath = new URL("sitemap.xml", site);
const sitemap = readFileSync(sitemapPath, "utf8").replace(
  /^ {2}<url><loc>[^<]+\/(?:(?:regex|syntax|fix)\/[^<]+|cheat-sheet\/)<\/loc><\/url>\n/gmu,
  "",
);
const routes = [
  ...pages.map(({ slug }) => `regex/${slug}`),
  ...guides.map(({ route }) => route),
  "cheat-sheet",
];
const entries = routes.map((route) => `  <url><loc>${base}${route}/</loc></url>`);
writeFileSync(sitemapPath, sitemap.replace("</urlset>", `${entries.join("\n")}\n</urlset>`));
const catalogPath = new URL("recipes.html", site);
const catalog = readFileSync(catalogPath, "utf8");
const catalogLinks = [
  ...pages.map(({ slug, title }) => ({ route: `regex/${slug}`, title })),
  ...guides,
  { route: "cheat-sheet", title: sheetTitle },
].map(({ route, title }) => `<li><a href="./${route}/">${html(title)}</a></li>`);
writeFileSync(
  catalogPath,
  catalog.replace(
    /<!-- guides:start -->\n[\s\S]*?<!-- guides:end -->/u,
    `<!-- guides:start -->\n            ${catalogLinks.join("\n            ")}\n<!-- guides:end -->`,
  ),
);
process.stdout.write(`Built ${routes.length - 1} JavaScript regex guides and the cheat sheet.\n`);
