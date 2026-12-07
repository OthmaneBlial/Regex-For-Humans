// Populates the recipe grid and vocabulary table in site/recipes.html from real
// compiler output. Run directly or via `npm run build:pages`.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "../index.js";
import { quoteText } from "../src/display.js";
import { createFixtureLink } from "../web/fixtures.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const recipes = JSON.parse(
  readFileSync(join(root, "test", "fixtures", "product-scenarios.json"), "utf8"),
);

const GROUPS = {
  "prefixed-identifier": "ids",
  "excluded-characters": "text",
  "line-rule": "captures",
  "date-shape": "dates captures",
  "calendar-date": "dates captures",
  "version-shape": "dates",
  "hex-color": "ids",
  "mac-address-shape": "ids",
  "uuid-shape": "ids",
  "product-code-shape": "ids",
  "invoice-number": "ids",
  "username-shape": "ids text",
  "time-shape": "dates",
  "clock-time": "dates",
  "phone-shape": "ids",
  "ipv4-shape": "ids text",
  "ipv4-address": "ids text",
  "filename-shape": "text",
  "artifact-manifest": "text captures",
  "access-log": "captures",
  "structured-event": "captures",
  slug: "text",
  "file-extension": "text",
  "iso8601-shape": "dates",
  "https-url-shape": "text",
  "http-header": "text captures",
  "markdown-heading": "text",
  "semantic-version": "dates",
  "git-object-hash": "ids",
  "repeated-word": "captures",
  "duplicate-token": "captures",
  "unicode-word": "text",
  "log-fields": "captures",
  "replace-word": "text",
  "email-address-shape": "text",
  "web-url-shape": "text",
  "password-with-digit": "ids",
  "trim-whitespace": "text",
  "between-markers": "captures text",
  "double-quoted-text": "captures text",
  "duplicate-line": "captures text",
  "after-last-slash": "text",
};

const CATEGORY_LABELS = {
  identifiers: "Identifier",
  dates: "Date",
  "named-fields": "Named capture",
  "version-numbers": "Version",
  "hex-colors": "Color",
  uuids: "UUID",
  usernames: "Username",
  times: "Time",
  ipv4: "IPv4",
  filenames: "Filename",
  "structured-extraction": "Structured",
  slugs: "Slug",
  "file-extensions": "Extension",
  "iso-8601": "ISO 8601",
  urls: "URL",
  "http-headers": "HTTP",
  markdown: "Markdown",
  "semantic-versions": "SemVer",
  "git-hashes": "Git SHA",
  "repeated-words": "Backref",
  "duplicate-detection": "Backref",
  "unicode-text": "Unicode",
  "log-extraction": "Log",
  "search-replacement": "Replace",
};

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"]/gu,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch],
  );

const structuralEdges = new Set(["start", "end", "branch"]);

function colorSegments(segments) {
  let cursor = 0;
  return segments.map((segment) => {
    if (segment.kind === "anchor" || segment.kind === "boundary") return "a";
    if (
      (segment.kind === "group" ||
        segment.kind === "alternation" ||
        segment.kind === "assertion") &&
      structuralEdges.has(segment.edge)
    ) {
      return "s";
    }
    const color = String((cursor % 8) + 1);
    cursor += 1;
    return color;
  });
}

function renderColoredRegex(compiled) {
  const colors = colorSegments(compiled.segments);
  const body = compiled.segments
    .map((segment, index) =>
      segment.source ? `<span data-c="${colors[index]}">${escapeHtml(segment.source)}</span>` : "",
    )
    .join("");
  return `<span class="slash">/</span>${body}<span class="slash">/${escapeHtml(compiled.flags)}</span>`;
}

function renderRecipes() {
  return recipes
    .map((recipe) => {
      const compiled = compile(recipe.rules, { flags: recipe.flags });
      if (compiled.source !== recipe.source) {
        throw new Error(`Compiled source mismatch for recipe ${recipe.id}`);
      }
      const group = GROUPS[recipe.id];
      if (!group) throw new Error(`Missing filter group mapping for recipe ${recipe.id}`);
      const category = CATEGORY_LABELS[recipe.categories[0]] ?? recipe.categories[0];
      const longClass = compiled.source.length > 48 ? " long" : "";
      const sample = quoteText(recipe.positive[0]);
      return `          <li data-group="${group}" data-keywords="${escapeHtml((recipe.keywords ?? []).join(" "))}"><a class="recipe-card" href="./workshop/?example=${escapeHtml(recipe.id)}"><div class="recipe-top"><span>${escapeHtml(category)}</span><span class="recipe-level">${escapeHtml(recipe.level)}</span></div><strong>${escapeHtml(recipe.title)}</strong><code class="recipe-regex${longClass}" dir="ltr">${renderColoredRegex(compiled)}</code><p class="recipe-note">${escapeHtml(recipe.note)}</p><div class="recipe-foot"><span class="recipe-example">${escapeHtml(sample)}</span><span class="recipe-go">Open ↗</span></div></a></li>`;
    })
    .join("\n");
}

