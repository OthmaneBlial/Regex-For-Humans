import { LIMITS } from "./parser.js";
import { importPythonNamedRegex } from "./python-regex.js";

export const REGEX_LITERAL_INPUT_LIMIT = LIMITS.sourceLength + 8;
export const PYTHON_IMPORT_NOTE =
  "Imported Python named groups with default matching options. Tests run on the JavaScript translation.";

/** @param {string} input */
export function validateRegexLiteralLength(input) {
  if (input.length > REGEX_LITERAL_INPUT_LIMIT) {
    throw new Error(
      `Regex input cannot exceed ${REGEX_LITERAL_INPUT_LIMIT} UTF-16 code units, including delimiters, flags and outer whitespace.`,
    );
  }
}

/** @param {string} input */
export function parseRegexLiteral(input) {
  validateRegexLiteralLength(input);
  const literal = input.trim();
  if (!literal.startsWith("/")) {
    throw new Error("Paste a slash-delimited JavaScript regex literal, such as `/\\d+/u`.");
  }
  let inClass = false;
  let escaped = false;
  let closingSlash = -1;
  for (let index = 1; index < literal.length; index += 1) {
    const character = literal[index];
    if ("\n\r\u2028\u2029".includes(character)) {
      throw new Error("Escape line breaks inside a regex literal, such as `\\n`.");
    }
    if (escaped) escaped = false;
    else if (character === "\\") escaped = true;
    else if (character === "[" && !inClass) inClass = true;
    else if (character === "]" && inClass) inClass = false;
    else if (character === "/" && !inClass) {
      closingSlash = index;
      break;
    }
  }
  if (closingSlash < 0) throw new Error("Add the closing `/` and any regex flags.");
  const source = literal.slice(1, closingSlash);
  const flags = literal.slice(closingSlash + 1);
  if (!/^[dgimsuvy]*$/u.test(flags)) {
    throw new Error("Put only JavaScript regex flags after the closing `/`.");
  }
  try {
    return new RegExp(source, flags);
  } catch {
    throw new Error("That is not a valid JavaScript regex literal.");
  }
}

/** @param {string} source @param {number} start @param {boolean} raw */
function readQuoted(source, start, raw) {
  const quote = source[start];
  if (quote !== '"' && quote !== "'") throw new Error("Use a quoted regex pattern.");
  let value = "";
  for (let index = start + 1; index < source.length; index++) {
    const character = source[index];
    if (character === quote) return { value, end: index + 1 };
    if (character === "\n" || character === "\r") break;
    if (character !== "\\") {
      value += character;
      continue;
    }
    const escaped = source[++index];
    if (escaped === undefined) break;
    if (raw) {
      value += `\\${escaped}`;
      continue;
    }
    if (escaped === "\r" || escaped === "\n") {
      if (escaped === "\r" && source[index + 1] === "\n") index++;
      continue;
    }
    if (escaped === "x" || escaped === "u") {
      const match = (escaped === "x" ? /^[\da-f]{2}/iu : /^(?:\{[\da-f]+\}|[\da-f]{4})/iu).exec(
        source.slice(index + 1),
      );
      if (!match) throw new Error("That quoted string has an invalid hexadecimal escape.");
      const digits = match[0].startsWith("{") ? match[0].slice(1, -1) : match[0];
      const point = Number.parseInt(digits, 16);
      if (point > 0x10ffff) throw new Error("The quoted string's code point is out of range.");
      value += String.fromCodePoint(point);
      index += match[0].length;
      continue;
    }
    if (/[1-9]/u.test(escaped) || (escaped === "0" && /[0-9]/u.test(source[index + 1] ?? ""))) {
      throw new Error("Use a hexadecimal escape for numeric escapes in a JavaScript string.");
    }
    /** @type {Record<string, string>} */
    const controls = { 0: "\0", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v" };
    value += controls[escaped] ?? escaped;
  }
  throw new Error("Close the quoted regex pattern.");
}

/** Read common clipboard forms without evaluating code.
 * @param {string} input
 */
export function parseRegexClipboard(input) {
  validateRegexLiteralLength(input);
  let value = input.trim();
  let offset = input.length - input.trimStart().length;
  if (!value) throw new Error("Paste a regex first, such as `/^\\d{4}$/`.");
  const prefix =
    /^(?:(?:export\s+)?(?:const|let|var)\s+)?[$\p{ID_Start}][$\p{ID_Continue}]*\s*=\s*/u.exec(
      value,
    );
  if (prefix && /^(?:\/|new\s+RegExp\b|[rR]["'])/u.test(value.slice(prefix[0].length))) {
    offset += prefix[0].length;
    value = value.slice(prefix[0].length);
  }

  if (value.startsWith("/")) {
    const literal = value.replace(/\s*;$/u, "");
    return { regex: parseRegexLiteral(literal), form: "literal", offset };
  }

  /** @type {string} */
  let source = value;
  let flags = "";
  let form = "bare";
  const opener = /^new\s+RegExp\s*\(\s*/u.exec(value);
  if (opener) {
    const pattern = readQuoted(value, opener[0].length, false);
    source = pattern.value;
    let rest = value.slice(pattern.end).trimStart();
    if (rest.startsWith(",")) {
      rest = rest.slice(1).trimStart();
      const options = readQuoted(rest, 0, false);
      flags = options.value;
      rest = rest.slice(options.end);
    }
    if (!/^\s*\)\s*;?$/u.test(rest)) {
      throw new Error(
        "Paste a RegExp constructor with a quoted pattern and optional quoted flags.",
      );
    }
    form = "constructor";
  } else if (/^[rR]["']/u.test(value)) {
    const pattern = readQuoted(value, 1, true);
    if (!/^\s*;?$/u.test(value.slice(pattern.end))) {
      throw new Error("Paste a single Python raw string.");
    }
    source = pattern.value;
    form = "python-raw";
  }
  try {
    return { regex: new RegExp(source, flags), form, offset };
  } catch {
    if ((form === "bare" || form === "python-raw") && source.includes("(?P<")) {
      const regex = importPythonNamedRegex(source);
      if (regex) return { regex, form: "python-named", offset };
    }
    throw new Error("That is not a valid JavaScript regex.");
  }
}
