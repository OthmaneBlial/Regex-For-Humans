import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline";
import { FLAVORS, read } from "../src/read.js";
import { checkSpeed, compareRegexes } from "../src/speed.js";
import {
  comparisonLines,
  foundLine,
  labelOf,
  readingLines,
  speedLines,
  tryTexts,
} from "./report.js";
import { runJob } from "./run-job.js";

/** A Model Context Protocol server over standard input and output, for clients from both sides of
 * the 2026-07-28 revision: older ones open with `initialize`, newer ones describe each request.
 */
const MODERN = ["2026-07-28"];
const LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const INSTRUCTIONS =
  "Check a regex before you use it: explain_regex says what it really matches and whether a text can freeze it, test_regex runs it, compare_regexes shows where a rewrite behaves differently. Everything runs on this computer.";

const regex = {
  type: "string",
  description:
    'The regex: a bare pattern, a /literal/flags, or the whole line of code, such as re.compile(r"^\\d+$", re.I).',
};
const flavor = {
  type: "string",
  enum: [...FLAVORS],
  description: "The engine that will run it. Detected from the syntax or the code when left out.",
};
const texts = (/** @type {string} */ description) => ({
  type: "array",
  items: { type: "string", maxLength: 10_000 },
  maxItems: 50,
  description,
});
const annotations = { readOnlyHint: true, idempotentHint: true, openWorldHint: false };

/** @type {{name: string, title: string, description: string, inputSchema: any, call: (input: any) => Promise<string[]>}[]} */
const TOOLS = [
  {
    name: "explain_regex",
    title: "Explain a regex",
    description:
      "Say in plain words what a regex matches, part by part, how its engine differs from others, and whether some text makes it slow (ReDoS), with a tested fix when there is one. Use it before writing a regex into code and when you review one.",
    inputSchema: {
      type: "object",
      properties: {
        regex,
        flavor,
        language: {
          type: "string",
          enum: ["en", "fr", "es", "zh-CN"],
          description: "Language of the explanation. English when left out.",
        },
      },
      required: ["regex"],
      additionalProperties: false,
    },
    async call({ regex: input, flavor: chosen, language }) {
      const options = { flavor: chosen, language };
      const reading = read(input, options);
      const speed = await checkSpeed(input, options, runJob);
      const others = reading.candidates.filter((name) => name !== reading.flavor).map(labelOf);
      return [
        ...readingLines(reading),
        ...(reading.detected === "default" && others.length
          ? [`Read as ${labelOf(reading.flavor)}. Also valid in: ${others.join(", ")}.`]
          : []),
        ...reading.notes.map(({ message }) => message),
        ...speedLines(speed),
      ];
    },
  },
  {
    name: "test_regex",
    title: "Test a regex",
    description:
      "Run a regex on texts and list what it finds, with its captures. Texts in should_match must contain a match, texts in should_not_match must not. A regex that hangs is stopped and reported.",
    inputSchema: {
      type: "object",
      properties: {
        regex,
        flavor,
        should_match: texts("Texts in which the regex must find something."),
        should_not_match: texts(
          "Texts in which it must find nothing: near misses are the useful ones.",
        ),
      },
      required: ["regex"],
      additionalProperties: false,
    },
    async call({ regex: input, flavor: chosen, should_match = [], should_not_match = [] }) {
      const all = [...should_match, ...should_not_match];
      if (!all.length)
        throw new Error("Give at least one text in should_match or should_not_match.");
      const { reading, tried } = await tryTexts(input, all, { flavor: chosen });
      let right = 0;
      const lines = tried.map((attempt, index) => {
        const wanted = index < should_match.length;
        const ok = attempt.found !== null && attempt.found.length > 0 === wanted;
        if (ok) right++;
        return `${ok ? "ok  " : "FAIL"} ${JSON.stringify(attempt.text)}: ${foundLine(reading, attempt)}`;
      });
      return [
        `${right} of ${all.length} texts behave as expected.`,
        ...lines,
        ...reading.notes.map(({ message }) => message),
      ];
    },
  },
  {
    name: "compare_regexes",
    title: "Compare two regexes",
    description:
      "Look for texts on which two regexes do not find the same thing, shortest first. Use it after rewriting or simplifying a regex, or when porting one to another language.",
    inputSchema: {
      type: "object",
      properties: {
        first: regex,
        second: regex,
        first_flavor: flavor,
        second_flavor: flavor,
      },
      required: ["first", "second"],
      additionalProperties: false,
    },
    async call({ first, second, first_flavor, second_flavor }) {
      return comparisonLines(
        await compareRegexes(first, second, { left: first_flavor, right: second_flavor }, runJob),
      );
    },
  },
];

