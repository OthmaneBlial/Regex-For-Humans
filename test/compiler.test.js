import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CompileError,
  compile,
  regexMatchingThroughLines,
  regexToRules,
  toRegExp,
} from "../index.js";

const scenarios = JSON.parse(
  readFileSync(new URL("./fixtures/product-scenarios.json", import.meta.url), "utf8"),
);

test("countable sequence repairs honor bounds, exclusions and dot-all", () => {
  for (const flags of ["", "s"]) {
    for (const [count, min, max] of [
      ["3", 3, 3],
      ["between 2 and 4", 2, 4],
      ["0", 0, 0],
    ]) {
      for (const item of ["any character", "none of: a, b"]) {
        const result = compile(`start\n${count} ${item}\nend`, { flags });
        assert.equal(
          result.source,
          `^${item === "any character" ? "." : "[^ab]"}${min === max ? `{${min}}` : `{${min},${max}}`}$`,
        );
        const regex = toRegExp(result);
        for (const character of ["c", "😀", "a", "\n"]) {
          for (let length = 0; length <= 5; length += 1) {
            const allowed =
              length === 0 ||
              (item === "any character" ? character !== "\n" || flags === "s" : character !== "a");
            assert.equal(
              regex.test(character.repeat(length)),
              allowed && length >= min && length <= max,
            );
          }
        }
      }
    }
  }
});

test("at-least repetition emits an open bound and matches every longer input", () => {
  const result = compile("start\nat least 3 digit\nend");
  assert.equal(result.source, "^\\d{3,}$");
  assert.deepEqual(result.segments[1].repetition, { kind: "atLeast", min: 3 });
  assert.match(result.segments[1].explanation, /At least 3 digits/u);
  const regex = toRegExp(result);
  for (let length = 0; length <= 8; length += 1) {
    const value = "7".repeat(length);
    assert.equal(regex.test(value), length >= 3, value);
  }
});

test("spaces matches JavaScript whitespace with plural defaults and count overrides", () => {
  const whitespace = [
    " ",
    "\t",
    "\n",
    "\r",
    "\v",
    "\f",
    "\u00a0",
    "\u1680",
    "\u2000",
    "\u200a",
    "\u2028",
    "\u2029",
    "\u202f",
    "\u205f",
    "\u3000",
    "\ufeff",
  ];
  for (const flags of ["", "i", "s", "is"]) {
    for (const [rule, suffix, min, max] of [
      ["space", "", 1, 1],
      ["spaces", "+", 1, Infinity],
      ["3 spaces", "{3}", 3, 3],
      ["0 spaces", "{0}", 0, 0],
      ["between 0 and 2 spaces", "{0,2}", 0, 2],
    ]) {
      const result = compile(`start\n${rule}\nend`, { flags });
      assert.equal(result.source, `^\\s${suffix}$`);
      const regex = toRegExp(result);
      for (const character of whitespace) {
        for (let count = 0; count <= 4; count += 1) {
          assert.equal(regex.test(character.repeat(count)), count >= min && count <= max);
        }
      }
      for (const value of ["A", "0", "\u0085", "\u200b", "\u180e", "😀", " A "]) {
        assert.equal(regex.test(value), false, JSON.stringify(value));
      }
    }
  }
  assert.equal(
    compile("spaces").segments[0].explanation,
    "One or more whitespace characters, including line breaks.",
  );
  assert.equal(toRegExp(compile("start\nspaces\nend")).test(" \t\n"), true);
  assert.equal(toRegExp(compile('start\n3 " "\nend')).test("\t\t\t"), false);
});

test("filename-shape bounds Unicode stem length and excludes separators under every option flag", () => {
  const scenario = scenarios.find(({ id }) => id === "filename-shape");
  assert.ok(scenario);
  const source = String.raw`^[^\/\\\u{0}\n\r\u{2028}\u{2029}]{1,64}\.txt$`;
  assert.equal(scenario.source, source);
  assert.match(scenario.note, /filesystem rules and file existence separately/i);
  for (const flags of ["", "i", "s", "is"]) {
    const result = compile(scenario.rules, { flags });
    assert.equal(result.source, source);
    assert.deepEqual(result.segments[1].repetition, { kind: "range", min: 1, max: 64 });
    assert.equal(result.segments[1].atomType, "shorthand");
    assert.match(result.segments[1].explanation, /Path segment character/u);
    const regex = toRegExp(result);
    for (const item of ["a", "é", "📄"]) {
      for (let count = 0; count <= 65; count += 1) {
        const value = `${item.repeat(count)}.txt`;
        assert.equal(regex.test(value), count >= 1 && count <= 64, JSON.stringify(value));
      }
    }
    for (const forbidden of ["/", "\\", "\0", "\n", "\r", "\u2028", "\u2029"]) {
      for (const stem of [`${forbidden}a`, `a${forbidden}b`, `a${forbidden}`]) {
        assert.equal(regex.test(`${stem}.txt`), false, JSON.stringify(stem));
      }
      assert.equal(regex.test(`a.txt${forbidden}`), false);
    }
    assert.equal(regex.test("notes.TXT"), flags.includes("i"));
    assert.equal(regex.test("notes.md"), false);
    assert.equal(regex.test("notes.txt.bak"), false);
    assert.equal(regex.test(".notes.txt"), true);
    assert.equal(regex.test("notes:2026.txt"), true);
  }
});

