// Builds every page of the site into site/ from real readings. Each example is checked before it is printed.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { compile, exportRegex, regexToRules, toSVG } from "../index.js";
import { quoteText } from "../src/display.js";
import { open } from "../src/read.js";
import { runnable } from "../src/speed.js";
import { createFixtureLink, readingFragment } from "../web/fixtures.js";
import { pythonSheet, sheet, spelling } from "./pages/cheat-sheet.js";
import { fix } from "./pages/fix.js";
import { home } from "./pages/home.js";
import { catalog } from "./pages/recipe-catalog.js";
import { recipePages } from "./pages/recipes.js";
import { syntax } from "./pages/syntax.js";
import { comparison, tools } from "./pages/tools.js";
import { escapeHtml, readerMarkup, readingHtml } from "./reader-markup.js";
import { base, repository, shell } from "./site-shell.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const site = join(root, "site");
const load = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const famous = load("test/fixtures/famous-regexes.json");
const scenarios = load("test/fixtures/product-scenarios.json");

for (const name of ["workshop", "regex", "syntax", "fix", "cheat-sheet"])
  rmSync(join(site, name), { recursive: true, force: true });
cpSync(join(root, "dist"), join(site, "workshop"), { recursive: true });
const version = /app\.js\?v=([\da-f]{12})"/u.exec(
  readFileSync(join(site, "workshop/index.html"), "utf8"),
)?.[1];
assert.ok(version, "The workshop build must have a versioned app module.");

/** Every module the page script needs, so a browser can ask for them all at once. */
const modules = new Set();
(function follow(path) {
  if (modules.has(path)) return;
  modules.add(path);
  const source = readFileSync(join(site, "workshop", path), "utf8");
  for (const [, specifier] of source.matchAll(/\bfrom "(\.{1,2}\/[^"?]+)\?v=[^"]+"/gu))
    follow(normalize(join(dirname(path), specifier)));
})("web/page.js");
const preload = [...modules]
  .map((path) => `<link rel="modulepreload" href="~/workshop/${path}">`)
  .join("\n  ");

