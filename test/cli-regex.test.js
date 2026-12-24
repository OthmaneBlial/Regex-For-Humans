import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { read } from "../index.js";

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
  const { speed, test: tested, ...reading } = JSON.parse(asJson.stdout);
  assert.deepEqual(reading, read(pattern));
  assert.equal(tested, null);
  assert.equal(speed.status, "ok");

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

  const slow = run("--regex", "/^(a+)+$/", `${"a".repeat(40)}!`);
  assert.equal(slow.status, 1);
  assert.match(slow.stderr, /did not finish/u);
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

test("one-line CLI reads other engines and tests an equivalent pattern", () => {
  const output = run("--json", String.raw`(?P<year>\d{4})`, "٢٠٢٦");
  assert.equal(output.status, 0, output.stderr);
  const result = JSON.parse(output.stdout);
  assert.equal(result.flavor, "python");
  assert.match(result.note, /This is a Python pattern/u);
  assert.deepEqual(result.test, { value: "٢٠٢٦", index: 0, captures: ["٢٠٢٦"] });

  const code = run(String.raw`preg_match('~^(?<key>\w++)=~i', $line)`, "Name=1");
  assert.match(code.stdout, /^PHP \(PCRE\): \^\(\?<key>/u);
  assert.match(code.stdout, /Matched "Name=" at index 0 \(key="Name"\)/u);

  const chosen = run("--flavor", "ruby", "--language=fr", "^a$");
  assert.match(chosen.stdout, /^Ruby: \^a\$\n.*ligne/u);
  assert.equal(run("--flavor", "perl6", "a+").status, 2);
  assert.equal(run("--flavor", "go").status, 2);
});

test("one-line CLI reads a pasted assignment and proves slow patterns", () => {
  for (const pasted of ["const re = /^foo$/i;", 'new RegExp("^foo$", "i")']) {
    const result = run(pasted);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /must be "foo", ignoring case/u);
  }
  const slow = run("/^(a+)+$/").stdout;
  assert.match(slow, /Slow: .*\n {2}"a" × \d+ \+ "!"\n/u);
  assert.match(slow, /\n {2}\/\^\(a\+\)\$\/\n$/u);
  assert.doesNotMatch(run(String.raw`/^\d{4}$/`).stdout, /Slow/u);
});

test("one-line CLI compares two regexes and points at a syntax error", () => {
  const compared = run("--compare", "/^ab?$/", "/^a$/");
  assert.equal(compared.status, 0, compared.stderr);
  assert.match(compared.stdout, /"ab": first finds "ab", second no match/u);
  assert.equal(run("--compare", "/a/").status, 2);

  const broken = run("a(bc");
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not closed\.\n {2}a\(bc\n {3}\^\n$/u);
  assert.match(run("missing.txt").stderr, /ENOENT/u);

  const piped = spawnSync(process.execPath, [cli, "--regex", "-"], {
    input: String.raw`re.compile(r"^\d+$")`,
    encoding: "utf8",
  });
  assert.match(piped.stdout, /^Python: /u);
});