test("phone-shape permits one optional plus and inclusive ASCII digit counts", () => {
  const scenario = scenarios.find(({ id }) => id === "phone-shape");
  assert.ok(scenario);
  const result = compile(scenario.rules);
  assert.equal(result.source, "^\\+?\\d{7,15}$");
  assert.deepEqual(result.segments[1].repetition, { kind: "range", min: 0, max: 1 });
  assert.ok(scenario.positive.includes("0000000"));
  assert.match(scenario.note, /check country rules and number validity separately/i);
  const regex = toRegExp(result);
  for (let count = 0; count <= 16; count += 1) {
    for (const prefix of ["", "+", "++"]) {
      const text = prefix + "1".repeat(count);
      assert.equal(regex.test(text), prefix !== "++" && count >= 7 && count <= 15, text);
    }
  }
});

test("time-shape keeps formatting separate from clock-value validation", () => {
  const scenario = scenarios.find(({ id }) => id === "time-shape");
  assert.ok(scenario, "The shared recipes must include the HH:MM shape.");
  const result = compile(scenario.rules);
  assert.equal(result.source, "^\\d{2}:\\d{2}$");
  assert.equal(result.flags, "u");
  assert.ok(scenario.positive.includes("25:99"), "Show the clock-value limitation explicitly.");
  assert.match(scenario.note, /validate hour and minute ranges separately/i);
  const regex = toRegExp(result);
  for (let hour = 0; hour <= 99; hour += 1) {
    for (let minute = 0; minute <= 99; minute += 1) {
      const text = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      assert.equal(regex.test(text), true, text);
    }
  }
});

test("reference scenarios compile to exact source and flags and match both ways", () => {
  for (const scenario of scenarios) {
    const result = compile(scenario.rules, { flags: scenario.flags });
    assert.equal(result.source, scenario.source, scenario.id);
    assert.equal(result.flags, scenario.flags, scenario.id);
    const regex = toRegExp(result);
    for (const [cases, expected] of [
      [scenario.positive, true],
      [scenario.negative, false],
    ]) {
      for (const sample of cases) {
        regex.lastIndex = 0;
        assert.equal(regex.test(sample), expected, `${scenario.id}: ${JSON.stringify(sample)}`);
      }
    }
    assert.equal(regexMatchingThroughLines(scenario.rules), scenario.source, scenario.id);
  }
});

test("JavaScript line terminators separate rules and match line anchors", () => {
  for (const separator of ["\n", "\r\n", "\r", "\u2028", "\u2029"]) {
    const result = compile(`line start${separator}3 digits${separator}line end`);
    assert.equal(result.source, "^\\d{3}$");
    assert.equal(result.flags, "mu");
    assert.deepEqual(
      result.segments.map(({ line }) => line),
      [1, 2, 3],
    );
    const regex = toRegExp(result);
    assert.equal(regex.test(`${separator}123${separator}`), true, JSON.stringify(separator));
    assert.equal(regex.test(`${separator}12${separator}`), false, JSON.stringify(separator));
  }
});

test("input end anchor rejects a final JavaScript line terminator", () => {
  const result = compile('start "A"\nend');
  assert.equal(result.source, "^A$");
  assert.equal(result.flags, "u");
  assert.equal(result.segments.at(-1).explanation, "Input end.");
  const regex = toRegExp(result);
  assert.equal(regex.test("A"), true);
  for (const separator of ["\n", "\r", "\r\n", "\u2028", "\u2029"])
    assert.equal(regex.test(`A${separator}`), false, JSON.stringify(separator));
});

test("negative classes and concise repetition forms compile exactly", () => {
  assert.equal(compile("not word").source, "\\W");
  assert.equal(compile("not digit").source, "\\D");
  assert.equal(compile("3 digit").source, "\\d{3}");
  assert.equal(compile("digits").source, "\\d+");
  assert.equal(compile("any text").source, ".*");
  assert.equal(compile("text without: a, b").source, "[^ab]*");
});

