#!/usr/bin/env node

import { createReadStream, existsSync, readFileSync } from "node:fs";
import { stderr, stdin, stdout } from "node:process";
import { fileURLToPath } from "node:url";
import { CompileError, compile, exportRegex, regexToRules } from "../index.js";
import { escapeControls } from "../src/display.js";
import { FlavorError } from "../src/flavors.js";
import { LIMITS, validateSourceLength } from "../src/parser.js";
import { FLAVORS } from "../src/read.js";
import {
  parseRegexLiteral,
  REGEX_LITERAL_INPUT_LIMIT,
  validateRegexLiteralLength,
} from "../src/regex-literal.js";
import { checkSpeed, compareRegexes } from "../src/speed.js";
import { unwrap } from "../src/unwrap.js";
import { comparisonLines, foundLine, readingLines, speedLines, tryTexts } from "./report.js";
import { runJob } from "./run-job.js";

const usage = String.raw`Usage: regex-for-humans [options] <regex> [text]
       regex-for-humans [options] [--] [file|-]

Read a regex in plain words: what it matches, part by part, and whether a text
can freeze it. Paste a bare pattern, a /literal/, or the whole line of code from
JavaScript, Python, PHP, Go, Java, .NET, Ruby or Rust.

  regex-for-humans '/^(\w+\s?)*$/'
  regex-for-humans 're.compile(r"(?P<year>\d{4})")' "since 2026"
  regex-for-humans --compare '/^\d+$/' '/^[0-9]*$/'

Reading:
  --flavor NAME    Engine of the regex: javascript, python, php, go, java,
                   csharp, ruby or rust (detected when left out)
  --language CODE  Language of the reading: en, fr, es or zh-CN
  --compare        Find texts on which two regexes do not agree
  --regex          Treat the argument as a regex, or read one from stdin with -
  --mcp            Serve the reader to Claude Code, Codex, Cursor and other
                   MCP clients over standard input and output

Writing: turn controlled English rules, from a file or stdin, into a regex.
  --explain        Explain each generated fragment
  --ignore-case    Add the JavaScript i flag
  --dot-all        Add the JavaScript s flag
  --flags FLAGS    Select unique JavaScript d, g, i, m, s, u, v, y flags
  --target NAME    Export source code: javascript, typescript, python, rust,
                   go, java, csharp, php or ruby (target-specific syntax and flag limits)
  --reverse        Translate a slash-delimited JavaScript regex into rules

  --json           Print a result or error as JSON
  --               Treat the next argument as the input path
  --help           Show this help
  --version        Show the package version

Example (POSIX shell):
  printf 'start "ABC"\n3 digits\nend\n' | regex-for-humans
  # /^ABC\d{3}$/u

Exit codes:
  0  Success, help or version
  1  Invalid rules, input or output error
  2  Invalid command arguments
`;

const LANGUAGES = ["en", "fr", "es", "zh-CN"];

/** Does an argument that is not a file look like a regex, and not like a mistyped file name? @param {string} text */
const looksLikeRegex = (text) =>
  /[\\^$[\](){}|+*?]/u.test(text) || /^\s*\/.+\/[a-z]*\s*$/su.test(text);

/** @param {string} text @param {number} index */
const paint = (text, index) => `\x1b[${[36, 33, 32, 35, 34, 31][index % 6]}m${text}\x1b[0m`;

/** @param {string} input @param {string|undefined} text @param {import('../index.d.ts').ReadOptions} options
 * @param {{json: boolean, comparing: boolean}} how
 */
async function readRegex(input, text, options, { json, comparing }) {
  /** @param {string[]} lines */
  const print = (lines) => stdout.write(`${lines.join("\n")}\n`);
  if (comparing) {
    const { flavor, language } = options;
    const sides = { left: flavor, right: flavor, language };
    const comparison = await compareRegexes(input, text ?? "", sides, runJob);
    return print(json ? [escapeControls(JSON.stringify(comparison))] : comparisonLines(comparison));
  }
  const { reading, tried } = await tryTexts(input, text === undefined ? [] : [text], options);
  const speed = await checkSpeed(input, options, runJob);
  const found = tried[0]?.found;
  if (json) {
    const first = found?.[0] ?? null;
    const note = reading.notes.at(-1)?.message;
    return print([
      escapeControls(
        JSON.stringify({ ...reading, note, test: text === undefined ? undefined : first, speed }),
      ),
    ]);
  }
  const colored = stdout.isTTY && !("NO_COLOR" in process.env);
  print([
    ...readingLines(reading, colored ? paint : undefined),
    ...reading.notes.map(({ message }) => message),
    ...speedLines(speed),
  ]);
  if (tried[0] === undefined) return;
  if (!found) throw new Error("The regex did not finish on this text.");
  print([found.length ? `Matched ${foundLine(reading, tried[0])}.` : "No match."]);
}

function version() {
  const path = fileURLToPath(new URL("../package.json", import.meta.url));
  return JSON.parse(readFileSync(path, "utf8")).version;
}

