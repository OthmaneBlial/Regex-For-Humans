import { CompileError } from "../src/diagnostics.js";
import { explain } from "../src/regex-to-rules.js";

/** @typedef {import("./worker-protocol.d.ts").MatchMode} MatchMode */
/** @typedef {import("./worker-protocol.d.ts").TestCase} TestCase */
/** @typedef {import("./worker-protocol.d.ts").Diagnosis} Diagnosis */
/** @typedef {import("../index.d.ts").RegexFragment} Fragment */

/** @param {import("./worker-protocol.d.ts").TestResult[]} results from Entire string mode */
export function wholeInputAnchorExample(results) {
  if (!results.every(({ pass }) => pass)) return undefined;
  return results.find(({ actual, matchRange }) => !actual && matchRange)?.id;
}

/** @param {string} rules @param {import("../index.d.ts").CompileResult} compiled */
export function wholeInputRules(rules, compiled) {
  const first = compiled.segments[0];
  const last = compiled.segments.at(-1);
  if (
    (first?.kind === "anchor" && first.mode === "line") ||
    (last?.kind === "anchor" && last.mode === "line")
  )
    return `start\ngroup {\n${rules}\n}\nend`;
  const start = first?.kind === "anchor" && first.edge === "start" ? "" : "start\n";
  const end = last?.kind === "anchor" && last.edge === "end" ? "" : "\nend";
  return start + rules + end;
}

/** Run inside a deadline-controlled worker with a fresh expression.
 * @param {RegExp} regex @param {string} text
 */
export function testTwice(regex, text) {
  const first = regex.test(text);
  const secondStart = regex.lastIndex;
  const second = regex.test(text);
  return { first, secondStart, second };
}

/** @param {RegExp} regex @param {MatchMode} mode @param {string} text */
export function firstMatch(regex, mode, text) {
  regex.lastIndex = 0;
  let match = regex.exec(text);
  if (mode === "search") return match;
  if (match?.index !== 0) return null;
  if (match[0].length === text.length) return match;
  const full = new RegExp(`^(?:${regex.source})(?![\\s\\S])`, regex.flags);
  match = full.exec(text);
  return match?.index === 0 ? match : null;
}

/** @param {RegExp} regex @param {MatchMode} mode @param {TestCase} sample */
function agrees(regex, mode, sample) {
  if (sample.expect?.captures || sample.expect?.replacement) return false;
  const spans = sample.expect?.spans;
  const text = sample.text;
  const pattern =
    spans && mode === "search" && !regex.global
      ? new RegExp(regex.source, `${regex.flags}g`)
      : regex;
  let match = firstMatch(pattern, mode, text);
  if (!!match !== sample.expected) return false;
  if (!spans) return true;
  for (const [start, end] of spans) {
    if (!match || match.index !== start || match.index + match[0].length !== end) return false;
    if (mode === "full") return spans.length === 1;
    if (!match[0].length)
      pattern.lastIndex +=
        (pattern.unicode || pattern.unicodeSets) &&
        (text.codePointAt(pattern.lastIndex) ?? 0) > 0xffff
          ? 2
          : 1;
    match = pattern.exec(text);
  }
  return !match;
}

/** @param {RegExp} regex @param {Fragment[]} parts @param {string} text @param {MatchMode} mode */
function prefixProgress(regex, parts, text, mode) {
  if (
    parts.length > 32 ||
    (!parts[0]?.source.startsWith("^") && mode !== "full") ||
    parts.some((part) => /^[()|]|^\\(?:[1-9]|k<)/u.test(part.source))
  )
    return undefined;
  const flags = regex.flags.replace(/[gdy]/gu, "");
  let offset = 0;
  for (const part of parts) {
    const prefix = regex.source.slice(0, part.start);
    const probe = (/** @type {string} */ suffix) =>
      new RegExp(`^(?:${prefix}${suffix})`, flags).exec(text);
    const match = probe(part.source);
    if (match?.index === 0) {
      offset = match[0].length;
      continue;
    }
    const counted = /^(.*?)(\+|\{([1-9]\d*)(?:,\d*)?\})\??$/su.exec(part.source);
    if (counted && !counted[1].endsWith("\\")) {
      const minimum = Number(counted[3] ?? 1);
      const relaxed = probe(`${counted[1]}{0,${Math.min(minimum - 1, text.length)}}`);
      if (relaxed?.index === 0) offset = relaxed[0].length;
    }
    return { offset, start: part.start, end: part.end };
  }
  return undefined;
}

