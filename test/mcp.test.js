import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import test from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../bin/regex-for-humans.js", import.meta.url));
const raw = String.raw;
const modern = { "io.modelcontextprotocol/protocolVersion": "2026-07-28" };

/** @param {import('node:test').TestContext} t */
function connect(t) {
  const server = spawn(process.execPath, [cli, "--mcp"], { stdio: ["pipe", "pipe", "inherit"] });
  t.after(() => server.kill());
  /** @type {Map<unknown, (message: any) => void>} */
  const waiting = new Map();
  createInterface({ input: server.stdout }).on("line", (line) => {
    const message = JSON.parse(line);
    assert.equal(message.jsonrpc, "2.0");
    waiting.get(message.id)?.(message);
  });
  let last = 0;
  return {
    server,
    /** @param {string} line @param {unknown} id @returns {Promise<any>} */
    raw: (line, id) =>
      new Promise((resolve) => {
        waiting.set(id, resolve);
        server.stdin.write(`${line}\n`);
      }),
    /** @param {string} method @param {object} [params] */
    ask(method, params) {
      const id = ++last;
      return this.raw(JSON.stringify({ jsonrpc: "2.0", id, method, params }), id);
    },
    /** @param {string} name @param {object} input @returns {Promise<{text: string, isError: boolean}>} */
    async call(name, input) {
      const { result } = await this.ask("tools/call", { name, arguments: input });
      return { text: result.content[0].text, isError: result.isError };
    },
  };
}

test("the MCP server answers clients with and without the initialize handshake", async (t) => {
  const client = connect(t);
  const opened = await client.ask("initialize", { protocolVersion: "2025-06-18" });
  assert.equal(opened.result.protocolVersion, "2025-06-18");
  assert.equal(opened.result.serverInfo.name, "regex-for-humans");
  client.server.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  assert.equal(
    (await client.ask("initialize", { protocolVersion: "1999-01-01" })).result.protocolVersion,
    "2025-11-25",
  );

  const { result } = await client.ask("server/discover", { _meta: modern });
  assert.equal(result.resultType, "complete");
  assert.ok(result.supportedVersions.includes("2026-07-28"));
  const listed = (await client.ask("tools/list", { _meta: modern })).result;
  assert.equal(listed.cacheScope, "public");
  assert.deepEqual(
    listed.tools.map((/** @type {any} */ { name }) => name),
    ["explain_regex", "test_regex", "compare_regexes"],
  );

  const old = await client.ask("tools/list", {
    _meta: { "io.modelcontextprotocol/protocolVersion": "1900-01-01" },
  });
  assert.equal(old.error.code, -32022);
  assert.deepEqual(old.error.data.requested, "1900-01-01");
  assert.equal((await client.ask("prompts/list")).error.code, -32601);
  assert.equal((await client.ask("tools/call", { name: "nope" })).error.code, -32602);
  assert.equal((await client.raw("{broken", null)).error.code, -32700);
});

test("an assistant can explain, test and compare a regex", async (t) => {
  const client = connect(t);
  const explained = await client.call("explain_regex", { regex: raw`re.match(r"^(\w+\s?)*$", s)` });
  assert.match(explained.text, /^Python: \^/u);
  assert.match(explained.text, /The whole text must be/u);
  assert.match(explained.text, /still running after 1 second|busy for/u);
  assert.match(explained.text, /\^\(\?:\\w\+\\s\(\?=\\w\)\)\*\(\\w\+\\s\?\)\?\$/u);

  const plain = await client.call("explain_regex", { regex: raw`^\d+$`, language: "fr" });
  assert.match(plain.text, /Le texte entier doit être/u);
  assert.match(plain.text, /Also valid in: Python/u);

  const tested = await client.call("test_regex", {
    regex: raw`/^(?<year>\d{4})$/`,
    should_match: ["2026", "26"],
    should_not_match: ["2026-12"],
  });
  assert.match(tested.text, /^2 of 3 texts behave as expected\./u);
  assert.match(tested.text, /ok {3}"2026": "2026" at index 0 \(year="2026"\)/u);
  assert.match(tested.text, /FAIL "26": no match/u);

  const compared = await client.call("compare_regexes", { first: "/^ab?$/", second: "/^a$/" });
  assert.match(compared.text, /"ab": first finds "ab", second no match/u);
});

test("mistakes come back as results the assistant can correct", async (t) => {
  const client = connect(t);
  for (const [name, input, message] of /** @type {const} */ ([
    ["explain_regex", { regex: "(abc" }, /not closed.*character 1/u],
    ["explain_regex", {}, /"regex" is missing/u],
    ["explain_regex", { regex: "a", flavor: "perl" }, /must be one of/u],
    ["test_regex", { regex: "a" }, /at least one text/u],
    ["test_regex", { regex: "a", should_match: "a" }, /list of strings/u],
    ["test_regex", { regex: raw`preg_match('/(?R)?/', $x)`, should_match: ["a"] }, /cannot run/u],
    ["compare_regexes", { first: "a", second: "b", third: "c" }, /Unknown argument "third"/u],
  ])) {
    const result = await client.call(name, input);
    assert.equal(result.isError, true, JSON.stringify(input));
    assert.match(result.text, message);
  }
  const slow = await client.call("test_regex", {
    regex: "/^(a+)+$/",
    should_match: ["aaa", `${"a".repeat(40)}!`],
  });
  assert.match(slow.text, /^1 of 2/u);
  assert.match(slow.text, /did not finish/u);
});