/** `code`, [a link](route) and nothing else. */
const inline = (text) =>
  escapeHtml(text)
    .replace(/`([^`]+)`/gu, '<code dir="ltr">$1</code>')
    .replace(
      /\[([^\]]+)\]\(([^)\s]+)\)/gu,
      (_, name, to) =>
        `<a href="${to.startsWith("https:") ? to : `~/${to.replace(/\/?$/u, "/")}`}">${name}</a>`,
    );
const prose = (lines) => {
  const parts = [];
  for (const line of lines) {
    if (line.startsWith("## ")) parts.push(`<h2>${inline(line.slice(3))}</h2>`);
    else parts.push(`<p>${inline(line)}</p>`);
  }
  return parts.join("\n        ");
};

/** A JavaScript literal without flags reads the same in most languages, so show the pattern alone. */
function bare(input) {
  const [, source, flags] = /^\/([\s\S]*)\/(u?)$/u.exec(input) ?? [];
  if (source === undefined) return input;
  const short = source.replaceAll("\\/", "/");
  const same = (value) => {
    const { reading, tree } = open(value);
    return `${reading.summary}|${tree.flags.replace("u", "")}`;
  };
  if (flags && /\\[pPu]|[^\x20-\x7e]/u.test(short)) return input;
  try {
    return short && same(short) === same(input) ? short : input;
  } catch {
    return input;
  }
}

/** Does this regex take this text? Fails the build when the text cannot be tried. */
function takes(input, flavor, text) {
  const { reading } = open(input, flavor ? { flavor } : {});
  const pattern = runnable(reading);
  assert.ok(pattern, `${input}: no test pattern`);
  return new RegExp(pattern.source, pattern.flags).test(text);
}

const reading = (input, text, flavor) => `~/${readingFragment(input, text.slice(0, 200), flavor)}`;
const text = (value) => (value === "" ? "an empty text" : escapeHtml(quoteText(value)));
const chip = (input, flavor, value) =>
  `<a class="chip" href="${escapeHtml(reading(input, value, flavor))}"><code dir="ltr">${text(value)}</code></a>`;

/** One regex with its sentence. `yes` and `no` are texts that were just tried. */
function exampleRow({ input: pasted, flavor, title = "", yes = [], no = [] }) {
  const input = flavor ? pasted : bare(pasted);
  const { pattern, sentence } = readingHtml(input, flavor ? { flavor } : {});
  for (const value of yes) assert.ok(takes(input, flavor, value), `${input} must take ${value}`);
  for (const value of no) assert.ok(!takes(input, flavor, value), `${input} must refuse ${value}`);
  const tries = [
    yes.length
      ? `<span>Takes</span>${yes.map((value) => chip(input, flavor, value)).join("")}`
      : "",
    no.length
      ? `<span>Refuses</span>${no.map((value) => chip(input, flavor, value)).join("")}`
      : "",
  ].filter(Boolean);
  return `<li><a class="example" href="${escapeHtml(reading(input, yes[0] ?? "", flavor))}">${title ? `<strong>${inline(title)}</strong>` : ""}<code dir="ltr">${pattern}</code></a><p class="says">${sentence}</p>${tries.map((row) => `<p class="tries">${row}</p>`).join("")}</li>`;
}

/** A regex from the tested collection, as people write it. */
function known({ id, title, tries = false }) {
  const { pattern, options, flavor, texts, found, name } = famous.find((item) => item.id === id);
  const input =
    flavor === "javascript"
      ? `/${pattern}/${options}`
      : options
        ? `/${pattern.replace(/\\\/|\//gu, "\\/")}/${options}`
        : pattern;
  const short = texts.filter((value) => value.length < 90);
  const { reading: read } = open(input, { flavor });
  const testable = tries && runnable(read);
  return exampleRow({
    input,
    flavor: flavor === "javascript" ? undefined : flavor,
    title: title ?? name,
    yes: testable ? short.filter((value) => found[texts.indexOf(value)]) : [],
    no: testable ? short.filter((value) => !found[texts.indexOf(value)]) : [],
  });
}

const pages = [];
const pageTitle = (route) => {
  if (route === "cheat-sheet") return "Regex cheat sheet";
  const page = all.find((item) => item.route === route);
  assert.ok(page, `No page at ${route}`);
  return page.title;
};
const related = (routes = []) =>
  routes.length
    ? `<nav class="related" aria-labelledby="related-title"><h2 id="related-title">Read next</h2><ul>${routes
        .map((route) => `<li><a href="~/${route}/">${escapeHtml(pageTitle(route))}</a></li>`)
        .join("")}</ul></nav>`
    : "";

const breadcrumb = (route, title) => ({
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Regex For Humans", item: base },
    { "@type": "ListItem", position: 2, name: title, item: `${base}${route}/` },
  ],
});