/** Run only inside a deadline-controlled worker when diagnosing user input.
 * @param {RegExp} regex @param {MatchMode} mode @param {TestCase} sample
 * @param {boolean} actual
 * @returns {Diagnosis}
 */
export function diagnoseMatch(regex, mode, sample, actual) {
  const { source, flags } = regex;
  if (source.length > 2048) return {};
  const { text, expected } = sample;
  /** @type {Fragment[]} */
  let parts;
  try {
    parts = explain(regex).fragments;
  } catch (error) {
    if (error instanceof CompileError) return {};
    throw error;
  }

  /** @type {Diagnosis} */
  const diagnosis = {};
  if (!actual && expected) {
    if (parts[0]?.source === "\\b") {
      const match = firstMatch(new RegExp(source.slice(2), flags), mode, text);
      if (match) diagnosis.wordBoundaryAt = match.index;
    }
    if (diagnosis.wordBoundaryAt === undefined)
      diagnosis.progress = prefixProgress(regex, parts, text, mode);
  }

  /** @type {NonNullable<Diagnosis["fix"]>[]} */
  const candidates = [];
  if (!actual && expected) {
    if (!regex.ignoreCase) candidates.push({ kind: "ignore-case" });
    if (text.trimEnd() !== text) candidates.push({ kind: "trim-end" });
    if (
      mode === "search" &&
      !regex.multiline &&
      /[\r\n\u2028\u2029]/u.test(text) &&
      parts.some((part) => part.source === "^" || part.source === "$")
    )
      candidates.push({ kind: "line-anchors" });
    const stop = parts.findIndex((part) => part.start === diagnosis.progress?.start);
    const blocked = parts[stop]?.source === "$" ? parts[stop - 1] : parts[stop];
    if (
      !regex.unicodeSets &&
      diagnosis.progress &&
      text[diagnosis.progress.offset] === "-" &&
      blocked &&
      /^\[[a-z\d_-]+\]/iu.test(blocked.source)
    )
      candidates.push({ kind: "class-hyphen", at: blocked.start + blocked.source.indexOf("]") });
  }
  if (actual && !expected) {
    const dots = parts.filter((part) => part.source === ".");
    if (dots.length === 1) candidates.push({ kind: "literal-dot", at: dots[0].start });
    if (mode === "search") {
      let depth = 0;
      const split = parts.some((part) => {
        if (part.source.startsWith("(")) depth++;
        if (part.source.startsWith(")")) depth--;
        return depth === 0 && part.source === "|";
      });
      const anchoredChoice = split && parts[0]?.source === "^" && parts.at(-1)?.source === "$";
      candidates.push({ kind: anchoredChoice ? "anchor-choice" : "whole-input" });
    }
  }
  if (actual && expected && sample.expect?.spans) {
    const greedy = parts.filter((part) => /^\.[*+]$/u.test(part.source));
    if (greedy.length === 1) candidates.push({ kind: "lazy-dot", at: greedy[0].end });
  }

  for (const proposal of candidates) {
    const change = repairMatch(source, flags, text, proposal);
    if (agrees(new RegExp(change.source, change.flags), mode, { ...sample, text: change.text })) {
      diagnosis.fix = proposal;
      break;
    }
  }
  return diagnosis;
}

/** @param {string} source @param {string} flags @param {string} text
 * @param {NonNullable<Diagnosis["fix"]>} proposal
 */
export function repairMatch(source, flags, text, proposal) {
  switch (proposal.kind) {
    case "ignore-case":
      return { source, flags: `${flags}i`, text };
    case "line-anchors":
      return { source, flags: `${flags}m`, text };
    case "trim-end":
      return { source, flags, text: text.trimEnd() };
    case "anchor-choice":
      return { source: regexAnchored(source.slice(1, -1), flags), flags, text };
    case "whole-input":
      return {
        source: regexAnchored(source, flags),
        flags,
        text,
      };
    case "class-hyphen":
    case "literal-dot":
    case "lazy-dot": {
      const insertion = { "class-hyphen": "\\-", "literal-dot": "\\", "lazy-dot": "?" };
      return {
        source: source.slice(0, proposal.at) + insertion[proposal.kind] + source.slice(proposal.at),
        flags,
        text,
      };
    }
  }
}

/** @param {string} source @param {string} flags */
function regexAnchored(source, flags) {
  return flags.includes("m") ? `(?<![\\s\\S])(?:${source})(?![\\s\\S])` : `^(?:${source})$`;
}
