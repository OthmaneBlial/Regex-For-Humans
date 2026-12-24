import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { read } from "../index.js";
import { work } from "../src/race.js";
import { open } from "../src/read.js";
import { probeOf } from "../src/trace.js";

const raw = String.raw;
const famous = JSON.parse(
  readFileSync(new URL("./fixtures/famous-regexes.json", import.meta.url), "utf8"),
);

/** Which text each part took: [part, text][]. */
function trace(input, text, options) {
  const { reading, tree } = open(input, options);
  let result;
  const job = { kind: "trace", text, pattern: reading.javascript, flags: tree.flags };
  work({ ...job, probe: probeOf(tree) }, (message) => {
    result = message;
  });
  const fragment = (at) => reading.fragments.findLast(({ start }) => start <= at)?.source;
  return {
    ...result,
    took: result.spans.map(([part, start, end]) => [fragment(part), text.slice(start, end)]),
    stoppedAt: result.stop && [fragment(result.stop.part), result.stop.at],
  };
}

test("every part says which characters it took", () => {
  assert.deepEqual(trace(raw`/^https:\/\/app.example\.com$/`, "https://app-example.com").took, [
    [raw`https:\/\/app`, "https://app"],
    [".", "-"],
    [raw`example\.com`, "example.com"],
  ]);
  assert.deepEqual(trace(raw`/^(\d{1,3})(,\d{3})*$/`, "1,234,567").took, [
    [raw`\d{1,3}`, "1"],
    [",", ","],
    [raw`\d{3}`, "234"],
    [",", ","],
    [raw`\d{3}`, "567"],
  ]);
  // Capturing the parts must not break a numbered reference.
  assert.deepEqual(trace(raw`/(["'])(.*?)\1/g`, `"hi" 'yo'`).took, [
    [`["']`, '"'],
    [".*?", "hi"],
    [raw`\1`, '"'],
    [`["']`, "'"],
    [".*?", "yo"],
    [raw`\1`, "'"],
  ]);
});

test("a failed match says where it stopped", () => {
  assert.deepEqual(trace(raw`/^\d+\.\d{2}$/`, "12x34").stoppedAt, [raw`\.`, 2]);
  assert.deepEqual(trace(raw`/^\d{4}$/`, "12345").stoppedAt, ["$", 4]);
  assert.equal(trace(raw`/^\d{4}$/`, "1234").stoppedAt, null);
});

test("inside a plain text, a failed match names the wrong character", () => {
  const address = raw`/^https:\/\/app\.example\.com$/`;
  const { stop, took } = trace(address, "https://app-example.com");
  assert.deepEqual([stop.at, stop.rest], [11, ".example.com"]);
  assert.deepEqual(took, [[raw`https:\/\/app\.example\.com`, "https://app"]]);
  assert.deepEqual(trace("/^v\\d+-beta$/", "v2-bug").stop, { at: 4, part: 5, rest: "eta" });
  assert.equal(trace("/hello/i", "say HELp").stop.at, 7);
  assert.equal(trace("/^hello$/", "x").stop.rest, undefined);
});

test("famous regexes: no character is given to two parts, nor to a part outside a match", () => {
  let painted = 0;
  let total = 0;
  for (const { flavor, pattern, options, texts } of famous) {
    const code = flavor === "javascript" || options ? `/${pattern}/${options}` : pattern;
    if (!open(code, { flavor }).reading.javascript) continue;
    for (const text of texts) {
      const { matches, spans } = trace(code, text, { flavor });
      const owners = new Map();
      for (const [part, start, end] of spans)
        for (let index = start; index < end; index++) {
          assert.ok(!owners.has(index), `${pattern} gives ${index} of ${text} twice`);
          owners.set(index, part);
        }
      if (!matches.length) continue;
      total++;
      const inside = matches.flatMap(([start, end]) =>
        Array.from({ length: end - start }, (_, index) => start + index),
      );
      for (const index of owners.keys()) assert.ok(inside.includes(index), pattern);
      if (inside.every((index) => owners.has(index))) painted++;
    }
  }
  assert.ok(painted / total > 0.97, `${painted} of ${total} texts are fully painted`);
});

test("the sentence links its words to the parts they read, in four languages", () => {
  const input = raw`/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/`;
  const { source, summary, phrases } = read(input);
  assert.deepEqual(
    phrases.map(({ start, end, parts }) => [
      summary.slice(start, end),
      parts.map((part) => source.slice(...part)),
    ]),
    [
      ["The whole text must be", ["^", "$"]],
      ["1 to 3 digits", Array(4).fill(raw`\d{1,3}`)],
      ['"."', Array(3).fill(raw`\.`)],
    ],
  );
  for (const { flavor, pattern, options } of famous)
    for (const language of ["en", "fr", "es", "zh-CN"]) {
      const code = flavor === "javascript" || options ? `/${pattern}/${options}` : pattern;
      const reading = read(code, { flavor, language });
      assert.ok(reading.phrases.length, `${language}: ${pattern}`);
      assert.doesNotMatch(reading.summary, /[\ue000-\uf8ff]/u);
    }
});