function write(page) {
  const { route } = page;
  const html = shell(page)
    .replace("<!--preload-->", preload)
    .replaceAll('"~/', `"${"../".repeat(route.split("/").length - 1) || "./"}`)
    .replace(
      /((?:href|src)="[^"]*workshop\/(?:web|src)\/[^"?]+\.(?:css|js))"/gu,
      `$1?v=${version}"`,
    )
    .replace(/(href="[^"]*workshop\/index\.js)"/u, `$1?v=${version}"`);
  assert.ok(!html.includes("~/"), `Unresolved link in ${route}`);
  const file = join(site, route.endsWith(".html") ? route : `${route}index.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  pages.push(page);
}

/** A page around one live reader. */
async function article({
  route,
  title,
  seo = title,
  lead,
  input,
  sample,
  flavor,
  rows = [],
  more = "",
  text: words = [],
  next,
}) {
  const { reading: read } = open(input, flavor ? { flavor } : {});
  assert.ok(read.summary, route);
  write({
    route: `${route}/`,
    title: seo,
    description: lead.replaceAll("`", ""),
    data: [breadcrumb(route, title)],
    body: `    <div class="opening small">
      <h1>${escapeHtml(title)}</h1>
      <p>${inline(lead)}</p>
    </div>
    ${await readerMarkup({ input, sample, flavor })}
    ${rows.length ? `<section aria-labelledby="examples-title"><div class="section-title"><h2 id="examples-title">Examples</h2><p>Choose one to open it above.</p></div><ol class="example-list">${rows.join("\n")}</ol></section>` : ""}
    ${more}
    <section class="article">
        ${prose(words)}
    </section>
    ${related(next)}`,
  });
}

/** The English rules of a regex. Throws when it has none. */
function rulesOf(input) {
  const { source, flags } = runnable(open(input).reading);
  return regexToRules(new RegExp(source, flags));
}

const literal = (source, flags) => `/${source}/${flags}`;

/** The same regex as code, when the export keeps its meaning. */
function inCode(rules, flags) {
  const blocks = [];
  for (const [name, target] of [
    ["Python", "python"],
    ["Java", "java"],
    ["Go", "go"],
    ["C#", "csharp"],
    ["PHP", "php"],
    ["Ruby", "ruby"],
    ["Rust", "rust"],
  ]) {
    try {
      const { code } = exportRegex(rules, { flags, target });
      blocks.push(
        `<details><summary>${name}</summary><pre dir="ltr" tabindex="0"><code>${escapeHtml(code)}</code></pre></details>`,
      );
    } catch (error) {
      if (!String(error.code).startsWith("EXPORT_")) throw error;
      blocks.push(
        `<details><summary>${name}</summary><p>${escapeHtml(error.message)}</p></details>`,
      );
    }
  }
  return `<section class="article code" aria-labelledby="code-title"><h2 id="code-title">In another language</h2>${blocks.join("")}</section>`;
}

const all = [
  ...syntax,
  ...fix,
  ...tools,
  ...recipePages.map((page) => ({ ...page, route: `regex/${page.slug}` })),
];

write(await home(known));

for (const { rows, related: next, ...page } of [...syntax, ...fix])
  await article({
    ...page,
    next,
    input: page.flavor ? page.input : bare(page.input),
    rows: rows.map(([input, yes, no, flavor]) =>
      exampleRow({ input, flavor, yes: [yes], no: no === null ? [] : [no] }),
    ),
  });

for (const { famous: ids, related: next, compare, diagram, ...page } of tools) {
  let more = "";
  if (diagram) {
    const { rules, flags } = rulesOf(page.input);
    const file = join(site, page.route, "diagram.svg");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, toSVG(rules, { flags }));
    more = `<section aria-labelledby="diagram-title"><div class="section-title"><h2 id="diagram-title">The same regex as a railroad diagram</h2></div><figure class="diagram" tabindex="0" aria-label="Railroad diagram, scrolls sideways"><img src="./diagram.svg" alt="Railroad diagram: a named user, an at sign, a host, a dot and a top-level domain, between the start and the end of the text"></figure></section>`;
  }
  if (compare) {
    const { rows, columns, date, sources } = comparison;
    more = `<section aria-labelledby="compare-title"><div class="section-title"><h2 id="compare-title">Side by side</h2><p>Checked on ${date} in regex101's own documentation: ${sources.map(([name, url]) => `<a href="${url}">${name}</a>`).join(", ")}. Written by the author of Regex For Humans.</p></div>
      <div class="table-scroll" tabindex="0" role="group" aria-labelledby="compare-title"><table class="compare"><thead><tr><td></td>${columns.map((name) => `<th scope="col">${name}</th>`).join("")}</tr></thead><tbody>${rows.map(([name, ...cells]) => `<tr><th scope="row">${escapeHtml(name)}</th>${cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  }
  await article({
    ...page,
    next,
    input: page.route === "javascript-regex-tester" ? page.input : bare(page.input),
    more,
    rows: ids.map((id) => known({ id, tries: true })),
  });
}

for (const { slug, scenario, famous: id, related: next, ...page } of recipePages) {
  let input;
  let flavor;
  let yes;
  let no;
  let code = "";
  if (scenario) {
    const recipe = scenarios.find((item) => item.id === scenario);
    assert.ok(recipe, scenario);
    const compiled = compile(recipe.rules, { flags: recipe.flags });
    input = literal(compiled.source, compiled.flags);
    yes = recipe.positive;
    no = recipe.negative;
    if (recipe.matchMode === "full") no = no.filter((value) => !takes(input, undefined, value));
    code = inCode(recipe.rules, recipe.flags);
  } else {
    const entry = famous.find((item) => item.id === id);
    assert.ok(entry, id);
    input = entry.flavor === "javascript" ? literal(entry.pattern, entry.options) : entry.pattern;
    if (entry.flavor !== "javascript") flavor = entry.flavor;
    yes = entry.texts.filter((_, index) => entry.found[index]);
    no = entry.texts.filter((_, index) => !entry.found[index]);
    try {
      const { rules, flags } = rulesOf(input);
      code = inCode(rules, flags);
    } catch {
      // Some of these patterns cannot be written as rules.
    }
  }
  if (!flavor) input = bare(input);
  for (const value of yes) assert.ok(takes(input, flavor, value), `${slug}: ${value}`);
  const list = (values) =>
    values
      .slice(0, 6)
      .map((value) => chip(input, flavor, value))
      .join("");
  await article({
    ...page,
    route: `regex/${slug}`,
    seo: `${page.title}: the pattern, explained and tested`,
    input,
    flavor,
    sample: yes[0],
    more: `<section aria-labelledby="texts-title"><div class="section-title"><h2 id="texts-title">Tested texts</h2></div><p class="tries"><span>Takes</span>${list(yes)}</p>${no.length ? `<p class="tries"><span>Refuses</span>${list(no)}</p>` : ""}</section>${code}`,
    next,
  });
}

/** The cheat sheets. Each example was run before it is printed. */
function sheetRow([token, meaning, source, input, expected, flags = "u", kind, replaced], flavor) {
  if (kind === "replacement") {
    const regex = new RegExp(source, flags);
    assert.equal(input.replace(regex, expected), replaced, token);
    const { rules } = regexToRules(regex);
    const fixture = {
      format: "regex-for-humans-tests",
      version: 1,
      rules,
      flags,
      mode: "search",
      cases: [
        {
          text: input,
          expected: true,
          expect: { replacement: { template: expected, result: replaced } },
        },
      ],
    };
    const href = `~/workshop/${new URL(createFixtureLink(JSON.stringify(fixture), `${base}workshop/`)).hash}`;
    return `<tr><th scope="row"><a href="${escapeHtml(href)}"><code>${escapeHtml(token)}</code></a></th><td>${escapeHtml(meaning)}</td><td><code>${text(expected)}</code> gives <code>${text(replaced)}</code></td></tr>`;
  }
  const pasted = flavor ? source : literal(source, flags);
  const { reading: read } = open(pasted, flavor ? { flavor } : {});
  const pattern = runnable(read);
  assert.ok(pattern, token);
  if (kind !== "modern")
    assert.equal(new RegExp(pattern.source, pattern.flags).exec(input)?.[0], expected, token);
  return `<tr><th scope="row"><a href="${escapeHtml(reading(pasted, input, flavor))}"><code>${escapeHtml(token)}</code></a></th><td>${escapeHtml(meaning)}</td><td><code>${escapeHtml(source)}</code> on <code>${text(input)}</code> takes <code>${text(expected)}</code></td></tr>`;
}
const sheetTables = (groups, flavor) =>
  groups
    .map(
      ([name, rows]) =>
        `<table class="sheet"><caption>${escapeHtml(name)}</caption><thead><tr><th scope="col">Write</th><th scope="col">Meaning</th><th scope="col">Example</th></tr></thead><tbody>${rows.map((row) => sheetRow(row, flavor)).join("")}</tbody></table>`,
    )
    .join("\n");

write({
  route: "cheat-sheet/",
  title: "Regex cheat sheet: every symbol with a tested example, in 8 languages",
  description:
    "Regex symbols, groups, flags and replacements with a tested example for each, and how Python, Java, Go, PHP, C#, Ruby and Rust write the same thing.",
  data: [breadcrumb("cheat-sheet", "Regex cheat sheet")],
  body: `    <div class="opening small"><h1>Regex cheat sheet</h1><p>Each example was run before this page was built. Choose a symbol to open it in the reader. It prints on paper too.</p></div>
    <section class="sheets">${sheetTables(sheet)}</section>
    <section aria-labelledby="spelling-title"><div class="section-title"><h2 id="spelling-title">The same thing in 8 languages</h2><p>The tables above use JavaScript. This is what changes elsewhere. “No” means that the engine refuses it.</p></div>
      <div class="table-scroll" tabindex="0" role="group" aria-labelledby="spelling-title"><table class="compare"><thead><tr><td></td>${spelling.columns.map((name) => `<th scope="col">${escapeHtml(name)}</th>`).join("")}</tr></thead><tbody>${spelling.rows.map(([name, ...cells]) => `<tr><th scope="row">${inline(name)}</th>${cells.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>
    ${related(["syntax/metacharacters", "regex-to-english", "python-regex-tester"])}`,
});
write({
  route: "cheat-sheet/python/",
  title: "Python regex cheat sheet with tested examples",
  description:
    "Python re syntax on one page: characters, groups, lookarounds, flags and the functions to call, with an example for each.",
  data: [breadcrumb("cheat-sheet/python", "Python regex cheat sheet")],
  body: `    <div class="opening small"><h1>Python regex cheat sheet</h1><p>The syntax of Python's re module, with an example for each line. Choose a symbol to open it in the reader.</p></div>
    <section class="sheets">${sheetTables(pythonSheet.groups, "python")}
      <table class="sheet"><caption>Functions</caption><thead><tr><th scope="col">Call</th><th scope="col">What it does</th></tr></thead><tbody>${pythonSheet.functions.map(([name, meaning]) => `<tr><th scope="row"><code>${escapeHtml(name)}</code></th><td>${inline(meaning)}</td></tr>`).join("")}</tbody></table></section>
    ${related(["python-regex-tester", "cheat-sheet", "syntax/named-capture"])}`,
});

write(
  catalog({
    recipes: scenarios,
    row: exampleRow,
    guides: recipePages,
    literal,
  }),
);

const urls = pages.map(({ route }) => `${base}${route}`);
urls.splice(1, 0, `${base}workshop/`, `${base}workshop/web/language.html`);
writeFileSync(
  join(site, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}\n</urlset>\n`,
);

// Public by design: search engines read this file to accept our IndexNow notices.
writeFileSync(
  join(site, "ac5a0839bb53b427f07763349943c3a9.txt"),
  "ac5a0839bb53b427f07763349943c3a9",
);

const list = (items) =>
  items
    .map(
      ({ route, title, lead }) =>
        `- [${title}](${base}${route}/): ${lead.split(". ")[0].replace(/\.$/u, "")}.`,
    )
    .join("\n");
writeFileSync(
  join(site, "llms.txt"),
  `# Regex For Humans

> Reads a regex from JavaScript, Python, PHP (PCRE), Java, Go, C#, Ruby or Rust in plain English, tests it on texts, finds a text that makes it hang and compares two regexes. A parser and fixed rules write the words, not a language model. Everything runs on the user's device.

## Use it from an agent

- MCP server, local, no account: \`npx -y regex-for-humans --mcp\`. Tools: explain_regex, test_regex, compare_regexes. Guide: ${repository}/blob/main/docs/MCP.md
- Terminal: \`npx regex-for-humans '^\\d{4}$' 2026\`. Guide: ${repository}/blob/main/docs/CLI.md
- Library: \`import { read, compile } from "regex-for-humans"\`. No dependencies, MIT license.
- Link to a reading: ${base}#read= followed by URL-encoded JSON with "pattern" and "text", and "flavor" when the language is known.

## Tools

- [Reader](${base}): paste a regex and read it.
- [Workshop](${base}workshop/): tests, replacement, extraction, diagrams, export and short English rules that compile to a regex.
${list(tools)}

## Symbols

${list(syntax)}

## Problems

${list(fix)}

## Known regexes

${list(recipePages.map((page) => ({ ...page, route: `regex/${page.slug}` })))}
- [All recipes](${base}recipes.html): ${scenarios.length} tested patterns with editable rules.

## Limits

Texts are tested in a JavaScript engine, on an equal pattern. When no equal pattern exists, the reader says so. A speed check that finds nothing is evidence, not a proof.
`,
);
process.stdout.write(`Built ${pages.length} pages\n`);
