// The catalogue of tested recipes and the table of rule words.
import { compile } from "../../index.js";
import { colorKeys } from "../../web/rosetta.js";
import { escapeHtml } from "../reader-markup.js";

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
  "ipv4-octet": "ids",
  "digit-without-whitespace": "ids text",
  "four-digit-pin": "ids",
  "us-zip-code": "ids",
  "plain-decimal-number": "text",
  "unquoted-csv-row": "text captures",
  "key-value-assignment": "text captures",
  "collapse-horizontal-whitespace": "text",
  "thousands-separator": "text",
  "checked-markdown-task": "text captures",
  "non-ascii-character": "text",
  "error-log-lines": "text",
  "json-string-literal": "text",
  "unicode-hashtag": "text captures",
  "issue-ticket-key": "ids captures",
  "camel-case-split": "text",
  "simple-markdown-link": "text captures",
  "normalize-line-endings": "text",
};

const VOCAB_ENTRIES = [
  { display: "start", rules: "start" },
  { display: "end", rules: "end" },
  { display: "line start / line end", rules: "line start\nline end" },
  { display: "word boundary", rules: "word boundary" },
  { display: '"hello"', rules: '"hello"' },
  { display: "digit / 3 digits / digits", rules: "3 digits" },
  { display: "between 2 and 4 letters", rules: "between 2 and 4 letters" },
  { display: "6 hex digits", rules: "6 hex digits" },
  { display: "word character", rules: "word character" },
  { display: 'optional "-"', rules: 'optional "-"' },
  {
    display: "lazy one or more any character",
    rules: "lazy one or more any character",
  },
  { display: 'one of: "a", "b", "c"', rules: 'one of: "a", "b", "c"' },
  {
    display: 'none of: "a", "e", "i", "o", "u"',
    rules: 'none of: "a", "e", "i", "o", "u"',
  },
  { display: 'range "a" to "z"', rules: 'range "a" to "z"' },
  { display: 'either { "INFO" "WARN" }', rules: 'either {\n"INFO"\n"WARN"\n}' },
  { display: 'capture "id" { 4 digits }', rules: 'capture "id" {\n4 digits\n}' },
  {
    display: 'same as capture "id"',
    rules: 'capture "id" {\n4 digits\n}\nsame as capture "id"',
    sliceAfter: "(?<id>\\d{4})",
  },
  { display: 'not followed by { "x" }', rules: 'not followed by {\n"x"\n}' },
  { display: 'preceded by { "$" }', rules: 'preceded by {\n"$"\n}' },
  { display: 'unicode property "Letter"', rules: 'unicode property "Letter"' },
];

const FILTERS = [
  ["", "All"],
  ["ids", "IDs and codes"],
  ["dates", "Dates, times, versions"],
  ["text", "Text, files, web"],
  ["captures", "Captures and logs"],
];

function word({ display, rules, sliceAfter = "" }) {
  const compiled = compile(rules);
  const colors = colorKeys(compiled.segments);
  let cut = sliceAfter.length;
  const regex = compiled.segments
    .map(({ source }, index) => {
      const part = source.slice(cut);
      cut = Math.max(0, cut - source.length);
      return part ? `<span data-c="${colors[index]}">${escapeHtml(part)}</span>` : "";
    })
    .join("");
  return `<tr><th scope="row"><code>${escapeHtml(display)}</code></th><td><code dir="ltr">${regex}</code></td></tr>`;
}

/** @param {{recipes: any[], row: (item: any) => string, guides: any[], literal: (source: string, flags: string) => string}} data */
export function catalog({ recipes, row, guides, literal }) {
  const items = recipes.map(
    ({ id, title, rules, flags, source, keywords = [], positive, note }) => {
      const compiled = compile(rules, { flags });
      if (compiled.source !== source) throw new Error(`Compiled source mismatch for recipe ${id}`);
      if (!GROUPS[id]) throw new Error(`Missing filter group for recipe ${id}`);
      const guide = guides.find(({ scenario }) => scenario === id);
      return row({
        input: literal(compiled.source, compiled.flags),
        title,
        yes: positive.slice(0, 1),
      })
        .replace(
          "<li>",
          `<li id="${id}" data-group="${GROUPS[id]}" data-keywords="${escapeHtml(keywords.join(" "))}">`,
        )
        .replace(/(<a class="example" href=")[^"]*/u, `$1~/workshop/?example=${id}`)
        .replace(
          /<p class="tries">[\s\S]*<\/li>$/u,
          `<p class="note">${escapeHtml(note)}${guide ? ` <a href="~/regex/${guide.slug}/">Read more</a>` : ""}</p></li>`,
        );
    },
  );
  return {
    route: "recipes.html",
    title: `${recipes.length} regex recipes, explained and tested`,
    description:
      "Tested regexes for emails, dates, URLs, IDs, logs and more. Each one opens with its plain-English rules and the texts that it takes and refuses.",
    body: `    <div class="opening small"><h1>Regex recipes</h1><p>Choose one to open it in the workshop with its rules and its tests.</p></div>
    <section class="catalog" id="recipes" aria-label="Recipes">
      <div class="catalog-search"><label for="catalog-search">Search recipes</label><input id="catalog-search" type="search" autocomplete="off" disabled><p id="catalog-results" role="status"></p></div>
      <fieldset class="recipe-filter"><legend>Show</legend>${FILTERS.map(([group, name]) => `<button type="button" class="chip" data-group="${group}" aria-pressed="${!group}" disabled>${name}</button>`).join("")}</fieldset>
      <ol class="example-list" id="recipe-list">${items.join("\n")}</ol>
    </section>
    <section class="split" id="language" aria-labelledby="language-title">
      <div class="section-title"><h2 id="language-title">The words of a rule</h2><p>Each word maps to one piece of regex. An unknown word gives an error with its line and a hint. The words stay in English in every interface language.</p><p><a class="button" href="~/workshop/web/language.html">Read the rule guide</a></p></div>
      <table class="vocab"><thead><tr><th scope="col">Rule</th><th scope="col">Regex</th></tr></thead><tbody>${VOCAB_ENTRIES.map(word).join("")}</tbody></table>
    </section>`,
  };
}
