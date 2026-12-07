import assert from "node:assert/strict";
import test from "node:test";
import {
  parseRegexClipboard,
  parseRegexLiteral,
  REGEX_LITERAL_INPUT_LIMIT,
  validateRegexLiteralLength,
} from "../src/regex-literal.js";

test("regex literal parsing respects escaped slashes, classes and outer whitespace", () => {
  for (const [literal, source, sample] of [
    [String.raw`/^a\/b$/u`, String.raw`^a\/b$`, "a/b"],
    ["/^[a/]{2}$/u", "^[a/]{2}$", "a/"],
    [String.raw`/^[\]\/\\]{2}$/u`, String.raw`^[\]\/\\]{2}$`, "]\\"],
    [String.raw`/^\[\/\]$/u`, String.raw`^\[\/\]$`, "[/]"],
    ["\n \ufeff/^😀$/u\r\n", "^😀$", "😀"],
    ["//u", "(?:)", ""],
  ]) {
    const regex = parseRegexLiteral(literal);
    assert.equal(regex.source, source, literal);
    assert.equal(regex.flags, "u", literal);
    assert.equal(regex.test(sample), true, literal);
  }
});

test("regex literal parsing leaves native flag support to the reverse translator", () => {
  for (const flags of [
    "",
    "u",
    "iu",
    "su",
    "isu",
    "mu",
    "imu",
    "msu",
    "imsu",
    "gu",
    "yu",
    "du",
    "v",
  ]) {
    const regex = parseRegexLiteral(`/a/${flags}`);
    assert.equal(regex.source, "a");
    assert.equal(regex.flags, new RegExp("a", flags).flags);
  }
});

test("regex literal parsing rejects incomplete delimiters, invalid flags and native syntax", () => {
  for (const [input, message] of [
    ["a", "Paste a slash-delimited JavaScript regex literal, such as `/\\d+/u`."],
    ["", "Paste a slash-delimited JavaScript regex literal, such as `/\\d+/u`."],
    ["/a", "Add the closing `/` and any regex flags."],
    ["/[a/u", "Add the closing `/` and any regex flags."],
    [String.raw`/a\/u`, "Add the closing `/` and any regex flags."],
    ["/a/ u", "Put only JavaScript regex flags after the closing `/`."],
    ["/a/z", "Put only JavaScript regex flags after the closing `/`."],
    ["/a/b/u", "Put only JavaScript regex flags after the closing `/`."],
    ["/a/uu", "That is not a valid JavaScript regex literal."],
    ["/a/uv", "That is not a valid JavaScript regex literal."],
    ["/(/u", "That is not a valid JavaScript regex literal."],
  ])
    assert.throws(() => parseRegexLiteral(input), { name: "Error", message }, input);
});

test("regex literal parsing rejects raw JavaScript line breaks even after an escape", () => {
  for (const separator of ["\n", "\r", "\u2028", "\u2029"]) {
    for (const prefix of ["a", "a\\"]) {
      assert.throws(() => parseRegexLiteral(`/${prefix}${separator}b/u`), {
        name: "Error",
        message: "Escape line breaks inside a regex literal, such as `\\n`.",
      });
    }
  }
});

test("regex literal input budgets apply before native construction and support streamed input", () => {
  const literal = `/${"a".repeat(REGEX_LITERAL_INPUT_LIMIT - 3)}/u`;
  assert.equal(literal.length, REGEX_LITERAL_INPUT_LIMIT);
  assert.doesNotThrow(() => validateRegexLiteralLength(literal));
  assert.equal(parseRegexLiteral(literal).source.length, literal.length - 3);
  const expected = {
    name: "Error",
    message:
      "Regex input cannot exceed 16392 UTF-16 code units, including delimiters, flags and outer whitespace.",
  };
  assert.throws(() => parseRegexLiteral(literal.replace("/u", "a/u")), expected);
  assert.throws(() => parseRegexLiteral(` ${literal}\n`), expected);
  assert.throws(() => validateRegexLiteralLength(` ${literal}`), expected);
});

