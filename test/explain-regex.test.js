import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { explain, regexToRules } from "../index.js";
import { LIMITS } from "../src/limits.js";
import { parseRegexLiteral } from "../src/regex-literal.js";

test("the summary and fragment locations refer to the unmodified native pattern", () => {
  const regex = runInNewContext(String.raw`/^\d{4}$/`);
  regex.lastIndex = 5;
  assert.deepEqual(explain(regex), {
    source: String.raw`^\d{4}$`,
    flags: "",
    summary: "The whole text must be 4 digits.",
    fragments: [
      { start: 0, end: 1, source: "^", meaning: "the start of the text", depth: 0 },
      { start: 1, end: 6, source: String.raw`\d{4}`, meaning: "4 digits", depth: 0 },
      { start: 6, end: 7, source: "$", meaning: "the end of the text", depth: 0 },
    ],
  });
  assert.equal(regex.lastIndex, 5);
});

test("short readings describe the contents and repeat count of small consuming groups", () => {
  const slug = /^[a-z]+(?:-[a-z]+)*$/;
  const reading = explain(slug);
  assert.equal(
    reading.summary,
    'The whole text must be one or more lowercase letters (a–z), then ("-", then one or more lowercase letters (a–z)), repeated zero or more times.',
  );
  assert.deepEqual(
    reading.fragments.map(({ source }) => source),
    ["^", "[a-z]+", "(?:", "-", "[a-z]+", ")*", "$"],
  );
  assert.equal(
    explain(/^(?<separator>-\d{2}){2,3}?$/u).summary,
    'The whole text must be ("-", then 2 digits) as "separator", repeated 2 to 3 times, as few as possible.',
  );
  assert.equal(
    explain(/^(?:red|blue)+$/u).summary,
    'The whole text must be (either "red" or "blue"), repeated one or more times.',
  );
  assert.equal(
    explain(/^(?:\d-\d-\d)*$/u).summary,
    'The whole text must be (a digit, then "-", then a digit, then "-", then a digit), repeated zero or more times.',
  );
});

test("short readings honor flags inside a small group", (t) => {
  let scoped;
  try {
    // biome-ignore lint/complexity/useRegexLiterals: Node 22 must parse the test without scoped support.
    scoped = new RegExp("^(?s:.)+$", "u");
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    t.skip("This runtime cannot parse scoped regex flags.");
    return;
  }
  assert.equal(scoped.test("\n"), true);
  assert.equal(
    explain(scoped).summary,
    "The whole text must be any character, even a line break, repeated one or more times.",
  );
});

test("reading is independent of editable rules", () => {
  for (const [source, flags, expected] of [
    [String.raw`^\141\11$`, "", '"a\\t"'],
    [String.raw`^\1(a)$`, "u", "the same text as group 1"],
    ["a[]", "u", "an empty class that never matches"],
    ["a^b", "u", "the start of the text"],
    ["a{1001}", "u", "1001 times"],
    [String.raw`\u{2}`, "", '"u" 2 times'],
  ]) {
    const original = new RegExp(source, flags);
    assert.throws(() => regexToRules(original));
    const reading = explain(original);
    assert.ok(
      reading.fragments.some(({ meaning }) => meaning.includes(expected)),
      original,
    );
    assert.equal(reading.fragments.map(({ source: fragment }) => fragment).join(""), source);
    assert.equal(reading.flags, flags);
  }
});

test("the compiler's extra scalar wrapper remains readable at maximum group depth", () => {
  const { groupDepth } = LIMITS;
  const source = `(?<prefix>A)${"(".repeat(groupDepth)}(?:\\1)${")".repeat(groupDepth)}`;
  const regex = new RegExp(source, "du");
  assert.equal(
    explain(regex)
      .fragments.map((fragment) => fragment.source)
      .join(""),
    source,
  );
  assert.match(regexToRules(regex).rules, /same as capture 1/u);
});

test("captures, alternatives, legacy units and Unicode classes get distinct readings", () => {
  const legacy = explain(/^(?<name>😀+|\w)\k<name>$/i);
  assert.ok(legacy.fragments.some(({ source, meaning }) => source === "|" && meaning === "or"));
  assert.ok(legacy.fragments.some(({ meaning }) => meaning === 'capture as "name":'));
  assert.ok(legacy.fragments.some(({ source }) => source === "\ude00+"));
  assert.ok(legacy.fragments.some(({ meaning }) => meaning.startsWith("a word character")));
  assert.equal(explain(/😀+/u).fragments[0].source, "😀+");
  assert.match(
    explain(/^[\p{ASCII}&&\p{Letter}]$/v).fragments[1].meaning,
    /intersection.*ASCII.*letter/u,
  );
  assert.match(explain(/^.$/s).fragments[1].meaning, /any character, even a line break/u);
});

test("summaries read as one unambiguous English sentence", () => {
  for (const [regex, summary] of [
    [
      /^foo|bar$/i,
      'Finds either "foo" at the start of the text or "bar" at the end of the text, ignoring case.',
    ],
    [
      /^(?=.*[a-z])(?=.*\d).{8,}$/,
      "The whole text must be 8 or more characters (no line breaks); it must contain a lowercase letter (a–z) and a digit.",
    ],
    [
      /^(?!.*\.\.)\w+$/,
      'The whole text must be one or more word characters (a–z, A–Z, 0–9 or _); it must not contain "..".',
    ],
    [
      /^(?:[01]\d|2[0-3])$/,
      'The whole text must be either ("0" or "1", then a digit) or ("2", then a digit from 0 to 3).',
    ],
    [/(?<=\$)\d+/, 'Finds a spot preceded by "$", then one or more digits.'],
    [/"[^"]*"/, "Finds '\"', then zero or more characters other than '\"', then '\"'."],
    [/constructor/, 'Finds "constructor".'],
    [/^$/, "Only empty text matches."],
    [/^#.*$/m, 'Finds a whole line of: "#", then any text on one line (or nothing).'],
  ])
    assert.equal(explain(regex).summary, summary);
});

test("fragments report how deeply they are nested", () => {
  assert.deepEqual(
    explain(/a(?:b(?=c))+/).fragments.map(({ source, depth }) => [source, depth]),
    [
      ["a", 0],
      ["(?:", 0],
      ["b", 1],
      ["(?=", 1],
      ["c", 2],
      [")", 1],
      [")+", 0],
    ],
  );
});

test("the readings at the top of the README are the real ones", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const block = /<!-- readings -->\n([\s\S]*?)\n\n/u.exec(readme)?.[1] ?? "";
  const readings = [...block.matchAll(/^\| `(.+)` \| (.+) \|$/gmu)].map(([, literal, summary]) => [
    literal.replaceAll("\\|", "|"),
    summary,
  ]);
  assert.equal(readings.length, 4);
  for (const [literal, summary] of readings)
    assert.equal(explain(parseRegexLiteral(literal)).summary, summary);
});
