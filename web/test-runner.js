import { expectationChecks, readExpectation } from "./expectations.js";
import { OUTPUT_LIMITS, OutputBudget } from "./output-budget.js";

/** @typedef {import("./worker-protocol.d.ts").TestPayload} TestPayload */
/** @typedef {import("./worker-protocol.d.ts").TestRequest} TestRequest */
/** @typedef {import("./worker-protocol.d.ts").TestResult} TestResult */
/** @typedef {import("./worker-protocol.d.ts").WorkerReply} WorkerReply */
/** @typedef {import("./worker-protocol.d.ts").MatchRange} MatchRange */
/** @typedef {import("./worker-protocol.d.ts").MatchMode} MatchMode */
/** @typedef {import("./worker-protocol.d.ts").Diagnosis} Diagnosis */
/** @typedef {"CANCELLED" | "TIMEOUT" | "WORKER_ERROR"} TestRunErrorCode */

/** @param {Diagnosis} value @param {string} source @param {number} length
 * @param {boolean | undefined} firstCall
 */
function validDiagnosis(value, source, length, firstCall) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const { progress, wordBoundaryAt, fix, repeat } = value;
  if (firstCall !== undefined)
    return (
      !!repeat &&
      typeof repeat === "object" &&
      !Array.isArray(repeat) &&
      progress === undefined &&
      wordBoundaryAt === undefined &&
      fix === undefined &&
      repeat.first === firstCall &&
      Number.isSafeInteger(repeat.secondStart) &&
      repeat.secondStart >= 0 &&
      repeat.secondStart <= length &&
      typeof repeat.second === "boolean"
    );
  if (repeat !== undefined) return false;
  if (
    wordBoundaryAt !== undefined &&
    (progress !== undefined ||
      !source.startsWith("\\b") ||
      !Number.isSafeInteger(wordBoundaryAt) ||
      wordBoundaryAt < 0 ||
      wordBoundaryAt > length)
  )
    return false;
  if (
    progress !== undefined &&
    (!progress ||
      typeof progress !== "object" ||
      !Number.isSafeInteger(progress.start) ||
      !Number.isSafeInteger(progress.end) ||
      progress.start < 0 ||
      progress.end <= progress.start ||
      progress.end > source.length ||
      !Number.isSafeInteger(progress.offset) ||
      progress.offset < 0 ||
      progress.offset > length)
  )
    return false;
  if (fix === undefined) return true;
  if (!fix || typeof fix !== "object") return false;
  switch (fix.kind) {
    case "ignore-case":
    case "line-anchors":
    case "trim-end":
    case "whole-input":
    case "anchor-choice":
      return true;
    case "class-hyphen":
      return Number.isSafeInteger(fix.at) && source[fix.at] === "]";
    case "literal-dot":
      return Number.isSafeInteger(fix.at) && source[fix.at] === ".";
    case "lazy-dot":
      return Number.isSafeInteger(fix.at) && ["+", "*"].includes(source[fix.at - 1]);
    default:
      return false;
  }
}

/** @param {unknown} value @param {MatchRange | null | undefined} range @param {string} text */
function validSpan(value, range, text) {
  return (
    typeof value === "string" &&
    range !== null &&
    typeof range === "object" &&
    !Array.isArray(range) &&
    Number.isSafeInteger(range.start) &&
    Number.isSafeInteger(range.end) &&
    range.start >= 0 &&
    range.end >= range.start &&
    range.end <= text.length &&
    text.slice(range.start, range.end) === value
  );
}

/** @param {TestResult} result @param {string} text @param {number} count @param {MatchMode} mode @param {OutputBudget} budget */
function validMatches(result, text, count, mode, budget) {
  const matches = result.matches;
  if (
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > 100 ||
    !Array.isArray(matches) ||
    matches.length > (mode === "search" ? 100 : 1) ||
    typeof result.indicesAvailable !== "boolean" ||
    typeof result.limitReached !== "boolean" ||
    result.limitReached !== (mode === "search" && matches.length === 100)
  )
    return false;
  let nextStart = 0;
  for (const match of matches) {
    if (
      !match ||
      typeof match !== "object" ||
      Array.isArray(match) ||
      typeof match.value !== "string" ||
      !Array.isArray(match.captures) ||
      match.captures.length !== count ||
      !budget.add(1, count, match.value.length) ||
      !validSpan(match.value, match.range, text) ||
      match.range.start < nextStart
    )
      return false;
    nextStart = match.range.end;
    if (match.value === "") nextStart += (text.codePointAt(nextStart) ?? 0) > 0xffff ? 2 : 1;
    for (const capture of match.captures) {
      if (!capture || typeof capture !== "object" || Array.isArray(capture)) return false;
      if (capture.value === null) {
        if (capture.range !== null) return false;
      } else if (
        typeof capture.value !== "string" ||
        capture.value.length > text.length ||
        !budget.add(0, 0, capture.value.length) ||
        (result.indicesAvailable
          ? !validSpan(capture.value, capture.range, text)
          : capture.range !== null)
      )
        return false;
    }
  }
  const first = matches[0];
  if (
    first
      ? result.matchRange?.start !== first.range.start || result.matchRange?.end !== first.range.end
      : result.matchRange !== null
  )
    return false;
  return (
    result.actual ===
    (first !== undefined &&
      (mode === "search" || (first.range.start === 0 && first.range.end === text.length)))
  );
}

