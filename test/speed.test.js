import assert from "node:assert/strict";
import test from "node:test";
import { runJob } from "../bin/run-job.js";
import { open } from "../src/read.js";
import { checkSpeed, compareRegexes, simplify } from "../src/speed.js";
import { unwrap } from "../src/unwrap.js";

const raw = String.raw;

/** @param {string} input */
const simplified = (input) => simplify(unwrap(input), open(input)).fixed;

/** Every text of up to `length` characters. @param {string} alphabet @param {number} length */
function* everyText(alphabet, length) {
  /** @type {string[]} */
  let texts = [""];
  for (let size = 0; size <= length; size++) {
    yield* texts;
    texts = texts.flatMap((text) => [...alphabet].map((character) => text + character));
  }
}

test("a simplified regex finds the same thing in every short text", () => {
  const loops = [
    ["(?:a+)+", "a+"],
    ["(?:a+)*", "a*"],
    ["(a+)+", "(a+)"],
    ["(a+)*", "(a+)?"],
    ["(a{2,})+", "(a{2,})"],
    ["(?:a{2,})*", "(?:a{2,})?"],
    ["(?:a|b|a)*", "[ab]*"],
    ["(a|b)+", "([ab])+"],
    ["(?:.|a)*", ".*"],
    ["(?:a+|b)*", "[ab]*"],
    ["(?:a+|b1)*", "(?:a|b1)*"],
    ["(?:a+b?)*", "(?:a+(?:ba+)*b?)?"],
    ["(?:a+b?)+", "a+(?:ba+)*b?"],
    ["(?:b?a+)*", "(?:b?a+(?:ba+)*)?"],
    ["(?:a+b*)*", "(?:a[ab]*)?"],
    ["a*a+", "a+"],
    ["a+a+", "a{2,}"],
    ["a*(?:a*b)", "a*b"],
    ["[ab]*(?:[ab]*1[ab]*)", "[ab]*1[ab]*"],
  ];
  const texts = [...everyText("ab1", 6)];
  for (const [before, after] of loops)
    for (const [index, [start, end]] of [
      ["", ""],
      ["^", "$"],
      ["", "1"],
      ["b", "a"],
      ["^", "b?1"],
    ].entries()) {
      const input = `/${start}${before}${end}/`;
      const fixed = simplified(input);
      if (index === 0) assert.equal(fixed, after);
      const [left, right] = [new RegExp(start + before + end), new RegExp(fixed)];
      for (const text of texts)
        assert.deepEqual(right.exec(text), left.exec(text), `${input} and /${fixed}/ on ${text}`);
    }
});

test("rewrites that need their neighbours also keep every match and capture", () => {
  const texts = [...everyText("ab1", 7)];
  for (const [before, after] of [
    ["^(a+b?)*$", "^(?:a+b(?=a))*(a+b?)?$"],
    ["(a+b?)+1", "(?:a+b(?=a))*(a+b?)1"],
    ["a+$", "(?<!a)a+$"],
    ["(a+)$", "(?<!a)(a+)$"],
    ["^a+|a+$", "^a+|(?<!a)a+$"],
  ]) {
    assert.equal(simplified(`/${before}/`), after);
    for (const flags of ["", "g"]) {
      const [left, right] = [before, after].map((source) => new RegExp(source, flags));
      for (const text of texts) {
        assert.deepEqual(right.exec(text), left.exec(text), `${before} on ${text}`);
        if (flags) assert.equal(text.replace(right, "<$1>"), text.replace(left, "<$1>"));
        left.lastIndex = right.lastIndex = 0;
      }
    }
  }
});

test("a rewrite that could change a result is not offered", () => {
  for (const input of [
    "/(a+)+\\1/",
    "/(a+b?)*a/",
    "/(?:a+|ab)*/",
    "/(?:a+?)+/",
    "/(a|aa)+/",
    "/a+b$/",
    "/a+$/m",
    "/(a*)*/",
    "/(?:[^a]|a)*/",
  ])
    assert.equal(simplified(input), unwrap(input).pattern, input);
});

test("a slow regex comes with the text that proves it and a tested fix", async () => {
  const report = await checkSpeed(raw`re.compile(r"^(\d+,?)+$")`, {}, runJob);
  assert.equal(report.status, "slow");
  assert.ok((report.text?.length ?? 99) < 60);
  assert.equal(report.part?.source, raw`(\d+,?)+`);
  assert.equal(report.fix?.source, raw`^(?:\d+,(?=\d))*(\d+,?)$`);
  assert.equal(report.fix?.input, raw`re.compile(r"^(?:\d+,(?=\d))*(\d+,?)$")`);
  assert.ok((report.fix?.milliseconds ?? 99) < 50);
  assert.equal(report.fix?.complete, true);
  assert.match(report.messages.join("\n"), /still running after 1 second|busy for/u);
});

test("the regex that stopped Stack Overflow in 2016 is found and fixed", async () => {
  const report = await checkSpeed(raw`/^[\s\u200c]+|[\s\u200c]+$/g`, {}, runJob);
  assert.equal(report.status, "slow");
  assert.equal(report.fix?.source, raw`^[\s\u200c]+|(?<![\s\u200c])[\s\u200c]+$`);
});

test("a fast regex, a linear engine and an unsupported regex are told apart", async () => {
  const status = async (/** @type {string} */ input) =>
    (await checkSpeed(input, {}, runJob)).status;
  assert.equal(await status(raw`/^\d{4}-\d{2}-\d{2}$/`), "ok");
  assert.equal(await status(raw`/^[\w.+-]+@[\w-]+\.[\w.]+$/`), "ok");
  assert.equal(await status("regexp.MustCompile(`(a+)+$`)"), "linear");
  assert.equal(await status(raw`preg_match('/\((?:[^()]++|(?R))*\)/', $x)`), "unknown");
});

test("two regexes are compared on texts that show where they part", async () => {
  const compare = (/** @type {string} */ left, /** @type {string} */ right, options = {}) =>
    compareRegexes(left, right, options, runJob);
  const digits = await compare(raw`/^\d+$/`, raw`re.compile(r"^\d+$")`);
  assert.equal(digits.status, "different");
  // Python's $ also accepts a final line break, and its \d every digit.
  assert.deepEqual(
    digits.differences.map(({ text, left }) => [text, left]).sort(),
    [
      ["1\n", null],
      ["٣", null],
    ].sort(),
  );
  assert.deepEqual((await compare("/^ab?$/", "/^a$/")).differences, [
    { text: "ab", left: { index: 0, value: "ab" }, right: null },
  ]);
  const same = await compare("/^(?:a|b)+$/", "/^[ab]+$/");
  assert.equal(same.status, "same");
  assert.match(same.messages[0], /not a proof/u);
});
