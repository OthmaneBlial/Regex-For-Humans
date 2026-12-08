import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { explain } from "../index.js";

const cli = fileURLToPath(new URL("../bin/regex-for-humans.js", import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

test("one-line CLI reads the native pattern and tests the original flags", () => {
  const pattern = String.raw`/^\d{4}$/`;
  const printed = run(pattern, "2026");
  assert.equal(printed.status, 0, printed.stderr);
  assert.match(printed.stdout, /must be 4 digits/u);
  assert.match(printed.stdout, /Matched "2026" at index 0/u);
  assert.equal(printed.stdout.includes("\x1b"), false);

  const asJson = run("--json", pattern, "123");
  assert.equal(asJson.status, 0, asJson.stderr);
  assert.deepEqual(JSON.parse(asJson.stdout), { ...explain(/^\d{4}$/), test: null });

  const original = run("/^.$/", "😀");
  assert.equal(original.status, 0, original.stderr);
  assert.match(original.stdout, /any character except a line break/u);
  assert.match(original.stdout, /No match/u);
});

test("explicit reading accepts clipboard forms without needing editable rules", () => {
  const result = run("--regex", String.raw`const letter = new RegExp("^\\141$");`, "a");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /must be "a"/u);
  assert.match(result.stdout, /Matched "a"/u);

  const invalid = run("--json", "--regex", "new RegExp(work())");
  assert.equal(invalid.status, 1);
  assert.equal(JSON.parse(invalid.stderr).error.code, "CLI_ERROR");

  const long = run("--regex", "/x/", "x".repeat(2049));
  assert.equal(long.status, 1);
  assert.match(long.stderr, /2,048 UTF-16/u);
});

test("a real file wins over regex argument detection", () => {
  const directory = mkdtempSync(join(tmpdir(), "regex-for-humans-cli-"));
  const path = join(directory, "i");
  try {
    writeFileSync(path, "digit");
    for (const args of [[path], ["--", path]]) {
      const result = run(...args);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, "/\\d/u\n");
    }
  } finally {
    unlinkSync(path);
    rmdirSync(directory);
  }
});

test("one-line CLI labels Python imports and tests their converted native pattern", () => {
  const output = run("--json", "--regex", String.raw`(?P<year>\d{4})`, "٢٠٢٦");
  assert.equal(output.status, 0, output.stderr);
  const result = JSON.parse(output.stdout);
  assert.match(result.note, /Imported Python named groups/u);
  assert.deepEqual(result.test, { value: "٢٠٢٦", index: 0 });
});

test("one-line CLI reads a pasted assignment and warns about slow patterns", () => {
  for (const pasted of ["const re = /^foo$/i;", 'new RegExp("^foo$", "i")']) {
    const result = run(pasted);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /must be "foo", ignoring case/u);
  }
  assert.match(run("/^(a+)+$/").stdout, /Careful: /u);
  assert.doesNotMatch(run(String.raw`/^\d{4}$/`).stdout, /Careful/u);
});
