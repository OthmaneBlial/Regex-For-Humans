import assert from "node:assert/strict";
import test from "node:test";
import { read } from "../index.js";
import { mend } from "../src/traps.js";

const raw = String.raw;

test("patterns are found inside a line of code, with their options", () => {
  for (const [input, flavor, source, flags] of [
    [raw`EMAIL = re.compile(r"\w+@\w+", re.IGNORECASE | re.M)`, "python", raw`\w+@\w+`, "im"],
    [raw`if re.match('^\\d+$', text):`, "python", raw`^\d+$`, ""],
    [raw`preg_match('~^/a/(\d+)$~i', $url, $m)`, "php", raw`^/a/(\d+)$`, "i"],
    [raw`#^/a/(\d+)$#i`, "php", raw`^/a/(\d+)$`, "i"],
    [raw`Pattern.compile("\\bfoo\\b", Pattern.CASE_INSENSITIVE);`, "java", raw`\bfoo\b`, "i"],
    ["var re = regexp.MustCompile(`^[a-z]+\\[(\\d+)\\]$`)", "go", raw`^[a-z]+\[(\d+)\]$`, ""],
    [raw`new Regex(@"^""(\d+)""$", RegexOptions.Multiline)`, "csharp", raw`^"(\d+)"$`, "m"],
    [raw`%r{\Ahttps?://}i`, "ruby", raw`\Ahttps?://`, "i"],
    [raw`Regex::new(r#"^"(\w+)"$"#).unwrap()`, "rust", raw`^"(\w+)"$`, ""],
    [raw`const re = new RegExp("\\d+", "gi");`, "javascript", raw`\d+`, "gi"],
    [raw`const re = /a\/b[/]c/gu;`, "javascript", raw`a\/b[/]c`, "gu"],
    [raw`"\\d{4}-\\d{2}"`, "javascript", raw`\d{4}-\d{2}`, ""],
  ]) {
    const reading = read(input);
    assert.deepEqual([reading.flavor, reading.source, reading.flags], [flavor, source, flags]);
    if (input.includes(source) && !input.includes(raw`\\`))
      assert.equal(input.slice(reading.offset, reading.offset + source.length), source);
  }
});

test("the engine is guessed from syntax only it accepts, and can be changed", () => {
  for (const [input, flavor] of [
    ["(?P<year>[0-9]{4})", "python"],
    [raw`\A[[:alpha:]]++\z`, "php"],
    [raw`\A\h{8}\z`, "ruby"],
    ["[a-z-[aeiou]]+", "csharp"],
    [raw`[\p{Alpha}&&[^aeiou]]`, "java"],
    [raw`\b{start}\w+`, "rust"],
    [raw`\((?:[^()]++|(?R))*\)`, "php"],
    [raw`^\d+$`, "javascript"],
  ]) {
    const reading = read(input);
    assert.equal(reading.flavor, flavor, input);
    assert.equal(reading.detected, flavor === "javascript" ? "default" : "syntax");
  }
  const chosen = read(raw`^\d+$`, { flavor: "ruby" });
  assert.equal(chosen.detected, "chosen");
  assert.match(chosen.summary, /line/u);
  assert.throws(() => read("a", { flavor: /** @type {any} */ ("perl6") }), RangeError);
});

test("differences between engines are said out loud", () => {
  const codes = (/** @type {string} */ input, /** @type {any} */ flavor) =>
    read(input, { flavor }).notes.map(({ code }) => code);
  assert.deepEqual(codes("^a$", "python"), ["dollarNewline", "translated"]);
  assert.deepEqual(codes("^a$", "go"), ["translated"]);
  assert.deepEqual(codes(raw`\d`, "rust"), ["unicodeDigits", "translated"]);
  assert.deepEqual(codes("(?<=a)b", "go"), ["notSupported", "translated"]);
  assert.deepEqual(codes("(?<=a+)b", "python"), ["lookbehindFixed", "translated"]);
  assert.deepEqual(codes("(?R)?", "php"), ["untestable"]);
  assert.equal(read("(?R)?", { flavor: "php" }).javascript, null);
  assert.equal(read("(?<=a)b", { flavor: "go" }).notes[0].message, "Go does not support (?<=.");
});

test("inline options are read where they apply", () => {
  const { summary, fragments } = read("(?i:abc)def(?s).", { flavor: "java" });
  assert.equal(
    summary,
    'Finds "abc" (ignoring case), then "def", then any character, even a line break.',
  );
  assert.ok(
    fragments.some(
      ({ source, meaning }) => source === "(?s)" && meaning === "the dot also matches line breaks",
    ),
  );
  const verbose = read("(?x) a # one\n b", { flavor: "python" });
  assert.equal(verbose.summary, 'Finds "ab".');
  assert.ok(verbose.fragments.some(({ source }) => source === "# one"));
});

test("a pattern no engine accepts says what is wrong and where", () => {
  for (const [input, message, index] of [
    ["(abc", /not closed/u, 0],
    ["a)b", /closing parenthesis/u, 1],
    ["[a-", /not closed/u, 0],
    ["a**", /repetition/u, 2],
    [raw`(?<a>x)\k<b>`, /no group named "b"/u, 7],
  ])
    assert.throws(
      () => read(/** @type {string} */ (input)),
      (/** @type {any} */ error) => {
        assert.match(error.message, /** @type {RegExp} */ (message));
        assert.equal(error.index, index);
        return true;
      },
    );
  assert.throws(() => read("  "), /Paste a regex first/u);
  assert.throws(() => read("const re = new RegExp(source);"), /not written in this code/u);
});

test("classic mistakes are named, located and mended", () => {
  const mended = (input) => {
    const reading = read(input);
    return [
      reading.notes.filter(({ start }) => start !== undefined).map(({ code }) => code),
      mend(reading),
    ];
  };
  assert.deepEqual(mended(raw`^https://app.example\.com$`), [
    ["wildDot"],
    raw`^https://app\.example\.com$`,
  ]);
  assert.deepEqual(mended(raw`re.match(r"^\d{1,3}.\d{1,3}$", ip)`), [
    ["wildDot"],
    raw`^\d{1,3}\.\d{1,3}$`,
  ]);
  assert.deepEqual(mended("/^cat|dog|bird$/i"), [["looseChoice"], "^(?:cat|dog|bird)$"]);
  assert.deepEqual(mended("/^[A-z]+$/"), [["wideRange"], "^[A-Za-z]+$"]);
  assert.deepEqual(mended("/^[1-31]$/"), [["digitRange"], null]);
  assert.deepEqual(mended(raw`/\.[com|org]$/`), [["wordsInClass"], raw`\.(?:com|org)$`]);
  for (const fine of [raw`/^\s+|\s+$/g`, "/h.t/", "/<.+>/", raw`/^\d+\.\d{2}$/`, "/[a-z.]/"])
    assert.deepEqual(mended(fine), [[], null], fine);
  for (const language of ["en", "fr", "es", "zh-CN"])
    assert.match(read("/[A-z]/", { language }).notes[0].message, /A-Za-z/u);
});