test("regex literal input budgets count outer whitespace before trimming", () => {
  const literal = "/^😀$/u";
  const padding = REGEX_LITERAL_INPUT_LIMIT - literal.length;
  const expected = {
    name: "Error",
    message:
      "Regex input cannot exceed 16392 UTF-16 code units, including delimiters, flags and outer whitespace.",
  };
  for (const input of [
    `${" ".repeat(padding)}${literal}`,
    `${literal}${"\u00a0".repeat(padding)}`,
    `\ufeff\n${"\t".repeat(padding - 4)}${literal}\r\n`,
  ]) {
    assert.equal(input.length, REGEX_LITERAL_INPUT_LIMIT);
    const regex = parseRegexLiteral(input);
    assert.equal(regex.source, "^😀$");
    assert.equal(regex.flags, "u");
    assert.equal(regex.test("😀"), true);
    assert.equal(regex.test("😀😀"), false);
    assert.throws(() => parseRegexLiteral(` ${input}`), expected);
  }
  for (const input of [
    " ".repeat(REGEX_LITERAL_INPUT_LIMIT + 1),
    `${" ".repeat(1_048_576)}${literal}`,
  ]) {
    assert.throws(() => parseRegexLiteral(input), expected);
  }
});

test("clipboard input accepts bare patterns, assignments and quoted constructor arguments", () => {
  for (const [input, pattern, flags, form] of [
    [String.raw`^\d{4}$`, String.raw`^\d{4}$`, "", "bare"],
    [String.raw`const pin = /^\d{4}$/;`, String.raw`^\d{4}$`, "", "literal"],
    [
      String.raw`export const route = new RegExp("^/v1/\\d+$", "i");`,
      String.raw`^\/v1\/\d+$`,
      "i",
      "constructor",
    ],
    [String.raw`new RegExp('^\x41\u{42}\\d+$')`, String.raw`^AB\d+$`, "", "constructor"],
    [String.raw`phone = r'^\+?\d+$'`, String.raw`^\+?\d+$`, "", "python-raw"],
    ["mode=read;", "mode=read;", "", "bare"],
  ]) {
    const parsed = parseRegexClipboard(input);
    assert.deepEqual(
      [parsed.regex.source, parsed.regex.flags, parsed.form],
      [pattern, flags, form],
    );
  }
  assert.equal(parseRegexClipboard("  const sample = /x/g;").offset, 17);
  assert.throws(() => parseRegexClipboard('new RegExp("a" + "b")'), /quoted pattern/u);
  assert.throws(() => parseRegexClipboard('new RegExp("a", "ii")'), /valid JavaScript regex/u);
  assert.throws(() => parseRegexClipboard('new RegExp("a", work())'), /quoted regex/u);
});

test("Python named captures preserve decimal digits, dot and default anchor behavior", () => {
  const { regex, form } = parseRegexClipboard(String.raw`(?P<year>\d{4})`);
  assert.equal(form, "python-named");
  assert.equal(regex.exec("٢٠٢٦").groups.year, "٢٠٢٦");
  const line = parseRegexClipboard('r"^(?P<line>.+)$"').regex;
  assert.equal(line.exec("one\r\n").groups.line, "one\r");
  assert.equal(line.test("one\ntwo"), false);
  const strict = parseRegexClipboard(String.raw`\A(?P<year>\d{4})\Z`).regex;
  assert.equal(strict.test("2026"), true);
  assert.equal(strict.test("2026\n"), false);
  for (const unsupported of [
    String.raw`(?P<word>\w+)`,
    "(?P<word>a)(?P=word)",
    "(?P<word>a)|(?P<word>b)",
  ]) {
    assert.throws(() => parseRegexClipboard(unsupported), /outside the named-capture import/u);
  }
  assert.equal(parseRegexClipboard("[?P<year>]").form, "bare");
});
