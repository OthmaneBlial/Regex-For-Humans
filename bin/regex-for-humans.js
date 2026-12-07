#!/usr/bin/env node

import { createReadStream, existsSync, readFileSync } from "node:fs";
import { stderr, stdin, stdout } from "node:process";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import {
  CompileError,
  compile,
  explain as explainRegex,
  exportRegex,
  regexToRules,
} from "../index.js";
import { escapeControls } from "../src/display.js";
import { LIMITS, validateSourceLength } from "../src/parser.js";
import {
  parseRegexClipboard,
  parseRegexLiteral,
  REGEX_LITERAL_INPUT_LIMIT,
  validateRegexLiteralLength,
} from "../src/regex-literal.js";

const usage = String.raw`Usage: regex-for-humans [options] [--] [file|-]
       regex-for-humans [--json] [--regex] /pattern/flags [text]

Compile controlled English into a JavaScript regex.
Read a file or stdin; use - for stdin.
Use --reverse to translate a slash-delimited regex back into rules.

Options:
  --json         Print a result or error as JSON
  --reverse      Translate a JavaScript regex literal into rules
  --regex        Read the argument as a regex, including bare or quoted patterns
  --explain      Explain each generated fragment
  --ignore-case  Add the JavaScript i flag
  --dot-all      Add the JavaScript s flag
  --flags FLAGS  Select unique JavaScript d, g, i, m, s, u, v, y flags
  --target NAME  Export source code: javascript, typescript, python, rust,
                 go, java, csharp, php or ruby (target-specific syntax and flag limits)
  --             Treat the next argument as the input path
  --help         Show this help
  --version      Show the package version

Example (POSIX shell):
  printf 'start "ABC"\n3 digits\nend\n' | regex-for-humans
  # /^ABC\d{3}$/u

Exit codes:
  0  Success, help or version
  1  Invalid rules, input or output error
  2  Invalid command arguments
`;

/** @param {string} source @param {string} flags @param {string} sample
 * @returns {Promise<{value: string, index: number}|null>}
 */
function checkExample(source, flags, sample) {
  if (sample.length > 2048) throw new Error("Keep test text within 2,048 UTF-16 code units.");
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./regex-check-worker.js", import.meta.url), {
      workerData: { source, flags, sample },
    });
    const timer = setTimeout(() => {
      void worker.terminate();
      reject(new Error("Testing stopped after 1.2 seconds."));
    }, 1200);
    worker.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    worker.once("message", (match) => {
      clearTimeout(timer);
      resolve(match);
    });
    worker.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("The test worker stopped before returning a result."));
    });
  });
}

/** @param {import('../index.d.ts').RegexExplanation} result */
function printReading(result) {
  const withColor = stdout.isTTY && !("NO_COLOR" in process.env);
  /** @param {string} text @param {number} index */
  const fragment = (text, index) => {
    const safe = escapeControls(text);
    return withColor ? `\x1b[${[36, 33, 32, 35, 34, 31][index % 6]}m${safe}\x1b[0m` : safe;
  };
  stdout.write(
    `/${result.fragments.map(({ source }, index) => fragment(source, index)).join("")}/${result.flags}\n`,
  );
  stdout.write(`${escapeControls(result.summary)}\n`);
  const width = Math.min(
    20,
    Math.max(...result.fragments.map(({ source }) => escapeControls(source).length)),
  );
  result.fragments.forEach(({ source, meaning }, index) => {
    const safe = escapeControls(source);
    if (safe.length > width) stdout.write(`  ${fragment(source, index)}\n  `);
    else stdout.write(`  ${fragment(source, index)}${" ".repeat(width - safe.length + 2)}`);
    stdout.write(`→ ${escapeControls(meaning)}\n`);
  });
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
    if (json) {
      const detail =
        error instanceof CompileError
          ? error.toJSON()
          : {
              code: "CLI_ERROR",
              message: error instanceof Error ? error.message : String(error),
            };
      stderr.write(`${escapeControls(JSON.stringify({ error: detail }))}\n`);
    } else if (error instanceof CompileError) {
      stderr.write(
        `Line ${error.line}, column ${error.column}: ${escapeControls(error.message)}${error.hint ? `\n${escapeControls(error.hint)}` : ""}\n`,
      );
    } else {
      stderr.write(`${escapeControls(String(error))}\n`);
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
      const packagePath = fileURLToPath(new URL("../package.json", import.meta.url));
      stdout.write(`${JSON.parse(readFileSync(packagePath, "utf8")).version}\n`);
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

  const directRegex =
    explicitRegex ||
    (!reverse &&
      !forcedPath &&
      file !== undefined &&
      /^\/[\s\S]*\/[dgimsuvy]*$/u.test(file) &&
      !existsSync(file));
  if (directRegex && (reverse || explain || flagsSupplied || target !== undefined))
    return usageError("Reading a regex argument accepts --json and an optional test string.");
  if (explicitRegex && file === undefined) return usageError("--regex needs a regex argument.");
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
    const inputLimit = reverse ? REGEX_LITERAL_INPUT_LIMIT : LIMITS.sourceLength;
    // Keep a leading BOM in source positions while rejecting malformed UTF-8.
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    for await (const chunk of stream) {
      const text = decoder.decode(chunk, { stream: true });
      length += text.length;
      if (length > inputLimit) {
        stream.destroy();
        const source = chunks.join("") + text;
        if (reverse) validateRegexLiteralLength(source);
        else validateSourceLength(source);
      }
      chunks.push(text);
    }
    decoder.decode();
    return chunks.join("");
  }

  try {
    if (directRegex && file !== undefined) {
      const { regex, form } = parseRegexClipboard(file);
      const reading = explainRegex(regex);
      const checked =
        sample === undefined
          ? undefined
          : await checkExample(reading.source, reading.flags, sample);
      const note =
        form === "python-raw" ? "Read as a JavaScript regex from a Python raw string." : undefined;
      if (json) {
        stdout.write(`${escapeControls(JSON.stringify({ ...reading, note, test: checked }))}\n`);
      } else {
        printReading(reading);
        if (note) stdout.write(`${note}\n`);
        if (checked === null) stdout.write("No match.\n");
        else if (checked)
          stdout.write(
            `Matched ${escapeControls(JSON.stringify(checked.value))} at index ${checked.index}.\n`,
          );
      }
      return;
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