test("bounded counts preserve atom escaping, inclusive matches and explanations", () => {
  for (const [item, source, positive, negative] of [
    ["digits", "\\d", ["12", "123", "1234"], ["", "1", "12345", "١٢"]],
    ["hex digits", "[0-9A-Fa-f]", ["0F", "09a", "09aF"], ["f", "0xFF", "abcde", "ＦＦ"]],
    ["letters", "[A-Za-z]", ["ab", "aBc", "AbCd"], ["a", "a1", "abcde", "éé"]],
    ["not digit", "\\D", ["ab", "abc", "abcd"], ["a", "a1", "abcde"]],
    ["any character", ".", ["😀😀", "abc", "abcd"], ["😀", "a\nb", "abcde"]],
    ['"a.b"', "(?:a\\.b)", ["a.ba.b", "a.ba.ba.b"], ["a.b", "axba.b", "a.b".repeat(5)]],
    ["one of: a, b", "[ab]", ["ab", "aba", "abab"], ["a", "ac", "ababa"]],
    ["none of: a, b", "[^ab]", ["😀😀", "xyz", "xyzz"], ["😀", "xa", "xyzzz"]],
  ]) {
    const result = compile(`start\nbetween 2 and 4 ${item}\nend`);
    assert.equal(result.source, `^${source}{2,4}$`, item);
    assert.deepEqual(result.segments[1].repetition, { kind: "range", min: 2, max: 4 });
    assert.match(result.segments[1].explanation, /Between 2 and 4/u);
    assert.match(result.segments[1].explanation, /inclusive/u);
    for (const value of positive) assert.equal(toRegExp(result).test(value), true, value);
    for (const value of negative) assert.equal(toRegExp(result).test(value), false, value);
  }
  assert.equal(
    compile("between 2 and 4 digits").segments[0].explanation,
    "Between 2 and 4 digits (0–9), inclusive.",
  );
  assert.equal(
    compile("between 2 and 4 hex digits").segments[0].explanation,
    "Between 2 and 4 hexadecimal digits (0–9, A–F, a–f), inclusive.",
  );
  assert.equal(toRegExp(compile("between 2 and 4 digits")).exec("12345")[0], "1234");
});

test("bounded counts include zero, equal endpoints and the numeric ceiling", () => {
  for (const [item, unit] of [
    ["digit", "7"],
    ['"A😀"', "A😀"],
    ["none of: a, b", "😀"],
  ]) {
    for (let min = 0; min <= 4; min += 1) {
      for (let max = min; max <= 6; max += 1) {
        const regex = toRegExp(compile(`start\nbetween ${min} and ${max} ${item}\nend`));
        for (let count = 0; count <= 7; count += 1) {
          assert.equal(
            regex.test(unit.repeat(count)),
            count >= min && count <= max,
            `${item}: ${min}–${max}, count ${count}`,
          );
        }
      }
    }
  }
  const ceiling = compile("start between 1000 and 1000 digits\nend");
  assert.equal(ceiling.source, "^\\d{1000,1000}$");
  assert.equal(toRegExp(ceiling).test("7".repeat(1000)), true);
  assert.equal(toRegExp(ceiling).test("7".repeat(1001)), false);
  assert.equal(compile(String.raw`between 2 and 4 "\ud800"`).source, "\\u{d800}{2,4}");
});

test("optional modifiers preserve range output and explain zero or one match", () => {
  for (const [item, source, values] of [
    ["digit", "\\d", ["", "7"]],
    ["space", "\\s", ["", "\t"]],
    ["any character", ".", ["", "A"]],
    ["one of: a, b", "[ab]", ["", "a"]],
    ["none of: a, b", "[^ab]", ["", "x"]],
    ['"+"', "\\+", ["", "+"]],
    ['"AB"', "(?:AB)", ["", "AB"]],
  ]) {
    const result = compile(`start\noptional ${item}\nend`);
    assert.equal(result.source, `^${source}?$`);
    assert.deepEqual(result.segments[1].repetition, { kind: "range", min: 0, max: 1 });
    assert.match(result.segments[1].explanation, /Optional|Zero or one/u);
    for (const value of values) assert.equal(toRegExp(result).test(value), true, value);
    assert.equal(toRegExp(result).test(`${values.at(-1)}${values.at(-1)}`), false);
  }
  assert.equal(toRegExp(compile("start\noptional any character\nend")).test("\n"), false);
  assert.equal(
    toRegExp(compile("start\noptional any character\nend", { flags: "s" })).test("\n"),
    true,
  );
  assert.equal(compile("optional digit").segments[0].explanation, "Zero or one digit (0–9).");
  assert.equal(compile("maybe digit").segments[0].explanation, "Zero or one digit (0–9).");
  for (const plural of ["digits", "spaces"]) {
    assert.throws(() => compile(`optional ${plural}`), { code: "AMBIGUOUS_OPTIONAL" });
  }
  assert.equal(
    compile("between 0 and 1 digit").segments[0].explanation,
    "Between 0 and 1 digits (0–9), inclusive.",
  );
});