const VOCAB_ENTRIES = [
  { display: "start", rules: "start", color: "a" },
  { display: "end", rules: "end", color: "a" },
  { display: "line start / line end", rules: "line start\nline end", color: "a" },
  { display: "word boundary", rules: "word boundary", color: "a" },
  { display: '"hello"', rules: '"hello"', color: "1" },
  { display: "digit / 3 digits / digits", rules: "3 digits", color: "2" },
  { display: "between 2 and 4 letters", rules: "between 2 and 4 letters", color: "3" },
  { display: "6 hex digits", rules: "6 hex digits", color: "4" },
  { display: "word character", rules: "word character", color: "5" },
  { display: 'optional "-"', rules: 'optional "-"', color: "6" },
  {
    display: "lazy one or more any character",
    rules: "lazy one or more any character",
    color: "7",
  },
  { display: 'one of: "a", "b", "c"', rules: 'one of: "a", "b", "c"', color: "8" },
  {
    display: 'none of: "a", "e", "i", "o", "u"',
    rules: 'none of: "a", "e", "i", "o", "u"',
    color: "1",
  },
  { display: 'range "a" to "z"', rules: 'range "a" to "z"', color: "2" },
  { display: 'either { "INFO" "WARN" }', rules: 'either {\n"INFO"\n"WARN"\n}', color: "3" },
  { display: 'capture "id" { 4 digits }', rules: 'capture "id" {\n4 digits\n}', color: "4" },
  {
    display: 'same as capture "id"',
    rules: 'capture "id" {\n4 digits\n}\nsame as capture "id"',
    color: "5",
    sliceAfter: "(?<id>\\d{4})",
  },
  { display: 'not followed by { "x" }', rules: 'not followed by {\n"x"\n}', color: "6" },
  { display: 'preceded by { "$" }', rules: 'preceded by {\n"$"\n}', color: "7" },
  { display: 'unicode property "Letter"', rules: 'unicode property "Letter"', color: "8" },
];

function renderVocab() {
  return VOCAB_ENTRIES.map((entry) => {
    const compiled = compile(entry.rules);
    const source = entry.sliceAfter
      ? compiled.source.slice(entry.sliceAfter.length)
      : compiled.source;
    return `            <tr class="vocab-row"><td>${escapeHtml(entry.display)}</td><td data-c="${entry.color}" dir="ltr">${escapeHtml(source)}</td></tr>`;
  }).join("\n");
}

function replaceBlock(html, marker, content) {
  const pattern = new RegExp(
    `(<!-- ${marker}:start -->)\\r?\\n[\\s\\S]*?([ \\t]*<!-- ${marker}:end -->)`,
    "u",
  );
  if (!pattern.test(html)) {
    throw new Error(
      `Missing <!-- ${marker}:start --> / <!-- ${marker}:end --> markers in site/recipes.html`,
    );
  }
  return html.replace(pattern, (_match, start, end) => `${start}\n${content}\n${end}`);
}

const catalogPath = join(root, "site", "recipes.html");
let html = readFileSync(catalogPath, "utf8");
html = html.replace(
  /(All <span class="chip-count">)\d+(<\/span>)/u,
  (_match, before, after) => `${before}${recipes.length}${after}`,
);
html = replaceBlock(html, "recipes", renderRecipes());
html = replaceBlock(html, "vocab", renderVocab());
writeFileSync(catalogPath, html);
const failure = {
  format: "regex-for-humans-tests",
  version: 1,
  rules: 'start\n"INV-"\n5 or more digits\nend',
  flags: "u",
  mode: "full",
  cases: [{ text: "INV-20A7", expected: true }],
};
const homepagePath = join(root, "site", "index.html");
const homepage = readFileSync(homepagePath, "utf8");
const demoLink = createFixtureLink(JSON.stringify(failure), "https://example.test/workshop/");
writeFileSync(
  homepagePath,
  homepage.replace(
    /(id="mismatch-demo" href=")[^"]*/u,
    (_match, prefix) => `${prefix}./workshop/${new URL(demoLink).hash}`,
  ),
);
process.stdout.write(
  `Populated ${recipes.length} recipes and ${VOCAB_ENTRIES.length} vocab rows in ${catalogPath}\n`,
);
