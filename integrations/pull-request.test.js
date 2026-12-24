import assert from "node:assert/strict";
import test from "node:test";
import { reviewPullRequest } from "./github-review.js";
import { regexLiterals } from "./javascript-regex.js";
import { changedRegexes, REVIEW_MARKER, renderReview } from "./pull-request-review.js";

const before = String.raw`const code = /^[A-Z]{2}-\d{4}$/;`;
const after = String.raw`const code = /^[A-Z]{2}-\d{4}$/i;`;
const patch = `@@ -1 +1 @@\n-${before}\n+${after}`;
const pattern = String.raw`/^[A-Z]{2}-\d{4}$/i`;
const path = "src/validate.ts";
const head = "a".repeat(40);
const base = "b".repeat(40);
const blob = "c".repeat(40);
const repository = "example/project";

test("JavaScript and TypeScript syntax separates literals from division, strings and comments", () => {
  const source = `${before}\nconst div = 8 / 2 / 4;\nconst string = '/fake/'; // /comment/\nconst node = <input pattern={/hello/} />;`;
  const literals = regexLiterals("client.tsx", source);
  assert.deepEqual(
    literals.map(({ literal, line }) => [literal, line]),
    [
      [pattern.slice(0, -1), 1],
      ["/hello/", 4],
    ],
  );
  assert.equal(source.slice(literals[1].start, literals[1].end), "/hello/");
  assert.deepEqual(regexLiterals("client.ts", "const invalid = (/a/"), []);
});

test("a unified diff finds only real regex changes and compares the original flags", async () => {
  const changes = changedRegexes({ path, patch, after });
  assert.deepEqual(
    changes.map(({ code, previous }) => [code, previous?.code]),
    [[pattern, pattern.slice(0, -1)]],
  );
  assert.deepEqual(changedRegexes({ path, patch, after: after.replace("code", "different") }), []);
  assert.deepEqual(changedRegexes({ path, patch: `${patch.replace(/ @@/u, ",2 @@")}`, after }), []);
  const unchanged = `@@ -1 +1 @@\n-${before}\n+${before.replace("code", "other")}`;
  assert.deepEqual(
    changedRegexes({ path, patch: unchanged, after: before.replace("code", "other") }),
    [],
  );
  const report = await renderReview([{ path: "src/<@name>.ts", patch, after }], head);
  assert.match(report, /1 changed regex/u);
  assert.match(report, /\*\*Matches:\*\*/u);
  assert.match(report, /\*\*Does not match:\*\*/u);
  assert.match(report, /found nothing before, finds .* now/u);
  assert.ok(report.includes("src/&#60;&#64;name&#62;.ts:1"));
  assert.doesNotMatch(report, /<@name>/u);
});

test("other languages are reviewed, with slow patterns and a tested fix", async () => {
  const before = 'import re\nCODE = re.compile(r"^\\d+$")\n';
  const after = 'import re\nCODE = re.compile(r"^(\\d+,?)+$")\n';
  const patch = `@@ -1,2 +1,2 @@\n import re\n-${before.split("\n")[1]}\n+${after.split("\n")[1]}\n`;
  const report = await renderReview([{ path: "app/rules.py", patch, after }], head);
  assert.match(report, /app\/rules\.py:2/u);
  assert.match(report, /still running after 1 second|busy for/u);
  assert.match(report, /\*\*Faster:\*\* <code>re\.compile/u);
  assert.match(report, /\*\*Python:\*\* .*final line break/u);
  assert.equal(
    await renderReview([{ path: "notes.txt", patch, after }], head),
    "",
    "text files are left alone",
  );
});

function mockReview({ fork = false, existing, latest = head, files } = {}) {
  const writes = [];
  const summaries = [];
  return {
    writes,
    summaries,
    run: () =>
      reviewPullRequest({
        event: {
          pull_request: {
            number: 42,
            head: { sha: head, repo: { full_name: fork ? "fork/project" : repository } },
            base: { sha: base },
          },
        },
        repository,
        summary: async (body) => {
          summaries.push(body);
        },
        request: async (route, update) => {
          if (update) {
            writes.push({ route, ...update });
            return {};
          }
          if (route.endsWith("/pulls/42")) return { head: { sha: latest } };
          if (route.includes("/files?"))
            return files ?? [{ filename: path, status: "modified", sha: blob, patch }];
          if (route.endsWith(`/git/blobs/${blob}`))
            return {
              encoding: "base64",
              size: Buffer.byteLength(after),
              content: Buffer.from(after).toString("base64"),
            };
          if (route.includes("/comments?")) return existing ? [existing] : [];
          throw new Error(`Unexpected API request ${route}`);
        },
      }),
  };
}

test("forks get a job summary while internal pull requests get one reusable comment", async () => {
  const fork = mockReview({ fork: true });
  await fork.run();
  assert.deepEqual(fork.writes, []);
  assert.match(fork.summaries[0], /found nothing before/u);
  const first = mockReview();
  await first.run();
  assert.equal(first.writes.length, 1);
  assert.equal(first.writes[0].method, "POST");
  const update = mockReview({
    existing: { id: 8, user: { login: "github-actions[bot]" }, body: `${REVIEW_MARKER}\nOld` },
  });
  await update.run();
  assert.equal(update.writes.length, 1);
  assert.equal(update.writes[0].method, "PATCH");
  assert.equal(update.writes[0].route, `/repos/${repository}/issues/comments/8`);
  for (const skipped of [
    mockReview({ latest: base }),
    mockReview({ files: [] }),
    mockReview({
      existing: { id: 8, user: { login: "github-actions[bot]" }, body: first.writes[0].body },
    }),
  ]) {
    await skipped.run();
    assert.deepEqual(skipped.writes, []);
    assert.deepEqual(skipped.summaries, []);
  }
});
