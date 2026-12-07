import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { compile, exportRegex, toRegExp } from "../index.js";
import { quoteText } from "../src/display.js";
import { colorSegments, escapeHtml as html, renderColoredRegex } from "./site-pattern.js";

const site = new URL("../site/", import.meta.url);
const base = "https://othmaneblial.github.io/Regex-For-Humans/";
const pages = JSON.parse(readFileSync(new URL("./recipe-pages.json", import.meta.url), "utf8"));
const recipes = JSON.parse(
  readFileSync(new URL("../test/fixtures/product-scenarios.json", import.meta.url), "utf8"),
);
const home = readFileSync(new URL("index.html", site), "utf8");
const stylesheet = /\.\/styles\.css\?v=[\da-f]+/u.exec(home)?.[0];
assert.ok(stylesheet, "Build the Pages stylesheet before generating recipe pages");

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
  const path = new URL(`regex/${slug}/`, site);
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
  <link rel="canonical" href="${base}regex/${slug}/">
  <link rel="icon" type="image/svg+xml" href="../../favicon.svg">
  <link rel="stylesheet" href="../../${stylesheet.slice(2)}">
  <link rel="stylesheet" href="../../reference.css">
  <script src="../../theme.js"></script>
  <script type="module" src="../../recipe-page.js"></script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-row">
      <a class="brand" href="../../">Regex For Humans</a>
      <nav class="catalog-nav" aria-label="Main navigation"><a href="../../recipes.html">Recipes</a><a href="../../#playground">Reader</a></nav>
    </div>
  </header>
  <main class="wrap reference" id="main" tabindex="-1">
    <div class="section-head"><h1>${html(title)}</h1><p>${html(lead)}</p></div>
    <div class="reference-pattern"><code id="recipe-pattern" dir="ltr">${renderColoredRegex(compiled)}</code><button class="button" type="button" id="copy-pattern" hidden>Copy regex</button></div>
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
  </main>
</body>
</html>
`,
  );
}

const sitemapPath = new URL("sitemap.xml", site);
const sitemap = readFileSync(sitemapPath, "utf8").replace(
  /^ {2}<url><loc>[^<]+\/regex\/[^<]+<\/loc><\/url>\n/gmu,
  "",
);
const entries = pages.map(({ slug }) => `  <url><loc>${base}regex/${slug}/</loc></url>`);
writeFileSync(sitemapPath, sitemap.replace("</urlset>", `${entries.join("\n")}\n</urlset>`));
const catalogPath = new URL("recipes.html", site);
const catalog = readFileSync(catalogPath, "utf8");
const catalogLinks = pages.map(
  ({ slug, title }) => `<li><a href="./regex/${slug}/">${html(title)}</a></li>`,
);
writeFileSync(
  catalogPath,
  catalog.replace(
    /<!-- guides:start -->\n[\s\S]*?<!-- guides:end -->/u,
    `<!-- guides:start -->\n            ${catalogLinks.join("\n            ")}\n<!-- guides:end -->`,
  ),
);
process.stdout.write(`Built ${pages.length} JavaScript regex recipe pages.\n`);
