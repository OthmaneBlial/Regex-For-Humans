// Run every famous regex in the engine it was written for and store what it finds.
// node test/engines/record.js          compare with the stored results
// node test/engines/record.js --write  store new results and readings
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { read } from "../../index.js";
import { ENGINES, runEngine } from "./run.js";

const file = new URL("../fixtures/famous-regexes.json", import.meta.url);
const write = process.argv.includes("--write");
/** @type {{id: string, flavor: string, pattern: string, options: string, texts: string[], found?: unknown[], reading?: string}[]} */
const entries = JSON.parse(readFileSync(file, "utf8"));
let changed = 0;
for (const flavor of ["javascript", ...Object.keys(ENGINES)]) {
  const own = entries.filter((entry) => entry.flavor === flavor);
  const cases = own.flatMap(({ pattern, options, texts }) =>
    texts.map((text) => ({ pattern, options, text })),
  );
  /** @type {unknown[]} */
  const results =
    flavor === "javascript"
      ? cases.map(({ pattern, options, text }) => {
          const found = new RegExp(pattern, options.replace("g", "")).exec(text);
          return found && [...found].map((group) => group ?? null);
        })
      : runEngine(/** @type {keyof typeof ENGINES} */ (flavor), cases).map((result) => {
          if ("error" in result) throw new Error(`${flavor}: ${result.error}`);
          return result.groups;
        });
  for (const entry of own) {
    const found = results.splice(0, entry.texts.length);
    if (isDeepStrictEqual(found, entry.found)) continue;
    changed++;
    console.log(`${write ? "stored" : "differs"}: ${entry.id}`);
    entry.found = found;
  }
}
if (write) {
  for (const entry of entries) {
    const flavor = /** @type {import('../../index.js').RegexFlavor} */ (entry.flavor);
    entry.reading = read(slashed(entry), { flavor }).summary;
  }
  writeFileSync(file, `${JSON.stringify(entries, null, 2)}\n`);
} else if (changed) process.exitCode = 1;
console.log(`${entries.length} regexes checked, ${changed} changed.`);

/** @param {{pattern: string, options: string}} entry */
function slashed({ pattern, options }) {
  return options ? `/${pattern.replace(/\\\/|\//gu, "\\/")}/${options}` : pattern;
}