test("literal and character-class metacharacters are escaped in their contexts", () => {
  const literal = compile('start\n"a.b/c[1]"\nend');
  assert.equal(literal.source, "^a\\.b\\/c\\[1\\]$");
  assert.equal(toRegExp(literal).test("a.b/c[1]"), true);
  assert.equal(toRegExp(literal).test("axb/c[1]"), false);

  const list = compile('one of: "]", "-", "^", "\\\\", ",", "😀"');
  const regex = toRegExp(list);
  for (const character of ["]", "-", "^", "\\", ",", "😀"])
    assert.equal(regex.test(character), true, character);
  assert.equal(regex.test("z"), false);
  assert.equal(compile('2 "AB"').source, "(?:AB){2}");
  assert.equal(compile('"\\n"').source, "\\n");
});

test("lone surrogates survive UTF-8 transport in literals and character sets", () => {
  for (const character of ["\ud800", "\udbff", "\udc00", "\udfff"]) {
    const quoted = JSON.stringify(character);
    const escaped = `\\u{${character.charCodeAt(0).toString(16)}}`;
    for (const [rule, source, sample, expected] of [
      [quoted, escaped, character, true],
      [`2 ${quoted}`, `${escaped}{2}`, character.repeat(2), true],
      [`one of: ${quoted}`, `[${escaped}]`, character, true],
      [`none of: ${quoted}`, `[^${escaped}]`, character, false],
      [`text without: ${quoted}`, `[^${escaped}]*`, character, false],
    ]) {
      const result = compile(`start\n${rule}\nend`);
      assert.equal(result.source, `^${source}$`, rule);
      assert.equal(Buffer.from(result.source).toString("utf8"), result.source, rule);
      assert.equal(toRegExp(result).test(sample), expected, rule);
      assert.equal(toRegExp(result).test("\ufffd"), !expected, rule);
    }
  }
  assert.equal(compile('"😀"').source, "😀");
  const separateSurrogates = compile(String.raw`one of: "\ud800", "\udc00"`);
  assert.equal(separateSurrogates.source, "[\\u{d800}\\u{dc00}]");
  for (const character of ["\ud800", "\udc00"])
    assert.equal(toRegExp(separateSurrogates).test(character), true);
  assert.equal(toRegExp(separateSurrogates).test("\ud800\udc00"), false);
  const boundary = "\udc00A\ud800";
  for (const count of [1, 2]) {
    const result = compile(`start\n${count} ${JSON.stringify(boundary)}\nend`);
    assert.equal(toRegExp(result).test(boundary.repeat(count)), count === 1);
  }
});

test("invisible characters are escaped in rules and regex without changing matching", () => {
  for (const codePoint of [0xa0, 0xad, 0x200b, 0x2060, 0x3000, 0xfeff, 0xe000]) {
    const character = String.fromCodePoint(codePoint);
    const escaped = `\\u${codePoint.toString(16).padStart(4, "0")}`;
    const result = compile(JSON.stringify(character));
    assert.equal(result.source, escaped);
    assert.equal(toRegExp(result).test(character), true);
    const reverse = regexToRules(new RegExp(character, "u"));
    assert.equal(reverse.rules, `"${escaped}"`);
    assert.equal(compile(reverse.rules).source, escaped);
  }
});

test("direction and C1 controls have visible escapes without changing literal or class matching", () => {
  for (const codePoint of [
    ...Array.from({ length: 32 }, (_, index) => index + 0x80),
    0x061c,
    0x200e,
    0x200f,
    0x202a,
    0x202b,
    0x202c,
    0x202d,
    0x202e,
    0x2066,
    0x2067,
    0x2068,
    0x2069,
  ]) {
    const character = String.fromCodePoint(codePoint);
    const quoted = JSON.stringify(character);
    const escaped = `\\u${codePoint.toString(16).padStart(4, "0")}`;
    for (const flags of ["", "i", "s", "is"]) {
      for (const [rule, source, sample, expected] of [
        [quoted, escaped, character, true],
        [`2 ${quoted}`, `${escaped}{2}`, character.repeat(2), true],
        [`one of: ${quoted}`, `[${escaped}]`, character, true],
        [`none of: ${quoted}`, `[^${escaped}]`, character, false],
        [`text without: ${quoted}`, `[^${escaped}]*`, character, false],
      ]) {
        const result = compile(`start\n${rule}\nend`, { flags });
        assert.equal(/[\p{Bidi_Control}\p{Control}]/u.test(result.source), false);
        assert.equal(result.source, `^${source}$`);
        assert.equal(toRegExp(result).test(sample), expected);
        assert.equal(toRegExp(result).test("A"), !expected);
        assert.equal(result.segments[1].text, rule);
        assert.equal(/[\p{Bidi_Control}\p{Control}]/u.test(result.segments[1].explanation), false);
        for (const segment of result.segments)
          assert.equal(result.source.slice(segment.sourceStart, segment.sourceEnd), segment.source);
      }
    }
  }
  const text = "مرحبا שלום 👩‍💻";
  assert.equal(compile(JSON.stringify(text)).source, text);
  const escapedText = String.raw`\u202e`;
  const escapedLiteral = toRegExp(compile(JSON.stringify(escapedText)));
  assert.equal(escapedLiteral.test(escapedText), true);
  assert.equal(escapedLiteral.test(String.fromCodePoint(0x202e)), false);
});

