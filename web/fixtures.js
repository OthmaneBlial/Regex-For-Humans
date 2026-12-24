import { FLAVORS } from "../src/read.js";
import { REGEX_LITERAL_INPUT_LIMIT } from "../src/regex-literal.js";
import { readExpectation } from "./expectations.js";

/** @typedef {{format: 'regex-for-humans-tests', version: 1, rules: string, flags: string, mode: import('./worker-protocol.d.ts').MatchMode, cases: Array<Omit<import('./worker-protocol.d.ts').TestCase, 'id'>>}} TestFixture */
/** @typedef {{format: 'regex-for-humans-draft', version: 1, rules: string, flags: string, mode: import('./worker-protocol.d.ts').MatchMode, reverseRegex: string, clipboardForm?: 'constructor'|'python', example: string|null, cases: Array<{text: string, expected: boolean, expectation: string}>}} WorkshopDraft */

export const fixtureLimit = 4 * 1024 * 1024;
export const fixtureStorageKey = "regex-for-humans:tests.v1";
export const draftStorageKey = "regex-for-humans:draft.v1";
export const shareLinkLimit = 32 * 1024;
const shareSizeMessage = "Share link exceeds 32 KiB. Export JSON to share this workspace.";

/** @param {unknown} value @param {string[]} keys @returns {value is Record<string, unknown>} */
function hasOnlyKeys(value, keys) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => keys.includes(key))
  );
}

/** Draft fields stay editable even when compilation or expectation validation fails.
 * @param {string} text @returns {WorkshopDraft}
 */
export function parseDraft(text) {
  if (typeof text !== "string" || text.length > fixtureLimit)
    throw new RangeError("Draft exceeds the 4 MiB limit.");
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new TypeError("Invalid version 1 workshop draft.");
  }
  if (
    !hasOnlyKeys(value, [
      "format",
      "version",
      "rules",
      "flags",
      "mode",
      "reverseRegex",
      "clipboardForm",
      "example",
      "cases",
    ]) ||
    value.format !== "regex-for-humans-draft" ||
    value.version !== 1 ||
    typeof value.rules !== "string" ||
    typeof value.flags !== "string" ||
    !/^d?g?i?m?s?(?:u|v)y?$/u.test(value.flags) ||
    (value.mode !== "full" && value.mode !== "search") ||
    typeof value.reverseRegex !== "string" ||
    (value.clipboardForm !== undefined &&
      value.clipboardForm !== "constructor" &&
      value.clipboardForm !== "python") ||
    (value.example !== null && typeof value.example !== "string") ||
    !Array.isArray(value.cases) ||
    value.cases.length > 100 ||
    value.cases.some(
      (sample) =>
        !hasOnlyKeys(sample, ["text", "expected", "expectation"]) ||
        typeof sample.text !== "string" ||
        typeof sample.expected !== "boolean" ||
        typeof sample.expectation !== "string",
    )
  )
    throw new TypeError("Invalid version 1 workshop draft.");
  return /** @type {WorkshopDraft} */ (value);
}

/** Validate the complete file before changing workshop state; rules may still need editing.
 * @param {string} text @returns {TestFixture}
 */
export function parseFixture(text) {
  if (typeof text !== "string" || text.length > fixtureLimit)
    throw new RangeError("Test fixture exceeds the 4 MiB limit.");
  const value = JSON.parse(text);
  if (
    !hasOnlyKeys(value, ["format", "version", "rules", "flags", "mode", "cases"]) ||
    value.format !== "regex-for-humans-tests" ||
    value.version !== 1 ||
    typeof value.rules !== "string" ||
    value.rules.length > 16384 ||
    typeof value.flags !== "string" ||
    !/^d?g?i?m?s?(?:u|v)y?$/u.test(value.flags) ||
    (value.mode !== "full" && value.mode !== "search") ||
    !Array.isArray(value.cases) ||
    value.cases.length > 100
  )
    throw new TypeError("Invalid version 1 test fixture, rules, flags or match mode.");
  /** @type {TestFixture['cases']} */
  const cases = [];
  for (const sample of value.cases) {
    if (
      !hasOnlyKeys(sample, ["text", "expected", "expect"]) ||
      typeof sample.text !== "string" ||
      sample.text.length > 2048 ||
      typeof sample.expected !== "boolean"
    )
      throw new TypeError("Fixture examples need a string of at most 2,048 units and a boolean.");
    const expect = readExpectation(sample.expect);
    cases.push({ text: sample.text, expected: sample.expected, ...(expect ? { expect } : {}) });
  }
  return {
    format: "regex-for-humans-tests",
    version: 1,
    rules: value.rules,
    flags: value.flags,
    mode: value.mode,
    cases,
  };
}

/** @param {string} text @param {string} href */
export function createFixtureLink(text, href) {
  const base = new URL(href);
  if (base.protocol !== "https:" && base.protocol !== "http:")
    throw new TypeError("Share links require an HTTP or HTTPS workshop URL.");
  const compact = JSON.stringify(parseFixture(text));
  if (compact.length > shareLinkLimit) throw new RangeError(shareSizeMessage);
  const bytes = new TextEncoder().encode(compact);
  if (bytes.length > shareLinkLimit) throw new RangeError(shareSizeMessage);
  const payload = btoa(String.fromCharCode(...bytes))
    .replace(/\+/gu, "-")
    .replace(/\//gu, "_")
    .replace(/=+$/u, "");
  const url = new URL(`${base.origin}${base.pathname}`);
  url.hash = `tests=${payload}`;
  if (url.href.length > shareLinkLimit) throw new RangeError(shareSizeMessage);
  return url.href;
}

/** @param {string} hash @returns {TestFixture|null} */
export function readFixtureLink(hash) {
  if (!hash.startsWith("#tests=")) return null;
  if (hash.length > shareLinkLimit) throw new RangeError(shareSizeMessage);
  try {
    const payload = hash.slice(7);
    if (!/^[A-Za-z0-9_-]+$/u.test(payload) || payload.length % 4 === 1) throw new TypeError();
    const binary = atob(payload.replace(/-/gu, "+").replace(/_/gu, "/"));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return parseFixture(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new TypeError("Invalid share link. Import JSON or copy a new link.");
  }
}

/** @param {string} pattern @param {string} text @param {string} flavor Named only when the person chose it */
export function readingFragment(pattern, text = "", flavor = "auto") {
  const data = flavor === "auto" ? { pattern, text } : { pattern, text, flavor };
  return `#read=${encodeURIComponent(JSON.stringify(data))}`;
}

/** @param {string} hash @returns {{pattern: string, text: string, flavor: string}|null} */
export function readReadingLink(hash) {
  if (!hash.startsWith("#read=")) return null;
  if (hash.length > shareLinkLimit) throw new RangeError(shareSizeMessage);
  try {
    const data = JSON.parse(decodeURIComponent(hash.slice(6)));
    if (
      !hasOnlyKeys(data, ["pattern", "text", "flavor"]) ||
      (data.flavor !== undefined && !FLAVORS.some((name) => name === data.flavor)) ||
      typeof data.pattern !== "string" ||
      data.pattern.length > REGEX_LITERAL_INPUT_LIMIT ||
      typeof data.text !== "string" ||
      data.text.length > 2048
    )
      throw new TypeError();
    return { pattern: data.pattern, text: data.text, flavor: String(data.flavor ?? "auto") };
  } catch {
    throw new TypeError("This reading link could not be opened.");
  }
}
