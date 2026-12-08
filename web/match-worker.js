import { escapeControls, quoteText } from "../src/display.js";
import { LIMITS } from "../src/limits.js";
import { expectationChecks, readExpectation } from "./expectations.js";
import { OUTPUT_LIMIT_MESSAGE, OUTPUT_LIMITS, OutputBudget } from "./output-budget.js";
import { replaceBounded } from "./replacement.js";

/** @typedef {import("./worker-protocol.d.ts").TestRequest} TestRequest */
/** @typedef {import("./worker-protocol.d.ts").WorkerReply} WorkerReply */
/** @typedef {import("./worker-protocol.d.ts").MatchDetail} MatchDetail */

const MAX_CASES = 100;
const MAX_TEXT_LENGTH = 2048;
const MAX_MATCHES = 100;

/** @param {MessageEvent<TestRequest>} event */
self.onmessage = async (event) => {
  const { id, source, flags, mode, cases, captureCount, diagnose } = event.data ?? {};
  try {
    if (
      typeof source !== "string" ||
      source.length > LIMITS.regexSourceLength ||
      typeof flags !== "string" ||
      !/^(?:d)?(?:g)?(?:i)?(?:m)?(?:s)?(?:u|v)(?:y)?$/u.test(flags)
    ) {
      throw new Error("Invalid regex test request.");
    }
    if (!Array.isArray(cases) || cases.length > MAX_CASES || !["full", "search"].includes(mode)) {
      throw new Error("Invalid example test request.");
    }
    if (
      diagnose !== undefined &&
      ((diagnose !== true && diagnose !== "repeat") || cases.length !== 1)
    )
      throw new Error("Diagnose one example at a time.");
    if (diagnose === "repeat" && (mode !== "search" || !/[gy]/u.test(flags)))
      throw new Error("Check repeated calls with the global or sticky flag.");
    if (
      captureCount !== undefined &&
      (!Number.isSafeInteger(captureCount) || captureCount < 0 || captureCount > 100)
    ) {
      throw new Error("Invalid capture metadata.");
    }
    // Reject the whole batch before an earlier example can start expensive matching.
    const ids = new Set();
    const expectations = new Map();
    for (const sample of cases) {
      if (
        sample === null ||
        typeof sample !== "object" ||
        Array.isArray(sample) ||
        !Number.isSafeInteger(sample.id) ||
        ids.has(sample.id) ||
        typeof sample.text !== "string" ||
        sample.text.length > MAX_TEXT_LENGTH ||
        typeof sample.expected !== "boolean"
      ) {
        throw new Error("An example is too long or invalid.");
      }
      ids.add(sample.id);
      const expected = readExpectation(sample.expect);
      if (
        captureCount === undefined &&
        (expected?.spans !== undefined || expected?.captures !== undefined)
      )
        throw new Error("Detailed match expectations require capture metadata.");
      expectations.set(sample.id, expected);
    }
    const diagnostics = diagnose ? await import("./match-diagnosis.js") : undefined;
    const explore = captureCount !== undefined;
    let indicesAvailable = false;
    if (explore) {
      try {
        // biome-ignore lint/complexity/useRegexLiterals: Older engines must parse the worker before this feature probe.
        indicesAvailable = new RegExp("", "d").hasIndices;
      } catch {
        // Older engines can report capture values without guessing their positions.
      }
    }
    const testFlags = [...new Set(`${indicesAvailable ? "d" : ""}${flags}`)].sort().join("");
    const searchFlags = [...new Set(`${explore && mode === "search" ? "g" : ""}${testFlags}`)]
      .sort()
      .join("");
    const expression = new RegExp(source, searchFlags);
    // A strict input end still applies when line mode enables the m flag.
    const fullExpression =
      mode === "full" ? new RegExp(`^(?:${source})(?![\\s\\S])`, testFlags) : null;
    const budget = new OutputBudget();
    const results = cases.map((sample) => {
      expression.lastIndex = 0;
      if (fullExpression) fullExpression.lastIndex = 0;
      let match = expression.exec(sample.text);
      if (fullExpression && match?.index === 0 && match[0].length !== sample.text.length) {
        const complete = fullExpression.exec(sample.text);
        if (complete?.index === 0) match = complete;
      }
      const actual =
        mode === "search"
          ? match !== null
          : match !== null && match.index === 0 && match[0].length === sample.text.length;
      let detail = match ? `Matched ${quoteText(match[0])} at ${match.index}` : "No match";
      if (match && !actual)
        detail = `Found ${quoteText(match[0])} at ${match.index}, not the entire string`;
      if (!budget.add(0, 0, detail.length)) throw new Error(OUTPUT_LIMIT_MESSAGE);
      /** @type {MatchDetail[]} */
      const matches = [];
      if (explore) {
        let next = match;
        while (next && matches.length < MAX_MATCHES) {
          if (next.length !== captureCount + 1) throw new Error("Invalid capture metadata.");
          const current = next;
          if (
            !budget.add(
              1,
              captureCount,
              current.reduce((length, value) => length + (value?.length ?? 0), 0),
            )
          )
            throw new Error(OUTPUT_LIMIT_MESSAGE);
          matches.push({
            value: current[0],
            range: { start: current.index, end: current.index + current[0].length },
            captures: current.slice(1).map((value, index) => {
              const range = current.indices?.[index + 1];
              return {
                value: value ?? null,
                range: range ? { start: range[0], end: range[1] } : null,
              };
            }),
          });
          if (mode !== "search" || matches.length === MAX_MATCHES) break;
          // Advance empty Unicode matches by a code point, including past the input end.
          if (current[0].length === 0)
            expression.lastIndex +=
              (sample.text.codePointAt(expression.lastIndex) ?? 0) > 0xffff ? 2 : 1;
          next = expression.exec(sample.text);
        }
      }
      const expected = expectations.get(sample.id);
      const preciseMatches = expected?.spans !== undefined || expected?.captures !== undefined;
      let matchesTruncated = false;
      if (preciseMatches && mode === "search" && matches.length === MAX_MATCHES && match) {
        const last = matches.at(-1);
        if (last?.value === "")
          expression.lastIndex +=
            (sample.text.codePointAt(expression.lastIndex) ?? 0) > 0xffff ? 2 : 1;
        matchesTruncated = expression.exec(sample.text) !== null;
      }
      const replacement =
        expected?.replacement === undefined
          ? undefined
          : replaceBounded(source, flags, sample.text, expected.replacement.template);
      if (!budget.add(0, 0, replacement?.length ?? 0)) throw new Error(OUTPUT_LIMIT_MESSAGE);
      const checks =
        expected === undefined
          ? undefined
          : expectationChecks(expected, matches, replacement, !matchesTruncated);
      const pass = actual === sample.expected && Object.values(checks ?? {}).every(Boolean);
      /** @type {import("./worker-protocol.d.ts").Diagnosis | undefined} */
      let diagnosis;
      if (diagnostics) {
        if (diagnose === "repeat") {
          diagnosis = { repeat: diagnostics.testTwice(new RegExp(source, flags), sample.text) };
        } else {
          diagnosis = pass
            ? {}
            : diagnostics.diagnoseMatch(
                new RegExp(source, flags),
                mode,
                { ...sample, expect: expected },
                actual,
              );
        }
      }
      return {
        id: sample.id,
        actual,
        pass,
        detail,
        matchRange: match ? { start: match.index, end: match.index + match[0].length } : null,
        ...(checks === undefined ? {} : { checks }),
        ...(replacement === undefined ? {} : { replacement }),
        ...(preciseMatches ? { matchesTruncated } : {}),
        ...(diagnosis ? { diagnosis } : {}),
        ...(explore
          ? {
              matches,
              indicesAvailable,
              limitReached: mode === "search" && matches.length === MAX_MATCHES,
            }
          : {}),
      };
    });
    /** @type {WorkerReply} */
    const reply = { id, results };
    self.postMessage(reply);
  } catch (error) {
    const message = escapeControls(error instanceof Error ? error.message : String(error));
    /** @type {WorkerReply} */
    const reply = {
      id,
      error: message.length <= OUTPUT_LIMITS.text ? message : OUTPUT_LIMIT_MESSAGE,
    };
    self.postMessage(reply);
  }
};

self.postMessage("ready");