export class TestRunError extends Error {
  /** @param {TestRunErrorCode} code @param {string} message */
  constructor(code, message) {
    super(message);
    this.name = "TestRunError";
    this.code = code;
  }
}

export class TestRunner {
  /** @param {() => Worker} factory @param {number} [timeoutMs=1200] */
  constructor(factory, timeoutMs = 1200) {
    this.factory = factory;
    this.timeoutMs = timeoutMs;
    this.active = null;
    /** @type {Worker | null} */
    this.worker = null;
    /** @type {ReturnType<typeof setTimeout> | null} */
    this.startupTimer = null;
    this.sequence = 0;
  }

  /** @param {TestRunError} [error] */
  cancel(error = new TestRunError("CANCELLED", "A newer example test replaced this one.")) {
    const active = this.active;
    this.active = null;
    if (active) clearTimeout(active.timer);
    // Superseding an edit can leave a booting worker alone because no regex has been sent yet.
    if (this.startupTimer === null || error.code !== "CANCELLED") {
      if (this.startupTimer !== null) clearTimeout(this.startupTimer);
      this.startupTimer = null;
      this.worker?.terminate();
      this.worker = null;
    }
    active?.reject(error);
  }

  /** @param {TestPayload} payload @returns {Promise<TestResult[]>} */
  run(payload) {
    if (this.active) this.cancel();
    /** @type {Worker} */
    let worker;
    try {
      worker = this.worker ?? this.factory();
      if (!this.worker) {
        this.worker = worker;
        /** @param {Event} event */
        const handleError = (event) => {
          event.preventDefault?.();
          if (this.worker !== worker) return;
          this.cancel(
            new TestRunError("WORKER_ERROR", "Example testing failed in its isolated worker."),
          );
        };
        worker.onerror = handleError;
        worker.addEventListener("messageerror", handleError);
        this.startupTimer = setTimeout(() => {
          this.cancel(
            new TestRunError("TIMEOUT", "Example testing took too long and was stopped."),
          );
        }, this.timeoutMs);
        worker.onmessage = ({ data }) => {
          if (this.worker !== worker) return;
          if (data !== "ready") {
            this.cancel(new TestRunError("WORKER_ERROR", "Invalid example test reply."));
            return;
          }
          if (this.startupTimer !== null) clearTimeout(this.startupTimer);
          this.startupTimer = null;
          worker.onmessage = null;
          this.active?.send();
        };
      }
    } catch (error) {
      return Promise.reject(
        new TestRunError("WORKER_ERROR", error instanceof Error ? error.message : String(error)),
      );
    }
    const id = ++this.sequence;
    return new Promise((resolve, reject) => {
      let caseCount = -1;
      /** @type {Map<number, boolean> | null} */
      let expectations = null;
      /** @type {Map<number, number> | null} */
      let caseLengths = null;
      /** @type {Map<number, string> | null} */
      let caseTexts = null;
      /** @type {Map<number, import('./worker-protocol.d.ts').ExpectedDetails | undefined> | null} */
      let caseDetails = null;
      /** @type {number | undefined} */
      let captureCount;
      /** @type {MatchMode} */
      let mode = "full";
      /** @param {TestRunError | null} error @param {TestResult[]} [result=[]] */
      const finish = (error, result = []) => {
        if (this.active?.id !== id) return;
        if (error) {
          this.cancel(error);
          return;
        }
        clearTimeout(this.active.timer);
        this.active = null;
        resolve(result);
      };
      const timer = setTimeout(
        () => finish(new TestRunError("TIMEOUT", "Example testing took too long and was stopped.")),
        this.timeoutMs,
      );
      /** @type {TestRequest} */
      let request;
      /** @param {MessageEvent<WorkerReply>} event */
      const receive = (event) => {
        if (this.worker !== worker || this.active?.id !== id) return;
        const data = event.data;
        const invalid = () =>
          finish(new TestRunError("WORKER_ERROR", "Invalid example test reply."));
        if (
          !data ||
          typeof data !== "object" ||
          Array.isArray(data) ||
          !Number.isSafeInteger(data.id)
        ) {
          invalid();
          return;
        }
        if (data.id !== id) return;
        if ("error" in data) {
          if (
            typeof data.error !== "string" ||
            data.error.length > OUTPUT_LIMITS.text ||
            "results" in data
          )
            invalid();
          else finish(new TestRunError("WORKER_ERROR", data.error));
          return;
        }
        if (
          !expectations ||
          !caseLengths ||
          !caseDetails ||
          !Array.isArray(data.results) ||
          data.results.length > 100 ||
          data.results.length !== caseCount
        ) {
          invalid();
          return;
        }
        const ids = new Set();
        const budget = new OutputBudget();
        for (const result of data.results) {
          const expected = expectations.get(result?.id);
          const length = caseLengths.get(result?.id);
          const range = result?.matchRange;
          if (
            !result ||
            typeof result !== "object" ||
            Array.isArray(result) ||
            !Number.isSafeInteger(result.id) ||
            ids.has(result.id) ||
            typeof result.actual !== "boolean" ||
            typeof result.pass !== "boolean" ||
            typeof result.detail !== "string" ||
            !budget.add(0, 0, result.detail.length) ||
            typeof expected !== "boolean" ||
            (range !== undefined &&
              range !== null &&
              (typeof range !== "object" ||
                Array.isArray(range) ||
                !Number.isSafeInteger(range.start) ||
                !Number.isSafeInteger(range.end) ||
                range.start < 0 ||
                range.end < range.start ||
                length === undefined ||
                range.end > length))
          ) {
            invalid();
            return;
          }
          ids.add(result.id);
          const text = caseTexts?.get(result.id);
          if (
            request.diagnose
              ? !result.diagnosis ||
                length === undefined ||
                !validDiagnosis(
                  result.diagnosis,
                  request.source,
                  length,
                  request.diagnose === "repeat" ? result.actual : undefined,
                )
              : result.diagnosis !== undefined
          ) {
            invalid();
            return;
          }
          if (
            captureCount !== undefined
              ? typeof text !== "string" || !validMatches(result, text, captureCount, mode, budget)
              : result.matches !== undefined ||
                result.indicesAvailable !== undefined ||
                result.limitReached !== undefined
          ) {
            invalid();
            return;
          }
          const details = caseDetails.get(result.id);
          if (details === undefined) {
            if (
              result.checks !== undefined ||
              result.replacement !== undefined ||
              result.matchesTruncated !== undefined ||
              result.pass !== (result.actual === expected)
            ) {
              invalid();
              return;
            }
          } else {
            const preciseMatches = details.spans !== undefined || details.captures !== undefined;
            if (
              preciseMatches
                ? typeof result.matchesTruncated !== "boolean" ||
                  (result.matchesTruncated && (mode !== "search" || !result.limitReached))
                : result.matchesTruncated !== undefined
            ) {
              invalid();
              return;
            }
            if (
              details.replacement === undefined
                ? result.replacement !== undefined
                : typeof result.replacement !== "string" || result.replacement.length > 65536
            ) {
              invalid();
              return;
            }
            if (!budget.add(0, 0, result.replacement?.length ?? 0)) {
              invalid();
              return;
            }
            const checks = expectationChecks(
              details,
              result.matches ?? [],
              result.replacement,
              !result.matchesTruncated,
            );
            if (
              !result.checks ||
              typeof result.checks !== "object" ||
              Array.isArray(result.checks) ||
              Object.keys(result.checks).length !== Object.keys(checks).length ||
              result.checks.spans !== checks.spans ||
              result.checks.captures !== checks.captures ||
              result.checks.replacement !== checks.replacement ||
              result.pass !== (result.actual === expected && Object.values(checks).every(Boolean))
            ) {
              invalid();
              return;
            }
          }
        }
        finish(null, data.results);
      };
      const send = () => {
        worker.onmessage = receive;
        try {
          worker.postMessage(request);
        } catch (error) {
          finish(
            new TestRunError(
              "WORKER_ERROR",
              error instanceof Error ? error.message : String(error),
            ),
          );
        }
      };
      this.active = { id, timer, reject, send };
      try {
        request = { ...payload, id };
        if (this.startupTimer !== null) request = structuredClone(request);
        captureCount = request.captureCount;
        mode = request.mode;
        if (Array.isArray(request.cases) && request.cases.length <= 100) {
          caseCount = request.cases.length;
          expectations = new Map(
            Array.from(request.cases, (sample) => [sample?.id, sample?.expected]),
          );
          caseLengths = new Map(
            Array.from(request.cases, (sample) => [sample?.id, sample?.text?.length]),
          );
          caseTexts = new Map(Array.from(request.cases, (sample) => [sample?.id, sample?.text]));
          caseDetails = new Map(
            Array.from(request.cases, (sample) => [sample?.id, readExpectation(sample?.expect)]),
          );
          for (const details of caseDetails.values()) {
            if (
              captureCount === undefined &&
              (details?.spans !== undefined || details?.captures !== undefined)
            )
              throw new TypeError("Detailed match expectations require capture metadata.");
          }
        }
        if (this.startupTimer === null) send();
      } catch (error) {
        finish(
          new TestRunError("WORKER_ERROR", error instanceof Error ? error.message : String(error)),
        );
      }
    });
  }
}