/** What is wrong with the arguments, in words the caller can act on. @param {any} schema @param {any} input */
function problem(schema, input) {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return "The arguments must be an object.";
  for (const name of schema.required) if (!(name in input)) return `"${name}" is missing.`;
  for (const [name, value] of Object.entries(input)) {
    const rule = Object.hasOwn(schema.properties, name) ? schema.properties[name] : undefined;
    if (!rule) return `Unknown argument "${name}".`;
    if (rule.type === "string" && typeof value !== "string") return `"${name}" must be a string.`;
    if (rule.enum && !rule.enum.includes(value))
      return `"${name}" must be one of: ${rule.enum.join(", ")}.`;
    if (rule.type === "array") {
      if (!Array.isArray(value) || value.some((text) => typeof text !== "string"))
        return `"${name}" must be a list of strings.`;
      if (value.length > rule.maxItems) return `"${name}" takes at most ${rule.maxItems} texts.`;
      if (value.some((text) => text.length > rule.items.maxLength))
        return `Texts in "${name}" cannot exceed ${rule.items.maxLength} characters.`;
    }
  }
  return undefined;
}

class RpcError extends Error {
  /** @param {number} code @param {string} message @param {unknown} [data] */
  constructor(code, message, data) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

/** @param {string} version The package version */
export function serveMcp(version) {
  const serverInfo = { name: "regex-for-humans", title: "Regex For Humans", version };
  const complete = {
    resultType: "complete",
    _meta: { "io.modelcontextprotocol/serverInfo": serverInfo },
  };
  // Nothing here changes while the server runs, or from one user to the next.
  const cacheable = { ttlMs: 86_400_000, cacheScope: "public" };
  const capabilities = { tools: {} };

  /** @param {string} method @param {any} params */
  async function answer(method, params) {
    const asked = params?._meta?.["io.modelcontextprotocol/protocolVersion"];
    if (asked !== undefined && !MODERN.includes(asked))
      throw new RpcError(-32022, "Unsupported protocol version", {
        supported: [...MODERN, ...LEGACY],
        requested: asked,
      });
    switch (method) {
      case "initialize":
        return {
          protocolVersion: LEGACY.includes(params?.protocolVersion)
            ? params.protocolVersion
            : LEGACY[0],
          capabilities,
          serverInfo,
          instructions: INSTRUCTIONS,
        };
      case "server/discover":
        return {
          ...complete,
          supportedVersions: [...MODERN, ...LEGACY],
          capabilities,
          instructions: INSTRUCTIONS,
          ...cacheable,
        };
      case "ping":
        return {};
      case "tools/list":
        return {
          ...complete,
          tools: TOOLS.map(({ call, ...tool }) => ({ ...tool, annotations })),
          ...cacheable,
        };
      case "tools/call": {
        const tool = TOOLS.find(({ name }) => name === params?.name);
        if (!tool) throw new RpcError(-32602, `Unknown tool: ${params?.name}`);
        const input = params.arguments ?? {};
        try {
          const wrong = problem(tool.inputSchema, input);
          if (wrong) throw new Error(wrong);
          const text = (await tool.call(input)).join("\n");
          return { ...complete, content: [{ type: "text", text }], isError: false };
        } catch (error) {
          // The model can correct a bad pattern, so it gets the reason as a result.
          const { message, index } = /** @type {Error & {index?: number}} */ (error);
          const text = index === undefined ? message : `${message} (at character ${index + 1})`;
          return { ...complete, content: [{ type: "text", text }], isError: true };
        }
      }
      default:
        throw new RpcError(-32601, `Method not found: ${method}`);
    }
  }

  const send = (/** @type {object} */ message) =>
    stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);

  createInterface({ input: stdin }).on("line", async (line) => {
    if (!line.trim()) return;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      send({ id: null, error: { code: -32700, message: "Parse error" } });
      return;
    }
    const { id, method, params } = message ?? {};
    // Notifications ask for no answer, and this server never sends requests of its own.
    if (id === undefined && typeof method === "string") return;
    if (typeof method !== "string") {
      send({ id: id ?? null, error: { code: -32600, message: "Invalid request" } });
      return;
    }
    try {
      send({ id, result: await answer(method, params) });
    } catch (error) {
      const { code = -32603, message: text, data } = /** @type {RpcError} */ (error);
      send({ id, error: { code, message: text, ...(data !== undefined && { data }) } });
    }
  });
}
