import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { compile, read, regexToRules, toRegExp } from "../index.js";
import compatibility from "../playwright.compat.config.js";
import workshop from "../playwright.config.js";
import homepage from "../playwright.site.config.js";
import { open } from "../src/read.js";
import { mend } from "../src/traps.js";

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const recipeGuide = readFileSync(new URL("../docs/RECIPES.md", import.meta.url), "utf8");
const cliGuide = readFileSync(new URL("../docs/CLI.md", import.meta.url), "utf8");
const cli = fileURLToPath(new URL("../bin/regex-for-humans.js", import.meta.url));
const recipes = JSON.parse(
  readFileSync(new URL("./fixtures/product-scenarios.json", import.meta.url), "utf8"),
);

test("the README and security policy point to published npm versions", () => {
  const policy = readFileSync(new URL("../SECURITY.md", import.meta.url), "utf8");
  const packageUrl = "https://www.npmjs.com/package/regex-for-humans";
  assert.ok(readme.includes(`[npm](${packageUrl})`));
  assert.ok(policy.includes(`${packageUrl}?activeTab=versions`));
  assert.match(policy, /latest stable release when available/u);
  assert.match(policy, /Security fixes target `main`/u);
});

test("the recipe guide links every shared recipe exactly once", () => {
  const ids = [
    ...recipeGuide.matchAll(
      /^\| \[[^\]]+\]\(https:\/\/othmaneblial\.github\.io\/Regex-For-Humans\/workshop\/\?example=([a-z0-9-]+)\) \|/gmu,
    ),
  ].map(([, id]) => id);
  assert.deepEqual(ids.sort(), recipes.map(({ id }) => id).sort());
});

