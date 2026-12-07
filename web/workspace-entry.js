import { compile } from "../index.js";
import { parseRegexClipboard } from "../src/regex-literal.js";

/** @param {string} text @param {string} flags @returns {"regex"|"rules"|"recipe"} */
export function inferEntry(text, flags) {
  try {
    if (parseRegexClipboard(text).form !== "bare") return "regex";
  } catch {
    // Invalid regexes still get the reader's positioned error below.
  }
  try {
    if (compile(text, { flags }).segments.length) return "rules";
  } catch {
    // A plain phrase may be a recipe search.
  }
  return /[\\^$.[\]()|+*?{/]/u.test(text) ? "regex" : "recipe";
}
