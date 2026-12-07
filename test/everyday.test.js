import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CompileError, compile, regexToRules, toRegExp } from "../index.js";
import { parseRegexLiteral } from "../src/regex-literal.js";
import { explainMismatch, failureRequirements } from "../web/failure-reasons.js";

const fixtures = JSON.parse(readFileSync(new URL("./fixtures/everyday.json", import.meta.url)));
const floors = { read: 42, write: 2, broken: 4 };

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
  const { rules, flags } = regexToRules(original);
  const result = compile(rules, { flags });
  const rebuilt = toRegExp(result);
  assert.ok(
    result.segments.length && result.segments.every(({ explanation }) => explanation),
    "No fragment explanations",
  );
  for (const text of probes(fixture.examples)) {
    assert.equal(
      observations(rebuilt, text),
      observations(original, text),
      `Different native results on ${JSON.stringify(text)}`,
    );
  }
}

function writeCase({ phrases, positive, negative }) {
  const attempts = phrases.map((phrase) => {
    try {
      const pattern = toRegExp(compile(phrase));
      return (
        positive.every((text) => pattern.test(text)) &&
        negative.every((text) => !pattern.test(text))
      );
    } catch (error) {
      if (!(error instanceof CompileError)) throw error;
      return error.hint ?? "";
    }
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

function brokenCase({ regex, text, expected, actual, diagnostic, lastIndex }) {
  const original = parseRegexLiteral(regex);
  original.lastIndex = lastIndex ?? 0;
  const match = original.exec(text);
  assert.equal(
    typeof actual === "boolean" ? Boolean(match) : match?.[0],
    actual,
    "Stale native fixture outcome",
  );
  assert.notEqual(expected, actual, "Fixture must describe an actual mismatch");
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
