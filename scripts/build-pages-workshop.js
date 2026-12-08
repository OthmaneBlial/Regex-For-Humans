import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "site", "workshop");
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
cpSync(join(root, "dist"), output, { recursive: true });
const workshopVersion = readFileSync(join(output, "index.html"), "utf8").match(
  /src="\.\/web\/app\.js\?v=([\da-f]{12})"/u,
)?.[1];
if (!workshopVersion) throw new Error("The workshop build must have a versioned app module.");
const appVersion = createHash("sha256")
  .update(workshopVersion)
  .update(readFileSync(join(root, "site", "app.js")))
  .update(readFileSync(join(root, "site", "playground-worker.js")))
  .digest("hex")
  .slice(0, 12);
const stylesheetVersion = createHash("sha256")
  .update(readFileSync(join(root, "site", "styles.css")))
  .digest("hex")
  .slice(0, 12);
const catalogVersion = createHash("sha256")
  .update(readFileSync(join(root, "site", "catalog.js")))
  .digest("hex")
  .slice(0, 12);
const workshopPreview = readFileSync(join(root, "site", "assets", "workshop-preview.png"));
const previewVersion = createHash("sha256").update(workshopPreview).digest("hex").slice(0, 12);
const homepagePath = join(root, "site", "index.html");
const homepage = readFileSync(homepagePath, "utf8");
const appReference = /src="\.\/app\.js(?:\?[^"\s]*)?"/u;
if (!appReference.test(homepage)) throw new Error("The homepage app module reference is missing.");
const stylesheetReference = /href="\.\/styles\.css(?:\?[^"\s]*)?"/u;
if (!stylesheetReference.test(homepage))
  throw new Error("The homepage stylesheet reference is missing.");
const previewReference = /<img src="\.\/assets\/workshop-preview\.png(?:\?[^"\s]*)?"[^>]*>/u;
if (!previewReference.test(homepage))
  throw new Error("The homepage workshop screenshot reference is missing.");
// Preload the compiler's whole import graph, so the reader starts after one round trip.
const preloads = new Set();
function preload(path, search) {
  const url = `./workshop/${path}?v=${search}`;
  if (preloads.has(url)) return;
  preloads.add(url);
  const source = readFileSync(join(output, path), "utf8");
  for (const [, specifier] of source.matchAll(/\bfrom "(\.{1,2}\/[^"?]+)\?v=[^"]+"/gu))
    preload(normalize(join(dirname(path), specifier)), workshopVersion);
}
for (const path of [
  "index.js",
  "src/regex-literal.js",
  "web/copy-pattern.js",
  "web/fixtures.js",
  "web/export-preference.js",
  "web/pattern-report.js",
])
  preload(path, appVersion);
const preloadBlock = /(<!-- modulepreload:start -->)[\s\S]*?(<!-- modulepreload:end -->)/u;
if (!preloadBlock.test(homepage)) throw new Error("The homepage module preload block is missing.");
writeFileSync(
  homepagePath,
  homepage
    .replace(
      preloadBlock,
      `$1\n${[...preloads].map((url) => `  <link rel="modulepreload" href="${url}">\n`).join("")}  $2`,
    )
    .replace(appReference, `src="./app.js?v=${appVersion}"`)
    .replace(stylesheetReference, `href="./styles.css?v=${stylesheetVersion}"`)
    .replace(previewReference, (image) =>
      image
        .replace(/src="[^"]*"/u, `src="./assets/workshop-preview.png?v=${previewVersion}"`)
        .replace(/width="\d+"/u, `width="${workshopPreview.readUInt32BE(16)}"`)
        .replace(/height="\d+"/u, `height="${workshopPreview.readUInt32BE(20)}"`),
    ),
);
const catalogPath = join(root, "site", "recipes.html");
const catalog = readFileSync(catalogPath, "utf8");
writeFileSync(
  catalogPath,
  catalog
    .replace(stylesheetReference, `href="./styles.css?v=${stylesheetVersion}"`)
    .replace(/src="\.\/catalog\.js(?:\?[^"\s]*)?"/u, `src="./catalog.js?v=${catalogVersion}"`),
);
process.stdout.write(`Copied workshop to ${output}\n`);