async function main() {
  const args = process.argv.slice(2);
  let json = false;
  for (const arg of args) {
    if (arg === "--") break;
    if (arg === "--json") {
      json = true;
      break;
    }
  }
  let explain = false;
  let reverse = false;
  /** @type {string|undefined} */
  let target;
  let flags = "";
  let aliasFlags = "";
  let flagsSupplied = false;
  let optionsEnded = false;
  let explicitRegex = false;
  let forcedPath = false;
  let comparing = false;
  /** @type {import('../index.d.ts').ReadOptions} */
  const options = {};
  /** @type {string|undefined} */
  let sample;
  /** @type {string|undefined} */
  let file;

  /** @param {unknown} error */
  function reportError(error) {
    if (
      error instanceof TypeError &&
      "code" in error &&
      error.code === "ERR_ENCODING_INVALID_ENCODED_DATA"
    ) {
      error = new Error("Input must be valid UTF-8. Save the input as UTF-8 and try again.");
    }
    process.exitCode = 1;
    const index = error instanceof FlavorError ? error.index : undefined;
    if (json) {
      const detail =
        error instanceof CompileError
          ? error.toJSON()
          : {
              code: "CLI_ERROR",
              message: error instanceof Error ? error.message : String(error),
              ...(index !== undefined && { index }),
            };
      stderr.write(`${escapeControls(JSON.stringify({ error: detail }))}\n`);
    } else if (error instanceof CompileError) {
      stderr.write(
        `Line ${error.line}, column ${error.column}: ${escapeControls(error.message)}${error.hint ? `\n${escapeControls(error.hint)}` : ""}\n`,
      );
    } else {
      stderr.write(
        `${escapeControls(error instanceof FlavorError ? error.message : String(error))}\n`,
      );
      if (index !== undefined && file !== undefined) {
        const pattern = unwrap(file).pattern;
        const before = escapeControls(pattern.slice(0, index));
        stderr.write(`  ${escapeControls(pattern)}\n  ${" ".repeat([...before].length)}^\n`);
      }
    }
  }

  stdout.on("error", reportError);
  stderr.on("error", () => {
    // A broken diagnostic stream cannot report its own write failure.
    process.exitCode ||= 1;
  });

  /** @param {string} message */
  function usageError(message) {
    if (json)
      stderr.write(
        `${escapeControls(JSON.stringify({ error: { code: "CLI_USAGE", message } }))}\n`,
      );
    else stderr.write(`${escapeControls(message)}\n${usage}`);
    process.exitCode = 2;
  }

  for (let argIndex = 0; argIndex < args.length; argIndex += 1) {
    const arg = args[argIndex];
    if (!optionsEnded && arg === "--") {
      optionsEnded = true;
      continue;
    }
    if (!optionsEnded && (arg === "--help" || arg === "-h")) {
      stdout.write(usage);
      return;
    }
    if (!optionsEnded && arg === "--version") {
      stdout.write(`${version()}\n`);
      return;
    }
    if (!optionsEnded && arg === "--json") {
      json = true;
      continue;
    }
    if (!optionsEnded && arg === "--explain") {
      explain = true;
      continue;
    }
    if (!optionsEnded && arg === "--regex") {
      explicitRegex = true;
      continue;
    }
    if (!optionsEnded && arg === "--compare") {
      comparing = true;
      explicitRegex = true;
      continue;
    }
    if (!optionsEnded && arg === "--mcp") {
      if (args.length > 1) return usageError("--mcp takes no other argument.");
      const { serveMcp } = await import("./mcp.js");
      return serveMcp(version());
    }
    const choice = optionsEnded ? null : /^--(flavor|language)(?:=(.*))?$/su.exec(arg);
    if (choice) {
      const name = /** @type {"flavor"|"language"} */ (choice[1]);
      const value = choice[2] ?? args[++argIndex];
      /** @type {readonly string[]} */
      const known = name === "flavor" ? FLAVORS : LANGUAGES;
      if (!known.includes(value)) return usageError(`--${name} needs one of: ${known.join(", ")}.`);
      Object.assign(options, { [name]: value });
      continue;
    }
    if (!optionsEnded && arg === "--reverse") {
      reverse = true;
      continue;
    }
    if (!optionsEnded && arg === "--ignore-case") {
      flagsSupplied = true;
      if (!aliasFlags.includes("i")) aliasFlags += "i";
      continue;
    }
    if (!optionsEnded && arg === "--dot-all") {
      flagsSupplied = true;
      if (!aliasFlags.includes("s")) aliasFlags += "s";
      continue;
    }
    if (!optionsEnded && (arg === "--target" || arg.startsWith("--target="))) {
      const supplied = arg === "--target" ? args[++argIndex] : arg.slice("--target=".length);
      if (!supplied || supplied.startsWith("-"))
        return usageError("--target needs a source-code target name.");
      if (target !== undefined) return usageError("Only one --target is allowed.");
      target = supplied;
      continue;
    }
    if (!optionsEnded && (arg === "--flags" || arg.startsWith("--flags="))) {
      const supplied = arg === "--flags" ? args[++argIndex] : arg.slice("--flags=".length);
      if (supplied === undefined || supplied.startsWith("-"))
        return usageError("--flags needs a JavaScript flag string, such as dgimsvy.");
      flagsSupplied = true;
      flags += supplied;
      continue;
    }
    if (!optionsEnded && arg.startsWith("-") && arg !== "-") {
      return usageError(`Unknown option: ${arg}`);
    }
    if (file === undefined) {
      file = arg;
      forcedPath = optionsEnded;
    } else if (sample === undefined) sample = arg;
    else return usageError("Only one example string is allowed.");
  }

  for (const flag of aliasFlags) if (!flags.includes(flag)) flags += flag;

  const reading = options.flavor !== undefined || options.language !== undefined;
  const directRegex =
    explicitRegex ||
    (!reverse &&
      !forcedPath &&
      file !== undefined &&
      (reading || looksLikeRegex(file)) &&
      !existsSync(file));
  if (reading && !directRegex)
    return usageError("--flavor and --language need a regex argument to read.");
  if (directRegex && (reverse || explain || flagsSupplied || target !== undefined))
    return usageError(
      "Reading a regex accepts --json, --flavor, --language and an optional test text.",
    );
  if (explicitRegex && file === undefined) return usageError("--regex needs a regex argument.");
  if (comparing && sample === undefined) return usageError("--compare needs two regexes.");
  if (!directRegex && sample !== undefined) return usageError("Only one input file is allowed.");

  if (reverse && (explain || flagsSupplied || target !== undefined)) {
    return usageError(
      "--reverse cannot be combined with --explain, --ignore-case, --dot-all, --flags or --target.",
    );
  }
  if (target !== undefined && explain)
    return usageError(
      "--target cannot be combined with --explain; target spans differ from the JavaScript explanation.",
    );

  if (file === undefined && stdin.isTTY) {
    return usageError(
      reverse
        ? "Pass an input file or pipe a regex literal to standard input."
        : "Pass an input file or pipe rules to standard input.",
    );
  }

  /** @param {import("node:stream").Readable} stream */
  async function readInput(stream) {
    /** @type {string[]} */
    const chunks = [];
    let length = 0;
    const inputLimit = reverse || directRegex ? REGEX_LITERAL_INPUT_LIMIT : LIMITS.sourceLength;
    // Keep a leading BOM in source positions while rejecting malformed UTF-8.
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    for await (const chunk of stream) {
      const text = decoder.decode(chunk, { stream: true });
      length += text.length;
      if (length > inputLimit) {
        stream.destroy();
        const source = chunks.join("") + text;
        if (reverse || directRegex) validateRegexLiteralLength(source);
        else validateSourceLength(source);
      }
      chunks.push(text);
    }
    decoder.decode();
    return chunks.join("");
  }

  try {
    if (directRegex && file !== undefined) {
      const input = file === "-" ? (await readInput(stdin)).trim() : file;
      return await readRegex(input, sample, options, { json, comparing });
    }
    const input = await readInput(
      file === undefined || file === "-" ? stdin : createReadStream(file),
    );
    if (reverse) {
      const translated = regexToRules(parseRegexLiteral(input));
      if (json) stdout.write(`${escapeControls(JSON.stringify(translated))}\n`);
      else {
        stdout.write(`${translated.rules}\n`);
        if (translated.warning) stderr.write(`${translated.warning}\n`);
        if (translated.flags) {
          const options = /^[is]+$/u.test(translated.flags)
            ? [...translated.flags]
                .map((flag) => (flag === "i" ? "--ignore-case" : "--dot-all"))
                .join(" ")
            : `--flags ${translated.flags}`;
          stderr.write(
            `Compile these rules with ${options} to preserve the regex flags, or use --json.\n`,
          );
        }
      }
      return;
    }
    if (target !== undefined) {
      const result = exportRegex(input, {
        target: /** @type {import('../index.d.ts').ExportTarget} */ (target),
        flags,
      });
      stdout.write(`${json ? escapeControls(JSON.stringify(result)) : result.code}\n`);
      if (!json) {
        for (const requirement of result.requirements)
          stderr.write(`${escapeControls(requirement)}\n`);
        if (result.captures.length)
          stderr.write(`Capture mapping: ${escapeControls(JSON.stringify(result.captures))}\n`);
      }
      return;
    }
    const result = compile(input, { flags });
    if (json) {
      stdout.write(`${escapeControls(JSON.stringify(result))}\n`);
    } else {
      stdout.write(`/${escapeControls(result.source)}/${result.flags}\n`);
      if (explain) {
        for (const segment of result.segments) {
          stdout.write(
            `${segment.line}:${segment.column}  ${escapeControls(segment.source)}  ${escapeControls(segment.explanation)}\n`,
          );
        }
      }
    }
  } catch (error) {
    reportError(error);
  }
}

await main();
