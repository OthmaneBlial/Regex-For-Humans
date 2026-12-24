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
      { start: 0, end: 1, source: "^", meaning: "the start of the text", depth: 0, kind: "place" },
      { start: 1, end: 6, source: String.raw`\d{4}`, meaning: "4 digits", depth: 0, kind: "text" },
      { start: 6, end: 7, source: "$", meaning: "the end of the text", depth: 0, kind: "place" },
    ],
    phrases: [
      {
        start: 0,
        end: 22,
        parts: [
          [0, 1],
          [6, 7],
        ],
      },
      { start: 23, end: 31, parts: [[1, 6]] },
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
    'The whole text must be a digit, 3 times, separated by "-", repeated zero or more times.',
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
    /ASCII that is also a letter/u,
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
    [/^(?:[01]\d|2[0-3])$/, "The whole text must be a number from 00 to 23."],
    [/(?<=\$)\d+/, 'Finds a spot preceded by "$", then one or more digits.'],
    [/"[^"]*"/, "Finds '\"', then zero or more characters other than '\"', then '\"'."],
    [/constructor/, 'Finds "constructor".'],
    [/^$/, "Only empty text matches."],
    [/^#.*$/m, 'Finds a whole line of: "#", then any text on one line (or nothing).'],
  ])
    assert.equal(explain(regex).summary, summary);
});

test("choices that spell out a number range are read as that range", () => {
  const octet = "(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
  for (const [regex, reading] of [
    [
      new RegExp(`^(?:${octet}\\.){3}${octet}$`, "u"),
      '(a number from 0 to 255, then "."), repeated 3 times, then a number from 0 to 255',
    ],
    [/^(0[1-9]|1[0-2])$/u, "a number from 01 to 12"],
    [/^(0|[1-9]\d*)$/u, "a whole number without leading zeros"],
    // A gap, a mix of widths and an empty choice are not ranges.
    [/^(?:1|2|4|1[0-9])$/u, 'either "1", "2", "4" or ("1", then a digit)'],
    [/^(?:0[0-9]|[0-9]|1[0-9])$/u, 'either ("0", then a digit), a digit or ("1", then a digit)'],
    [/^(?:|[0-1]\d)$/u, "either nothing or (a digit from 0 to 1, then a digit)"],
  ])
    assert.equal(explain(regex).summary, `The whole text must be ${reading}.`);
});

test("scoped case flags, exclusions and separated repeats stay in the sentence", (t) => {
  assert.equal(
    explain(/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/u).summary,
    'The whole text must be 1 to 3 digits, 4 times, separated by ".".',
  );
  assert.equal(
    explain(/^[[a-z]&&[^aeiou]]$/v).summary,
    'The whole text must be a lowercase letter (a–z) but not "a", "e", "i", "o" or "u".',
  );
  let scoped;
  try {
    // biome-ignore lint/complexity/useRegexLiterals: Node 22 must parse the test without scoped support.
    scoped = new RegExp("(?i:abc)def", "u");
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    t.skip("This runtime cannot parse scoped regex flags.");
    return;
  }
  assert.equal(explain(scoped).summary, 'Finds "abc" (ignoring case), then "def".');
});

test("a long pattern is shortened instead of being counted", () => {
  const email =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  const { summary } = explain(email);
  assert.match(
    summary,
    /^The whole text must be \(either \(one or more characters other than whitespace or 13 symbols/u,
  );
  assert.doesNotMatch(summary, /explained below/u);
});

test("the same structure is read in every interface language", () => {
  const regex = /^(?<zip>\d{5})(?:-\d{4})?$/u;
  const english = explain(regex);
  for (const [language, summary] of [
    [
      "fr",
      'Le texte entier doit être : 5 chiffres sous le nom "zip", puis éventuellement ("-", puis 4 chiffres).',
    ],
    [
      "es",
      'El texto completo debe ser: 5 dígitos con el nombre "zip", luego opcionalmente ("-", luego 4 dígitos).',
    ],
    ["zh-CN", '整个文本必须是：5 个数字（命名为 "zip"），然后是 可选的 ("-"，然后是 4 个数字)。'],
  ]) {
    const reading = explain(regex, { language });
    assert.equal(reading.summary, summary);
    assert.deepEqual(
      reading.fragments.map(({ source, depth }) => [source, depth]),
      english.fragments.map(({ source, depth }) => [source, depth]),
    );
    assert.ok(reading.fragments.every(({ meaning }) => meaning && !/undefined/u.test(meaning)));
  }
  assert.throws(() => explain(regex, { language: "xx" }), RangeError);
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