test("explanations and diagnostics expose controls while preserving original source positions", () => {
  for (const point of [0x202e, ...Array.from({ length: 32 }, (_, index) => index + 0x80)]) {
    const character = String.fromCodePoint(point);
    const escaped = `\\u${point.toString(16).padStart(4, "0")}`;
    const rules = JSON.stringify(`A${character}B`);
    const result = compile(rules);
    assert.equal(/[\p{Bidi_Control}\p{Control}]/u.test(result.segments[0].explanation), false);
    assert.equal(result.segments[0].explanation, `Literal text "A${escaped}B".`);
    assert.equal(result.segments[0].text, rules);
    assert.deepEqual([result.segments[0].line, result.segments[0].column], [1, 1]);
    assert.throws(
      () => compile(`digit\n  unsupported${character}words`),
      (error) => {
        assert.ok(error instanceof CompileError);
        assert.equal(/[\p{Bidi_Control}\p{Control}]/u.test(error.message), false);
        assert.equal(error.message, `Unsupported rule: "unsupported${escaped}words".`);
        assert.deepEqual([error.code, error.line, error.column], ["UNKNOWN_RULE", 2, 3]);
        return true;
      },
    );
  }
  for (const point of [0x2028, 0x2029]) {
    const result = compile(JSON.stringify(String.fromCodePoint(point)));
    assert.equal(result.source, `\\u{${point.toString(16)}}`);
    assert.equal(result.segments[0].explanation, `Literal text "\\u${point.toString(16)}".`);
  }
});

test("flags and segment positions describe the emitted expression", () => {
  const result = compile("line start\nany character\nline end", {
    flags: "is",
  });
  assert.equal(result.flags, "imsu");
  assert.equal(result.source, "^.$");
  assert.equal(result.segments.length, 3);
  for (const segment of result.segments) {
    assert.equal(result.source.slice(segment.sourceStart, segment.sourceEnd), segment.source);
    assert.ok(segment.line > 0);
    assert.ok(segment.column > 0);
  }
  assert.equal(toRegExp(result).test("\n"), true);
});

test("explanations reflect JavaScript flags, greedy matching and shorthand limits", () => {
  const lineRule = compile(scenarios[2].rules);
  assert.equal(lineRule.segments[0].explanation, "Start of each line (m).");
  assert.equal(
    lineRule.segments[1].explanation,
    "Longest text up to the next rule, excluding line breaks.",
  );
  const excludedRule = compile(scenarios[1].rules);
  assert.equal(excludedRule.segments[1].explanation, 'Longest text without "a", "b", "c", "d".');
  assert.equal(lineRule.segments[2].explanation, "Exactly 3 digits (0–9).");
  assert.equal(lineRule.segments[3].explanation, "End of each line (m).");
  assert.equal(compile("digit").segments[0].explanation, "One digit (0–9).");
  assert.equal(compile("not digit").segments[0].explanation, "Any character except 0–9.");
  assert.equal(compile("space").segments[0].explanation, "Whitespace, including line breaks.");
  assert.equal(compile("not space").segments[0].explanation, "Any non-whitespace character.");
  assert.equal(
    compile("any character").segments[0].explanation,
    "Any character except a line break.",
  );
  assert.equal(
    compile("any character", { flags: "s" }).segments[0].explanation,
    "Any character, including line breaks.",
  );
  assert.equal(compile("digits").segments[0].explanation, "One or more digits (0–9).");
  assert.equal(compile("1 digit").segments[0].explanation, "Exactly 1 digit (0–9).");
  assert.equal(compile("3 digits").segments[0].explanation, "Exactly 3 digits (0–9).");
  assert.equal(
    compile("any text", { flags: "s" }).segments[0].explanation,
    "Longest text, including line breaks.",
  );
  assert.equal(
    compile('"ABC"', { flags: "i" }).segments[0].explanation,
    'Literal text "ABC", ignoring case (i).',
  );
  assert.equal(
    compile("word").segments[0].explanation,
    "Word character: ASCII letter, digit or underscore. With i, a few Unicode equivalents match.",
  );
  assert.equal(compile("not word").segments[0].explanation, "Any non-word character.");
});

