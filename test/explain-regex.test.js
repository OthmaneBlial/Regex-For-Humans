import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { explain, regexToRules } from "../index.js";
import { LIMITS } from "../src/limits.js";

test("the summary and fragment locations refer to the unmodified native pattern", () => {
  const regex = runInNewContext(String.raw`/^\d{4}$/`);
  regex.lastIndex = 5;
  assert.deepEqual(explain(regex), {
    source: String.raw`^\d{4}$`,
    flags: "",
    summary: "Match the whole input with exactly 4 digits (0–9).",
    fragments: [
      { start: 0, end: 1, source: "^", meaning: "start of the input" },
      { start: 1, end: 6, source: String.raw`\d{4}`, meaning: "exactly 4 digits (0–9)" },
      { start: 6, end: 7, source: "$", meaning: "end of the input" },
    ],
  });
  assert.equal(regex.lastIndex, 5);
});

test("reading is independent of editable rules", () => {
  for (const [source, flags, expected] of [
    [String.raw`^\141\11$`, "", 'literal text "a\\t"'],
    [String.raw`^\1(a)$`, "u", "same as capture 1"],
    ["a[]", "u", "an empty class that never matches"],
    ["a^b", "u", "start of the input"],
    ["a{1001}", "u", "exactly 1001 times"],
    [String.raw`\u{2}`, "", 'literal text "u", exactly 2 times'],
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
  assert.ok(
    legacy.fragments.some(
      ({ source, meaning }) => source === "|" && meaning.includes("alternative"),
    ),
  );
  assert.ok(legacy.fragments.some(({ meaning }) => meaning === 'capture #1 named "name"'));
  assert.ok(legacy.fragments.some(({ source }) => source === "\ude00+"));
  assert.ok(
    legacy.fragments.some(({ meaning }) => meaning === "an ASCII letter, digit or underscore"),
  );
  assert.equal(explain(/😀+/u).fragments[0].source, "😀+");
  assert.match(
    explain(/^[\p{ASCII}&&\p{Letter}]$/v).fragments[1].meaning,
    /intersection.*ASCII.*Letter/u,
  );
  assert.match(explain(/^.$/s).fragments[1].meaning, /UTF-16 code unit, including line breaks/u);
});
