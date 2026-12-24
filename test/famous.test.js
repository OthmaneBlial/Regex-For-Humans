import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { read } from "../index.js";

/** Real regexes and what their own engine finds. `node test/engines/record.js` checks the engines again. */
const entries = JSON.parse(
  readFileSync(new URL("fixtures/famous-regexes.json", import.meta.url), "utf8"),
);

/** @param {{pattern: string, options: string}} entry */
const paste = ({ pattern, options }) =>
  options ? `/${pattern.replace(/\\\/|\//gu, "\\/")}/${options}` : pattern;

test("at least 100 famous regexes are covered, from every engine", () => {
  assert.ok(entries.length >= 100);
  assert.deepEqual([...new Set(entries.map(({ flavor }) => flavor))].sort(), [
    "csharp",
    "go",
    "java",
    "javascript",
    "php",
    "python",
    "ruby",
    "rust",
  ]);
});

for (const entry of entries) {
  test(`famous regex: ${entry.id}`, () => {
    const input = paste(entry);
    const reading = read(input, { flavor: entry.flavor });
    assert.equal(reading.summary, entry.reading);
    assert.deepEqual(
      reading.notes.filter(({ severity }) => severity === "error"),
      [],
    );
    assert.ok(read(input).candidates.includes(entry.flavor), "the engine is offered");

    let at = 0;
    for (const { start, end, source, meaning } of reading.fragments) {
      assert.equal(source, reading.source.slice(start, end));
      assert.ok(start >= at, "fragments keep the order of the pattern");
      assert.equal(typeof meaning, "string");
      assert.notEqual(meaning, "");
      at = start;
    }
    for (const language of /** @type {const} */ (["fr", "es", "zh-CN"])) {
      const { summary, fragments } = read(input, { flavor: entry.flavor, language });
      assert.doesNotMatch(summary, / then |one or more/u);
      assert.equal(fragments.length, reading.fragments.length);
    }

    if (!reading.javascript) return;
    const { source, flags, captures } = reading.javascript;
    const regex = new RegExp(source, flags.replace("g", ""));
    for (const [index, text] of entry.texts.entries()) {
      const match = regex.exec(text);
      const found = match && [match[0], ...captures.map(({ group }) => match[group] ?? null)];
      assert.deepEqual(found, entry.found[index], `on ${JSON.stringify(text)}`);
    }
  });
}
