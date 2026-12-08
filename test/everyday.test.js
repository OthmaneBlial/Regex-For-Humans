import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CompileError, compile, explain, regexToRules, toRegExp } from "../index.js";
import { parseRegexLiteral } from "../src/regex-literal.js";
import { explainMismatch, failureRequirements } from "../web/failure-reasons.js";
import { recipeForPrompt } from "../web/library.js";
import { diagnoseMatch, repairMatch, testTwice } from "../web/match-diagnosis.js";

const fixtures = JSON.parse(readFileSync(new URL("./fixtures/everyday.json", import.meta.url)));
const recipes = JSON.parse(
  readFileSync(new URL("./fixtures/product-scenarios.json", import.meta.url)),
);
const floors = { read: 50, write: 34, broken: 15 };

function* probes(examples) {
  yield "";
  const edges = ["A", "0", " ", "\r\n", "😀", "\ud83d", "\ude00", "ſ", "K"];
  for (const example of examples) {
    yield example;
    for (const edge of edges) {
      yield edge + example;
      yield example + edge;
      yield example.slice(0, -1) + edge;
      yield edge + example.slice(1);
    }
  }
}

function observations(regex, text) {
  regex.lastIndex = 0;
  const results = [];
  for (let attempt = 0; attempt < 16; attempt++) {
    const match = regex.exec(text);
    results.push([
      match && [...match],
      match?.index,
      match?.groups,
      match?.indices,
      regex.lastIndex,
    ]);
    if (!match || !(regex.global || regex.sticky)) break;
    if (match[0] === "") {
      const codePoint = text.codePointAt(regex.lastIndex);
      regex.lastIndex += (regex.unicode || regex.unicodeSets) && codePoint > 0xffff ? 2 : 1;
    }
  }
  return JSON.stringify(results);
}

function readCase(fixture) {
  const original = parseRegexLiteral(fixture.regex);
  const reading = explain(original);
  assert.equal(reading.flags, original.flags);
  let position = 0;
  for (const fragment of reading.fragments) {
    assert.equal(fragment.start, position);
    assert.ok(fragment.end > position && fragment.meaning);
    assert.equal(fragment.source, original.source.slice(position, fragment.end));
    position = fragment.end;
  }
  assert.equal(position, original.source.length, "Reading must cover the original pattern");

  // Store reviewed readings for legacy patterns whose editable Unicode form differs.
  if (fixture.reading) {
    assert.equal(reading.summary, fixture.reading.summary);
    assert.deepEqual(
      reading.fragments.map(({ source, meaning }) => [source, meaning]),
      fixture.reading.fragments,
    );
  }

  let translated;
  try {
    translated = regexToRules(original);
  } catch (error) {
    if (fixture.reading && error instanceof CompileError) return;
    throw error;
  }
  const { rules, flags, warning } = translated;
  const rebuilt = toRegExp(compile(rules, { flags }));
  for (const text of probes(fixture.examples)) {
    const actual = observations(rebuilt, text);
    const expected = observations(original, text);
    if (actual !== expected && fixture.reading && warning) return;
    assert.equal(actual, expected, `Different native results on ${JSON.stringify(text)}`);
  }
}

function writeCase({ phrases, positive, negative }) {
  const attempts = phrases.map((phrase) => {
    let compiled;
    try {
      compiled = compile(phrase);
    } catch (error) {
      if (!(error instanceof CompileError)) throw error;
      const recipe = recipeForPrompt(recipes, phrase);
      if (!recipe) return error.hint ?? "";
      compiled = compile(recipe.rules, { flags: recipe.flags });
    }
    const pattern = toRegExp(compiled);
    const matches = (text) => {
      pattern.lastIndex = 0;
      return pattern.test(text);
    };
    return positive.every(matches) && negative.every((text) => !matches(text));
  });
  const working = phrases.filter((_, index) => attempts[index] === true);
  assert.ok(working.length, "No phrasing matches all examples");
  for (const [index, attempt] of attempts.entries()) {
    if (attempt === true) continue;
    assert.ok(
      attempt &&
        working.some((phrase) => {
          const original = phrases[index].split("\n");
          const correction = phrase.split("\n");
          const required = correction.filter((line) => !original.includes(line));
          return required.length > 0 && required.every((line) => attempt.includes(line.trim()));
        }),
      attempt
        ? `Suggestion does not lead to a working rule: ${attempt}`
        : "Phrasing has the wrong behavior or no suggestion",
    );
  }
}

function brokenCase({
  regex,
  text,
  expected,
  actual,
  diagnostic,
  lastIndex,
  repair,
  progress,
  wordBoundaryAt,
  spans,
}) {
  const original = parseRegexLiteral(regex);
  original.lastIndex = lastIndex ?? 0;
  const match = original.exec(text);
  assert.equal(
    typeof actual === "boolean" ? Boolean(match) : match?.[0],
    actual,
    "Stale native fixture outcome",
  );
  assert.notEqual(expected, actual, "Fixture must describe an actual mismatch");
  if (lastIndex !== undefined) {
    assert.deepEqual(testTwice(parseRegexLiteral(regex), text), {
      first: expected,
      secondStart: lastIndex,
      second: actual,
    });
    return;
  }
  if (repair || progress || wordBoundaryAt !== undefined) {
    const sample = {
      id: 1,
      text,
      expected: Boolean(expected),
      expect: spans ? { spans } : undefined,
    };
    const evidence = diagnoseMatch(original, "search", sample, Boolean(actual));
    if (repair) {
      assert.equal(evidence.fix?.kind, repair);
      const change = repairMatch(original.source, original.flags, text, evidence.fix);
      const candidate = new RegExp(change.source, change.flags);
      const fixed = candidate.exec(change.text);
      assert.equal(typeof expected === "boolean" ? Boolean(fixed) : fixed?.[0], expected);
    }
    if (progress) assert.deepEqual(evidence.progress, progress);
    if (wordBoundaryAt !== undefined) assert.equal(evidence.wordBoundaryAt, wordBoundaryAt);
    return;
  }
  assert.ok(diagnostic, "No verified diagnostic for this cause yet");
  const { rules, flags } = regexToRules(original);
  assert.deepEqual(
    explainMismatch(failureRequirements(rules, flags), text, expected, {
      actual,
      matchRange: match ? { start: match.index, end: match.index + match[0].length } : undefined,
    }),
    diagnostic,
  );
}

for (const [category, size, check] of [
  ["read", 50, readCase],
  ["write", 35, writeCase],
  ["broken", 15, brokenCase],
]) {
  test(`Everyday 100 · ${category}`, () => {
    assert.equal(fixtures[category].length, size);
    assert.equal(new Set(fixtures[category].map(({ task }) => task)).size, size);
    const failures = [];
    for (const fixture of fixtures[category]) {
      try {
        check(fixture);
      } catch (error) {
        if (!(error instanceof assert.AssertionError || error instanceof CompileError)) throw error;
        failures.push(`${fixture.task} — ${error.message}`);
      }
    }
    const score = size - failures.length;
    console.log(`${category} ${score}/${size}`);
    if (process.argv.includes("--list-failures")) {
      for (const failure of failures) console.log(`  ${failure}`);
    }
    assert.ok(score >= floors[category], failures.join("\n"));
  });
}
