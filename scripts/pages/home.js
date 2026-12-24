// The homepage: a real reading first, then the film, known regexes, rules and installation.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { compile, explain, toRegExp } from "../../index.js";
import { colorKeys } from "../../web/rosetta.js";
import { escapeHtml, readerMarkup } from "../reader-markup.js";
import { base, repository } from "../site-shell.js";

const root = new URL("../../", import.meta.url);
const raw = String.raw;

export const EXAMPLE = {
  input: raw`^https://app.example\.com$`,
  sample: "https://app-example.com",
};

const FAMOUS = [
  ["stackoverflow-2016", "It stopped Stack Overflow for 34 minutes in 2016"],
  ["trim", "Trim a text"],
  ["ipv4", "Check an IPv4 address"],
  ["youtube", "Find a YouTube video id"],
  ["go-github-token", "Spot a GitHub token in code"],
  ["email-html", "The email check of every browser"],
];

/** One rule per line, colored like the regex it compiles to. */
function rulesTable(rules) {
  const compiled = compile(rules);
  const colors = colorKeys(compiled.segments);
  const code = (value, color) =>
    `<code dir="ltr"><span data-c="${color}">${escapeHtml(value)}</span></code>`;
  const body = compiled.segments
    .map(
      ({ source, text }, index) =>
        `<tr><td>${code(text, colors[index])}</td><td>${code(source, colors[index])}</td></tr>`,
    )
    .join("");
  const regex = toRegExp(compiled);
  return `<div><table class="rules-table"><thead><tr><th scope="col">Rule</th><th scope="col">Regex</th></tr></thead><tbody>${body}</tbody></table>
      <p class="rules-result"><code dir="ltr">${escapeHtml(regex)}</code> <span>${escapeHtml(explain(regex).summary)}</span></p></div>`;
}

function terminal(...args) {
  const output = execFileSync(process.execPath, ["bin/regex-for-humans.js", ...args], {
    cwd: fileURLToPath(root),
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
  });
  return escapeHtml(output.trimEnd());
}

const copy = (text, id) =>
  `<div class="command"><code id="${id}" dir="ltr">${escapeHtml(text)}</code><button type="button" data-copy="${id}" disabled>Copy</button></div>`;

const install = () => `<dl class="places">
        <div><dt>Claude Code, Codex, Cursor</dt><dd>
          <p>Your coding agent reads a regex, tests it on texts and compares two versions before it touches your code. The server runs on your machine.</p>
          ${copy("claude mcp add regex -- npx -y regex-for-humans --mcp", "install-claude")}
          ${copy("codex mcp add regex -- npx -y regex-for-humans --mcp", "install-codex")}
          <p><a href="${repository}/blob/main/docs/MCP.md">Set up Cursor and other clients</a></p>
        </dd></div>
        <div><dt>Terminal</dt><dd>
          ${copy(`npx regex-for-humans '${EXAMPLE.input}' '${EXAMPLE.sample}'`, "install-cli")}
          <pre dir="ltr" tabindex="0"><code>${terminal(EXAMPLE.input, EXAMPLE.sample)}</code></pre>
        </dd></div>
        <div><dt>VS Code</dt><dd>
          <p>Hover a regex in eleven languages to read it. A regex that some text can freeze is underlined, with a tested replacement.</p>
          <p><a href="${repository}/tree/main/editors/vscode#readme">Install the extension</a></p>
        </dd></div>
        <div><dt>Pull requests</dt><dd>
          <p>A GitHub Action explains each changed regex and shows the texts it treats differently now.</p>
          <p><a href="${repository}/blob/main/docs/PULL_REQUESTS.md">Add the action</a></p>
        </dd></div>
        <div><dt>Your code</dt><dd>
          ${copy("npm install regex-for-humans", "install-npm")}
          <pre dir="ltr" tabindex="0"><code>import { read } from "regex-for-humans";

read(String.raw\`${escapeHtml(EXAMPLE.input)}\`).summary;
// ${escapeHtml(explain(new RegExp(EXAMPLE.input)).summary)}</code></pre>
        </dd></div>
      </dl>`;

const film = existsSync(new URL("site/assets/film.mp4", root))
  ? `<section class="film" id="film" aria-labelledby="film-title">
      <div class="film-words">
        <h2 id="film-title">One dot, one stranger inside</h2>
        <p>An allow-list, a regex nobody could read, and the character that let another site in. The film shows the bug, then the fix.</p>
      </div>
      <video controls preload="none" playsinline poster="~/assets/film-poster.jpg" width="1920" height="1080"><source src="~/assets/film.mp4" type="video/mp4"><track kind="captions" src="~/assets/film.vtt" srclang="en" label="English" default></video>
    </section>`
  : "";

export const home = async (example) => ({
  route: "",
  title: "Regex explainer: paste a regex, read it in plain English",
  description:
    "Paste a regex from JavaScript, Python, PHP, Go, Java, C#, Ruby or Rust. Read what it says, see what it matches, and find the mistake or the text that makes it hang. Free and open source.",
  data: [
    {
      "@type": "SoftwareApplication",
      name: "Regex For Humans",
      url: base,
      description:
        "Reads a regex from JavaScript, Python, PHP, Go, Java, C#, Ruby or Rust in plain words, tests it and finds slow or wrong patterns.",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      license: "https://opensource.org/license/mit",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@type": "Person", name: "Othmane Blial", url: "https://github.com/OthmaneBlial" },
      sameAs: [repository, "https://www.npmjs.com/package/regex-for-humans"],
    },
  ],
  body: `    <div class="opening">
      <h1>Paste a regex. Read what it says</h1>
      <p>JavaScript, Python, PHP, Go, Java, C#, Ruby and Rust. Your regex stays on this page.</p>
    </div>
    ${await readerMarkup(EXAMPLE)}
    <noscript><p class="noscript">Reading your own regex needs JavaScript. The example above and the <a href="~/recipes.html">recipes</a> work without it.</p></noscript>
    ${film}
    <section id="examples" aria-labelledby="famous-title">
      <div class="section-title">
        <h2 id="famous-title">Regexes you have pasted without reading</h2>
        <p>Choose one to open it in the reader.</p>
      </div>
      <ol class="example-list">${FAMOUS.map(([id, title]) => example({ id, title })).join("\n")}</ol>
    </section>
    <section class="split" aria-labelledby="write-title">
      <div class="section-title">
        <h2 id="write-title">Or write the rules and get the regex</h2>
        <p>Short English rules compile to a regex, always the same one. Change a rule in the workshop and the pattern follows.</p>
        <p><a class="button" href="~/workshop/?example=invoice-number">Write rules in the workshop</a></p>
      </div>
      ${rulesTable('start\n"INV-"\nbetween 2 and 6 digits\nend')}
    </section>
    <section class="split" id="install" aria-labelledby="install-title">
      <div class="section-title">
        <h2 id="install-title">Use it where the regex is</h2>
        <p>One reader everywhere. It has no dependency, no account and no network call.</p>
      </div>
      ${install()}
    </section>`,
});