test("zero-or-more character lists explain membership and exclusion in direct and reverse compilation", () => {
  for (const flags of ["", "i", "s", "is"]) {
    const note = flags.includes("i") ? ", ignoring case (i)" : "";
    for (const [items, source, quoted, positive, negative] of [
      ['"a", "b"', "ab", '"a", "b"', "abba", "c"],
      ['"K", "\\n", "😀"', String.raw`K\n😀`, '"K", "\\n", "😀"', "K\n😀", "x"],
    ]) {
      for (const excluded of [false, true]) {
        const rules = `start\nzero or more ${excluded ? "none" : "one"} of: ${items}\nend`;
        const result = compile(rules, { flags });
        assert.equal(result.source, `^[${excluded ? "^" : ""}${source}]*$`);
        const explanation = excluded
          ? `Longest text without ${quoted}${note}.`
          : `One of ${quoted}${note}. Zero or more times.`;
        assert.equal(result.segments[1].explanation, explanation);
        const regex = toRegExp(result);
        assert.equal(regex.test(""), true);
        assert.equal(regex.test(positive), !excluded);
        assert.equal(regex.test(negative), excluded);
        const translated = regexToRules(regex);
        const rebuilt = compile(translated.rules, { flags: translated.flags });
        assert.equal(rebuilt.source, result.source);
        assert.equal(rebuilt.flags, result.flags);
        assert.equal(rebuilt.segments[1].explanation, explanation);
      }
    }
    const folded = toRegExp(compile("start\nzero or more one of: K\nend", { flags }));
    assert.equal(folded.test("Kk"), flags.includes("i"));
  }
});

test("case-insensitive class explanations include JavaScript Unicode folding", () => {
  const positive = compile("one of: K", { flags: "i" });
  assert.equal(positive.segments[0].explanation, 'One of "K", ignoring case (i).');
  assert.equal(toRegExp(positive).test("K"), true);

  const repeatedPositive = compile("3 one of: K", { flags: "i" });
  assert.equal(
    repeatedPositive.segments[0].explanation,
    'One of "K", ignoring case (i). Exactly 3 times.',
  );
  assert.equal(toRegExp(repeatedPositive).test("KKk"), true);

  const negative = compile("none of: K", { flags: "i" });
  assert.equal(negative.segments[0].explanation, 'Any character except "K", ignoring case (i).');
  assert.equal(toRegExp(negative).test("K"), false);

  const excludedText = compile("start\ntext without: K\nend", { flags: "i" });
  assert.match(excludedText.segments[1].explanation, /ignoring case \(i\)/u);
  assert.equal(toRegExp(excludedText).test("k"), false);

  const notWord = compile("not word", { flags: "i" });
  assert.match(notWord.segments[0].explanation, /i treats a few Unicode equivalents as words/u);
  assert.equal(toRegExp(notWord).test("K"), false);
});

test("invalid input fails explicitly rather than returning partial output", () => {
  for (const source of [
    "unknown phrase",
    "digit\nsurprise",
    "digit between 9 and 2 times",
    "one of:",
  ]) {
    assert.throws(() => compile(source), CompileError, source);
  }
  assert.throws(() => compile("digit", { flags: "x" }), { code: "UNSUPPORTED_FLAGS" });
  assert.throws(() => compile("digit", { flags: "ii" }), { code: "UNSUPPORTED_FLAGS" });
  assert.throws(() => toRegExp({ source: 1, flags: "u" }), TypeError);
});

test("toRegExp constructs from the metadata values it validated once", () => {
  for (const throwOnRepeat of [false, true]) {
    let sourceReads = 0;
    let flagReads = 0;
    const result = {
      get segments() {
        throw new Error("Unused segments must not be read.");
      },
      get source() {
        sourceReads += 1;
        if (sourceReads === 1) return "^A.😀$";
        if (throwOnRepeat) throw new Error("Source was read again.");
        return "^CHANGED$";
      },
      get flags() {
        flagReads += 1;
        if (flagReads === 1) return "isu";
        if (throwOnRepeat) throw new Error("Flags were read again.");
        return "g";
      },
    };
    const regex = toRegExp(result);
    assert.equal(regex.source, "^A.😀$");
    assert.equal(regex.flags, "isu");
    assert.equal(regex.test("a\n😀"), true);
    assert.equal(regex.test("CHANGED"), false);
    assert.deepEqual([sourceReads, flagReads], [1, 1]);
  }
});

