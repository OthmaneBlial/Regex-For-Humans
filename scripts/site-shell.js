// The frame shared by every page of the site: head, header, footer.
import { escapeHtml } from "./reader-markup.js";

export const base = "https://othmaneblial.github.io/Regex-For-Humans/";
export const repository = "https://github.com/OthmaneBlial/Regex-For-Humans";

export const MARK = `<svg viewBox="0 0 32 32" aria-hidden="true"><path class="mark-wall" d="M0 0h6v32H0z"/><path fill="#5aa5ff" d="M6 0h11v32H6z"/><path fill="#ffd21f" d="M17 0h5v32h-5z"/><path fill="#ff7557" d="M22 0h10v32H22z"/></svg>`;

const languages = [
  ["en", "English", "README.md"],
  ["zh-CN", "简体中文"],
  ["es", "Español"],
  ["fr", "Français"],
  ["pt-BR", "Português"],
  ["ja", "日本語"],
  ["de", "Deutsch"],
  ["hi", "हिन्दी"],
  ["ar", "العربية"],
  ["ur", "اردو"],
];

const columns = [
  [
    "Look up",
    [
      ["cheat-sheet/", "Regex cheat sheet"],
      ["cheat-sheet/python/", "Python cheat sheet"],
      ["recipes.html", "Regex recipes"],
      ["syntax/metacharacters/", "Metacharacters"],
      ["syntax/dot/", "Wildcard"],
      ["syntax/lookahead/", "Lookahead"],
    ],
  ],
  [
    "By language",
    ["Python", "JavaScript", "Java", "C#", "PHP", "Go", "Ruby", "Rust"].map((name) => [
      `${name === "C#" ? "csharp" : name.toLowerCase()}-regex-tester/`,
      name,
    ]),
  ],
  [
    "Tools",
    [
      ["workshop/", "Workshop"],
      ["regex-to-english/", "Regex to English"],
      ["regex-visualizer/", "Regex visualizer"],
      ["redos-checker/", "ReDoS checker"],
      ["regex101-alternative/", "Compared with regex101"],
    ],
  ],
  [
    "Project",
    [
      [repository, "Source on GitHub"],
      ["https://www.npmjs.com/package/regex-for-humans", "npm package"],
      [`${repository}/blob/main/docs/MCP.md`, "MCP server"],
      [`${repository}/blob/main/docs/CLI.md`, "Command line"],
      [`${repository}/issues/new/choose`, "Report a wrong reading"],
    ],
  ],
];

/**
 * @param {{route: string, title: string, description: string, body: string, styles?: string[], scripts?: string[], data?: object[], image?: string}} page
 * `route` is the address below the site root; links in `body` are written from the root with `~/`.
 */
export function shell({
  route,
  title,
  description,
  body,
  scripts = ["workshop/web/page.js"],
  data = [],
}) {
  const depth = route.split("/").length - 1;
  const root = depth ? "../".repeat(depth) : "./";
  const image = `${base}assets/social-card.png`;
  const link = ([to, name]) =>
    `<li><a href="${to.startsWith("https:") ? to : `~/${to}`}">${escapeHtml(name)}</a></li>`;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${base}${route}">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#15161a" media="(prefers-color-scheme: dark)">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Regex For Humans">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${base}${route}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="A regex in color fields above the text that it matches. The dot took a dash.">
  <meta name="twitter:card" content="summary_large_image">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'">
  <link rel="icon" type="image/svg+xml" href="~/favicon.svg">
  <link rel="preload" href="~/workshop/web/assets/recursive-latin-var.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="~/workshop/web/base.css">
  <link rel="stylesheet" href="~/workshop/web/site.css">
  <!--preload-->
  <script src="~/theme.js"></script>
  ${scripts.map((path) => `<script type="module" src="~/${path}"></script>`).join("\n  ")}
  ${data.map((item) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...item }).replaceAll("<", "\\u003c")}</script>`).join("\n  ")}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <a class="wordmark" href="~/" aria-label="Regex For Humans, home">${MARK}<span><b>Regex</b> For Humans</span></a>
    <nav class="site-nav" aria-label="Main">
      <a href="~/workshop/">Workshop</a>
      <a href="~/recipes.html">Recipes</a>
      <a href="~/cheat-sheet/">Cheat sheet</a>
      <a href="~/#install">Install</a>
      <a href="${repository}">GitHub</a>
    </nav>
    <button type="button" class="theme-toggle" id="theme-toggle" aria-label="Switch to dark theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18z"/><circle cx="12" cy="12" r="9"/></svg></button>
  </header>
  <main id="main">
${body}
  </main>
  <footer class="site-footer">
    <nav aria-label="More pages">
      ${columns.map(([name, links]) => `<div><h2>${name}</h2><ul>${links.map(link).join("")}</ul></div>`).join("\n      ")}
    </nav>
    <p>MIT licensed. No AI at runtime, no tracking. Your regex stays in your browser.</p>
    <p class="readmes">README in ${languages
      .map(
        ([code, name, file = `docs/i18n/README.${code}.md`]) =>
          `<a lang="${code}" href="${repository}/blob/main/${file}">${name}</a>`,
      )
      .join(" ")}</p>
  </footer>
</body>
</html>
`;
  return html
    .replaceAll('"~/"', `"${root}"`)
    .replaceAll('"~/', `"${root}`)
    .replace(route ? `<a href="${root}${route}">` : "\0", (tag) =>
      tag.replace(">", ' aria-current="page">'),
    );
}