test("the CLI guide documents every option shown by --help", () => {
  const help = spawnSync(process.execPath, [cli, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0, help.stderr);
  const options = [...help.stdout.matchAll(/^ {2}(--[a-z-]*)(?=\s)/gmu)].map(
    ([, option]) => option,
  );
  assert.ok(options.length > 0, "CLI help lists its options");
  for (const option of options) {
    assert.ok(cliGuide.includes(`\`${option}\``), `CLI guide omits ${option}`);
  }
});

test("local verification instructions install every configured browser before running the gate", () => {
  const browsers = [
    ...new Set([
      workshop.use.browserName,
      homepage.use.browserName,
      ...compatibility.projects.map(({ use }) => use.browserName),
    ]),
  ].sort();
  for (const file of ["CONTRIBUTING.md", "docs/TESTING.md"]) {
    const content = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    const blocks = [...content.matchAll(/```sh\n([\s\S]*?)\n```/gu)].map(([, code]) => code);
    for (const [command, required] of [
      ["npm run verify", browsers.filter((browser) => browser !== "chromium")],
      ["CI=1 npm run verify", browsers],
    ]) {
      const setup = blocks.find((code) => code.split("\n").includes(command));
      assert.ok(setup, `${file} needs a runnable ${command} example`);
      const install = /^npm exec -- playwright install ([a-z ]+)$/mu.exec(setup);
      assert.ok(install, `${file} needs its browser installation command`);
      assert.ok(install.index < setup.indexOf(command), `${file} installs engines before testing`);
      assert.deepEqual(install[1].split(" ").sort(), required, `${file}: ${command}`);
    }
  }
});

test("individual testing commands mirror the complete local verification gate", () => {
  const guide = readFileSync(new URL("../docs/TESTING.md", import.meta.url), "utf8");
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const block = [...guide.matchAll(/```sh\n([\s\S]*?)\n```/gu)].find(([, code]) =>
    code.startsWith("npm run check\n"),
  );
  assert.ok(block, "Testing guide lists its individual checks");
  assert.deepEqual(block[1].split("\n"), [
    ...scripts.verify.split(" && "),
    "npm pack --dry-run --json",
  ]);
});

test("README reverse-translation example round-trips through the public API", () => {
  const reverse = regexToRules(/^[A-Z]{2}-\d{4}$/u);
  assert.ok(readme.includes("regexToRules(/^[A-Z]{2}-\\d{4}$/u)"));
  assert.equal(reverse.rules, 'start\n2 uppercase letter\n"-"\n4 digit\nend');
  const rebuilt = compile(reverse.rules, { flags: reverse.flags });
  assert.equal(rebuilt.source, "^[A-Z]{2}-\\d{4}$");
});

test("README thousands-separator example finds the expected insertion points", () => {
  const pattern = /\B(?=(\d{3})+(?!\d))/g;
  assert.ok(readme.includes(pattern.toString()));
  assert.equal("1234567".replace(pattern, ","), "1,234,567");
  assert.equal("123".replace(pattern, ","), "123");
});

test("the README address example takes the second address until its dot is escaped", () => {
  const demo = /The pattern `(.+)` looks .+ also lets in `([^`]+)`/u.exec(readme);
  assert.ok(demo);
  const [, source, sample] = demo;
  assert.equal(new RegExp(source).test(sample), true);
  const { reading } = open(source);
  assert.equal(new RegExp(mend(reading)).test(sample), false);
  assert.equal(new RegExp(mend(reading)).test("https://app.example.com"), true);
});

test("the README library example prints what it shows", () => {
  const shown = [
    ...readme.matchAll(
      /^read\(String\.raw`(.+)`(?:, \{ flavor: '(\w+)' \})?\)\.summary;\n\/\/ (.+)$/gmu,
    ),
  ];
  assert.equal(shown.length, 2);
  for (const [, source, flavor, summary] of shown)
    assert.equal(read(source, flavor ? { flavor } : {}).summary, summary);
  assert.equal(toRegExp(compile("start\n3 digits\nend")).test("123"), true);
});

test("README's lead demo and optional shortcut match the compiler", () => {
  const demo =
    /<!-- example:invoice -->\s*```text\r?\n([\s\S]*?)\r?\n```\s*```js\r?\n(\/[^\n]+\/[a-z]*)\r?\n```\s*Matches ([^.]+)\. Rejects ([^.]+)\./u.exec(
      readme,
    );
  assert.ok(demo, "README lead example is present");
  const [, rules, shownLiteral, positiveLine, negativeLine] = demo;
  const shown = /^\/(.*)\/([a-z]+)$/u.exec(shownLiteral);
  assert.ok(shown, "README example uses a JavaScript regex literal");

  const result = compile(rules);
  assert.equal(result.source, shown[1]);
  assert.equal(result.flags, shown[2]);
  const regex = toRegExp(result);
  const examples = (line) => [...line.matchAll(/`([^`]+)`/gu)].map(([, value]) => value);
  const positive = examples(positiveLine);
  const negative = examples(negativeLine);
  assert.equal(positive.length, 2);
  assert.equal(negative.length, 2);
  for (const value of positive) assert.equal(regex.test(value), true, value);
  for (const value of negative) assert.equal(regex.test(value), false, value);

  const edit = /Change `([^`]+)` to `([^`]+)`\. The resulting regex contains `([^`]+)`/u.exec(
    readme,
  );
  assert.ok(edit);
  assert.ok(rules.split("\n").includes(edit[1]));
  const edited = compile(rules.replace(edit[1], edit[2]));
  assert.ok(edited.source.includes(edit[3]));
  assert.deepEqual(
    positive.map((value) => toRegExp(edited).test(value)),
    [false, true],
  );

  const row = readme.split(/\r?\n/u).find((line) => line.includes('`optional "-"`'));
  assert.ok(row, "README optional shortcut is present");
  const shortcut = /^\| `([^`]+)` \| `([^`]+)` \|/u.exec(row);
  assert.ok(shortcut, "README optional shortcut has a rule and regex fragment");
  const optional = compile(shortcut[1]);
  assert.equal(optional.source, shortcut[2]);
  const wholeInput = new RegExp(`^(?:${optional.source})$`, optional.flags);
  assert.equal(wholeInput.test(""), true);
  assert.equal(wholeInput.test("-"), true);
  assert.equal(wholeInput.test("--"), false);
});

test("every row of the README vocabulary table compiles to the regex it shows", () => {
  const table = readme.slice(readme.indexOf("| Say this | Get this |"));
  const rows = [...table.matchAll(/^\| `(.+)` \| `(.+)` \|$/gmu)];
  assert.ok(rows.length >= 8, "README vocabulary table is present");
  // Inline blocks such as `either { "a" "b" }` stand for one rule per line.
  const block = (rule) =>
    rule.replace(/\{ (.+) \}/u, (_, inner) => `{\n${inner.match(/"[^"]*"|\S+/gu).join("\n")}\n}`);
  for (const [, said, got] of rows) {
    if (said.includes("…")) continue;
    const rules = said.split("` · `");
    const sources = got.replaceAll("\\|", "|").split("` · `");
    assert.equal(rules.length, sources.length, said);
    for (const [index, rule] of rules.entries())
      assert.equal(compile(block(rule)).source, sources[index], rule);
  }
});

test("the MCP registry file names this package at this version", () => {
  /** @param {string} name */
  const json = (name) => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8"));
  const [manifest, server] = [json("package.json"), json("server.json")];
  assert.equal(server.name, manifest.mcpName);
  assert.equal(server.version, manifest.version);
  assert.equal(server.packages[0].version, manifest.version);
  assert.ok(server.description.length <= 100, "the registry refuses more than 100 characters");
});