test("toRegExp preserves field validation order and native syntax errors", () => {
  const expected = {
    name: "TypeError",
    message: "Expected a compile result with source and flags.",
  };
  for (const result of [undefined, null, false, 0, NaN, "", "a", 1, {}]) {
    assert.throws(() => toRegExp(result), expected);
  }
  for (const source of [undefined, null, 0, false, [], {}, Symbol("source")]) {
    let flagReads = 0;
    const result = {
      source,
      get flags() {
        flagReads += 1;
        throw new Error("Invalid source must be rejected before reading flags.");
      },
    };
    assert.throws(() => toRegExp(result), expected);
    assert.equal(flagReads, 0);
  }
  for (const flags of [undefined, null, 0, false, [], {}, Symbol("flags")]) {
    assert.throws(() => toRegExp({ source: "a", flags }), expected);
  }
  assert.throws(() => toRegExp({ source: "[", flags: "u" }), SyntaxError);
  assert.throws(() => toRegExp({ source: "a", flags: "uu" }), SyntaxError);
  assert.equal(toRegExp({ source: "a", flags: "" }).flags, "");
});

test("API options reject non-string flags while preserving omitted defaults", () => {
  for (const options of [null, [], "i", 1, false]) {
    assert.throws(() => compile("digit", options), {
      name: "TypeError",
      message: "Options must be an object.",
    });
  }
  for (const flags of [null, false, 0, [], {}, Symbol("i")]) {
    assert.throws(() => compile("digit", { flags }), {
      name: "CompileError",
      code: "UNSUPPORTED_FLAGS",
      line: 1,
      column: 1,
    });
  }
  for (const options of [undefined, {}, { flags: undefined }, { flags: "" }]) {
    assert.equal(compile("digit", options).flags, "u");
  }
});

test("API option flags accept exactly the documented values without changing matching", () => {
  for (const [flags, expected] of [
    ["", "u"],
    ["i", "iu"],
    ["s", "su"],
    ["is", "isu"],
    ["si", "isu"],
  ]) {
    const result = compile('start\n"A"\nany character\nend', { flags });
    assert.equal(result.source, "^A.$");
    assert.equal(result.flags, expected);
    const regex = toRegExp(result);
    assert.equal(regex.test("A😀"), true);
    assert.equal(regex.test("a😀"), flags.includes("i"));
    assert.equal(regex.test("A\n"), flags.includes("s"));
    assert.equal(regex.test("a\n"), flags.includes("i") && flags.includes("s"));
  }
  for (const flags of [
    "ii",
    "ss",
    "iis",
    "iss",
    "isi",
    "sis",
    "sii",
    "uv",
    "gg",
    "dd",
    "yy",
    "I",
    "S",
    "i s",
    "is\n",
    "\nis",
    "is\r",
    "is\u2028",
    "is\u2029",
    "is\0",
    "😀",
    "is".repeat(524_288),
    "i".repeat(1_048_576),
  ]) {
    assert.throws(() => compile("digit", { flags }), {
      name: "CompileError",
      code: "UNSUPPORTED_FLAGS",
      message: "Use unique JavaScript flags d, g, i, m, s, u, v or y; u and v cannot be combined.",
      line: 1,
      column: 1,
    });
  }
});

test("hex rules match exactly the ASCII hexadecimal characters and explain counts", () => {
  const characters = [
    ...Array.from({ length: 128 }, (_, index) => String.fromCodePoint(index)),
    "٣",
    "Ｆ",
    "K",
    "ſ",
    "😀",
  ];
  for (const flags of ["", "i", "s", "is"]) {
    const single = compile("start\nhex digit\nend", { flags });
    assert.equal(single.source, "^[0-9A-Fa-f]$");
    assert.equal(single.segments[1].explanation, "One hexadecimal digit (0–9, A–F, a–f).");
    for (const character of characters) {
      assert.equal(
        toRegExp(single).test(character),
        "0123456789abcdefABCDEF".includes(character),
        `${JSON.stringify(character)} with flags ${flags}`,
      );
    }
  }
  const plural = compile("start\nhex digits\nend");
  assert.equal(plural.source, "^[0-9A-Fa-f]+$");
  assert.equal(plural.segments[1].explanation, "One or more hexadecimal digits (0–9, A–F, a–f).");
  assert.equal(toRegExp(plural).test("09aF"), true);
  for (const value of ["", "0xFF", "ag", "F\n"]) assert.equal(toRegExp(plural).test(value), false);
  for (const count of [0, 1, 3, 1000]) {
    const counted = compile(`start ${count} hex digits\nend`);
    assert.equal(counted.source, `^[0-9A-Fa-f]{${count}}$`);
    assert.equal(toRegExp(counted).test("f".repeat(count)), true);
    assert.equal(toRegExp(counted).test("f".repeat(count + 1)), false);
    assert.equal(
      counted.segments[1].explanation,
      `Exactly ${count} hexadecimal ${count === 1 ? "digit" : "digits"} (0–9, A–F, a–f).`,
    );
  }
});

test("letter rules match ASCII letters and explain Unicode case folding and counts", () => {
  const characters = [
    ...Array.from({ length: 128 }, (_, index) => String.fromCodePoint(index)),
    "é",
    "α",
    "Ж",
    "Ａ",
    "K",
    "ſ",
    "😀",
  ];
  for (const flags of ["", "i", "s", "is"]) {
    const single = compile("start\nletter\nend", { flags });
    assert.equal(single.source, "^[A-Za-z]$");
    const caseNote = flags.includes("i") ? " With i, a few Unicode equivalents also match." : "";
    assert.equal(single.segments[1].explanation, `One ASCII letter (A–Z, a–z).${caseNote}`);
    const regex = toRegExp(single);
    for (const character of characters) {
      const point = character.codePointAt(0);
      const ascii = (point >= 65 && point <= 90) || (point >= 97 && point <= 122);
      assert.equal(
        regex.test(character),
        ascii || (flags.includes("i") && ["K", "ſ"].includes(character)),
        `${JSON.stringify(character)} with flags ${flags}`,
      );
    }
  }
  const plural = compile("start\nletters\nend");
  assert.equal(plural.source, "^[A-Za-z]+$");
  assert.equal(plural.segments[1].explanation, "One or more ASCII letters (A–Z, a–z).");
  assert.equal(toRegExp(plural).test("aBcZ"), true);
  for (const value of ["", "A3", "a_b", "é", "ſ", "A\n"])
    assert.equal(toRegExp(plural).test(value), false, value);
  for (const count of [0, 1, 3, 1000]) {
    const counted = compile(`start ${count} letters\nend`);
    assert.equal(counted.source, `^[A-Za-z]{${count}}$`);
    assert.equal(toRegExp(counted).test("a".repeat(count)), true);
    assert.equal(toRegExp(counted).test("a".repeat(count + 1)), false);
    assert.equal(
      counted.segments[1].explanation,
      `Exactly ${count} ASCII ${count === 1 ? "letter" : "letters"} (A–Z, a–z).`,
    );
  }
  assert.equal(
    compile("between 2 and 4 letters").segments[0].explanation,
    "Between 2 and 4 ASCII letters (A–Z, a–z), inclusive.",
  );
});

test("lowercase and uppercase rules are ASCII shorthands with explicit i-flag effects", () => {
  const cases = [
    {
      rule: "lowercase letter",
      source: "[a-z]",
      opposite: "A",
      explanation: "One lowercase ASCII letter (a–z).",
      ignoreCaseExplanation:
        "One lowercase ASCII letter (a–z). With i, uppercase ASCII letters and a few Unicode equivalents also match.",
    },
    {
      rule: "uppercase letter",
      source: "[A-Z]",
      opposite: "a",
      explanation: "One uppercase ASCII letter (A–Z).",
      ignoreCaseExplanation:
        "One uppercase ASCII letter (A–Z). With i, lowercase ASCII letters and a few Unicode equivalents also match.",
    },
  ];
  for (const item of cases) {
    for (const flags of ["", "i"]) {
      const result = compile(
        `start
${item.rule}
end`,
        { flags },
      );
      assert.equal(result.source, `^${item.source}$`);
      assert.equal(
        result.segments[1].explanation,
        flags ? item.ignoreCaseExplanation : item.explanation,
      );
      const regex = toRegExp(result);
      assert.equal(regex.test(item.rule.startsWith("lowercase") ? "z" : "Z"), true);
      assert.equal(regex.test(item.opposite), flags === "i");
      for (const equivalent of ["K", "ſ"]) assert.equal(regex.test(equivalent), flags === "i");
    }
  }

  const lowercaseSequence = compile("start\nlowercase letters\nend");
  assert.equal(lowercaseSequence.source, "^[a-z]+$");
  assert.equal(
    lowercaseSequence.segments[1].explanation,
    "One or more lowercase ASCII letters (a–z).",
  );
  assert.equal(toRegExp(lowercaseSequence).test("alpha"), true);
  assert.equal(toRegExp(lowercaseSequence).test("Alpha"), false);

  const countedUppercase = compile("3 uppercase letters");
  assert.equal(countedUppercase.source, "[A-Z]{3}");
  assert.equal(
    countedUppercase.segments[0].explanation,
    "Exactly 3 uppercase ASCII letters (A–Z).",
  );
  assert.equal(toRegExp(countedUppercase).test("ABC"), true);
  assert.equal(toRegExp(countedUppercase).test("AbC"), false);

  const boundedLowercase = compile("between 2 and 4 lowercase letters");
  assert.equal(boundedLowercase.source, "[a-z]{2,4}");
  assert.equal(
    boundedLowercase.segments[0].explanation,
    "Between 2 and 4 lowercase ASCII letters (a–z), inclusive.",
  );
});
