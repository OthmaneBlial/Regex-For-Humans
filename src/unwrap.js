/** @typedef {{pattern: string, options: string, flavor?: string, form: 'literal'|'code'|'string'|'bare', offset: number}} Unwrapped */

/** Calls that take a regex, with the engine they belong to. @type {[string, RegExp][]} */
const CALLS = [
  [
    "python",
    /\b(?:re|regex)\.(?:compile|match|fullmatch|search|subn?|split|findall|finditer)\(\s*/u,
  ],
  ["php", /\bpreg_(?:match|match_all|replace|replace_callback|split|grep)\(\s*/u],
  ["go", /\bregexp\.(?:Must)?Compile\(\s*/u],
  ["java", /\bPattern\.(?:compile|matches)\(\s*|\.replaceFirst\(\s*(?=")/u],
  [
    "csharp",
    /\bnew\s+Regex\(\s*|\[GeneratedRegex\(\s*|\bRegex\.(?:IsMatch|Match|Matches|Replace|Split)\((?:[^,"@]*,)?\s*/u,
  ],
  ["rust", /\bRegex(?:Builder)?::new\(\s*/u],
  ["ruby", /\bRegexp\.new\(\s*/u],
  ["javascript", /\b(?:new\s+)?RegExp\(\s*/u],
];

/** Option names as they appear in code. @type {[RegExp, string][]} */
const OPTION_NAMES = [
  [
    /\bre(?:gex)?\.(?:I|IGNORECASE)\b|\bCASE_INSENSITIVE\b|\bIgnoreCase\b|\bIGNORECASE\b|\bcase_insensitive\(true\)/u,
    "i",
  ],
  [
    /\bre(?:gex)?\.(?:M|MULTILINE)\b|\bPattern\.MULTILINE\b|\bRegexOptions\.Multiline\b|\bmulti_line\(true\)/u,
    "m",
  ],
  [/\bre(?:gex)?\.(?:S|DOTALL)\b|\bDOTALL\b|\bSingleline\b|\bdot_matches_new_line\(true\)/u, "s"],
  [
    /\bre(?:gex)?\.(?:X|VERBOSE)\b|\bPattern\.COMMENTS\b|\bIgnorePatternWhitespace\b|\bEXTENDED\b|\bignore_whitespace\(true\)/u,
    "x",
  ],
  [/\bExplicitCapture\b/u, "n"],
  [/\bre(?:gex)?\.(?:A|ASCII)\b/u, "a"],
];

const ASSIGNMENT =
  /^(?:(?:export|const|let|var|final|static|private|public|protected|readonly|string|String|Pattern|Regex|auto|val)\s+)*[$@]?[\p{ID_Start}$_][\p{ID_Continue}$.]*\s*(?::=|=)\s*(?=[/"'`%]|[rR]["'#]|@"|\$?new\b)/u;

/** @type {Record<string, string>} */
const CLOSERS = { "(": ")", "{": "}", "[": "]", "<": ">" };

/** Decode a string escape of the host language. @param {string} text */
function decodeString(text) {
  return text.replace(
    /\\(?:x([\da-fA-F]{2})|u([\da-fA-F]{4})|u\{([\da-fA-F]+)\}|(\r\n|[\s\S]))/gu,
    (_, hex, unicode, braced, single) => {
      const code = hex ?? unicode ?? braced;
      if (code !== undefined)
        return String.fromCodePoint(Math.min(Number.parseInt(code, 16), 0x10ffff));
      if (/^[\r\n]/u.test(single)) return "";
      /** @type {Record<string, string>} */
      const controls = { 0: "\0", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v" };
      return controls[single] ?? single;
    },
  );
}

/** Read a quoted string as the given language writes it.
 * @param {string} text @param {string|undefined} flavor
 * @returns {{value: string, start: number, end: number, raw: boolean, flavor?: string}|null}
 */
function readString(text, flavor) {
  const rust = /^r(#*)"/u.exec(text);
  if (rust && (rust[1] || flavor === "rust")) {
    const close = text.indexOf(`"${rust[1]}`, rust[0].length);
    if (close < 0) return null;
    return {
      value: text.slice(rust[0].length, close),
      start: rust[0].length,
      end: close + 1 + rust[1].length,
      raw: true,
      flavor: "rust",
    };
  }
  if (text.startsWith("`")) {
    const close = text.indexOf("`", 1);
    return close < 0
      ? null
      : { value: text.slice(1, close), start: 1, end: close + 1, raw: true, flavor: "go" };
  }
  if (text.startsWith('@"')) {
    const body = /^@"((?:[^"]|"")*)"/u.exec(text);
    return (
      body && {
        value: body[1].replaceAll('""', '"'),
        start: 2,
        end: body[0].length,
        raw: true,
        flavor: "csharp",
      }
    );
  }
  const opening = /^([a-zA-Z]{0,2})("""|'''|"|')/u.exec(text);
  if (!opening) return null;
  const raw = /r/iu.test(opening[1]);
  let end = opening[0].length;
  while (end < text.length && !text.startsWith(opening[2], end)) end += text[end] === "\\" ? 2 : 1;
  if (!text.startsWith(opening[2], end)) return null;
  const body = text.slice(opening[0].length, end);
  const single = opening[2] === "'" && /^(?:php|ruby)$/u.test(flavor ?? "");
  const verbatim = raw || !body.includes("\\") || (flavor === undefined && !body.includes("\\\\"));
  // PHP and Ruby keep a lone backslash; Python keeps unknown escapes such as "\d".
  const value = verbatim
    ? body
    : single
      ? body.replace(/\\([\\'])/gu, "$1")
      : /^(?:php|python)$/u.test(flavor ?? "")
        ? body.replace(/\\\\|\\["'nrtfvx$](?:[\da-fA-F]{2})?/gu, (sequence) =>
            /^\\x(?![\da-fA-F]{2})/u.test(sequence) ? sequence : decodeString(sequence),
          )
        : decodeString(body);
  return {
    value,
    start: opening[0].length,
    end: end + opening[2].length,
    raw: value === body,
    ...(raw && { flavor: "python" }),
  };
}

/** Split "/pattern/flags" with any PCRE delimiter. @param {string} text @returns {{pattern: string, flags: string, end: number}|null} */
function readDelimited(text) {
  const opener = text[0];
  if (!opener || /[\s\w\\]/u.test(opener)) return null;
  const closer = CLOSERS[opener] ?? opener;
  let inClass = false;
  let nesting = 0;
  let end = 1;
  for (; end < text.length; end++) {
    const character = text[end];
    if (character === "\\") end++;
    else if (opener === "/" && character === "[") inClass = true;
    else if (opener === "/" && character === "]") inClass = false;
    else if (closer !== opener && character === opener) nesting++;
    else if (character === closer && !inClass && nesting-- === 0) break;
    else if (character === closer && nesting < 0) nesting = 0;
  }
  if (end >= text.length) return null;
  const flags = /^[A-Za-z]*/u.exec(text.slice(end + 1))?.[0] ?? "";
  return { pattern: text.slice(1, end), flags, end: end + 1 + flags.length };
}

/** @param {string} code */
const optionsIn = (code) =>
  OPTION_NAMES.filter(([name]) => name.test(code))
    .map(([, letter]) => letter)
    .join("");

/** The rest of a call after its first argument: options belong to this call only.
 * @param {string} text @param {string} flavor
 */
function restOfCall(text, flavor) {
  // Rust sets options on the builder, after the call.
  if (flavor === "rust") return /^[^;]{0,500}/u.exec(text)?.[0] ?? "";
  let depth = 1;
  for (const { 0: token, index } of text
    .slice(0, 2000)
    .matchAll(/"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'|[()]/gu)) {
    if (token === "(") depth++;
    if (token === ")" && --depth === 0) return text.slice(0, index + 1);
  }
  return /^[^\n]*/u.exec(text)?.[0] ?? "";
}

/** Read the pattern passed to a call. `at` is where its arguments start.
 * @param {string} text @param {number} at @param {string} flavor @returns {(Unwrapped & {end: number, after: string})|null}
 */
function readCall(text, at, flavor) {
  const rest = text.slice(at);
  /** @param {string} pattern @param {string} options @param {number} offset @param {number} end */
  const found = (pattern, options, offset, end) => ({
    pattern,
    options,
    flavor,
    form: /** @type {const} */ ("code"),
    offset: at + offset,
    end: at + end,
    after: rest.slice(end),
  });
  if (/^(?:ruby|javascript|python)$/u.test(flavor) && rest.startsWith("/")) {
    const literal = readDelimited(rest);
    if (literal) return found(literal.pattern, literal.flags, 1, literal.end);
  }
  const string = readString(rest, flavor);
  if (!string) return null;
  const inner = flavor === "php" ? readDelimited(string.value) : null;
  if (inner) return found(inner.pattern, inner.flags, string.start + 1, string.end);
  const after = restOfCall(rest.slice(string.end), flavor);
  const options =
    flavor === "javascript"
      ? (/^\s*,\s*["'`]([a-z]*)["'`]/u.exec(after)?.[1] ?? "")
      : optionsIn(after);
  return found(string.value, options, string.start, string.end);
}

/** Find the regexes a source file passes to its own regex functions.
 * shortcut: a pattern built from several strings is skipped, parse the language when that matters.
 * @param {string} text @param {string} flavor
 * @returns {{code: string, start: number, end: number}[]} The call, and where its pattern sits
 */
export function findCalls(text, flavor) {
  /** @type {{code: string, start: number, end: number}[]} */
  const results = [];
  for (const [name, call] of CALLS) {
    if (name !== flavor) continue;
    for (const match of text.matchAll(new RegExp(call.source, "gu"))) {
      const found = readCall(text, match.index + match[0].length, flavor);
      if (!found || /^\s*[+.%]/u.test(found.after)) continue;
      // An interpolated string is not the pattern the engine receives.
      if (/^[bru]*f[bru]*["']/iu.test(text.slice(match.index + match[0].length))) continue;
      const end = found.end + restOfCall(found.after, flavor).length;
      results.push({ code: text.slice(match.index, end), start: found.offset, end: found.end });
    }
  }
  return results;
}

/** Find the pattern inside a pasted line of code, without running it.
 * @param {string} input @param {string} [chosen] The language the person picked @returns {Unwrapped}
 */
export function unwrap(input, chosen) {
  let offset = input.length - input.trimStart().length;
  let text = input.trim();
  const bare = { pattern: text, options: "", form: /** @type {const} */ ("bare"), offset };

  for (const [flavor, call] of CALLS) {
    const match = call.exec(text);
    if (!match) continue;
    const found = readCall(text, match.index + match[0].length, flavor);
    if (found) {
      const { end, after, ...result } = found;
      return { ...result, offset: offset + result.offset };
    }
    if (/^(?:[\w$ .]+=\s*)?$/u.test(text.slice(0, match.index)))
      throw new Error("The pattern is not written in this code. Paste the pattern itself.");
  }

  const assignment = ASSIGNMENT.exec(text);
  if (assignment) {
    text = text.slice(assignment[0].length);
    offset += assignment[0].length;
  }
  const ended = text.replace(/\s*[;,]$/u, "");
  const ruby = /^%r(?=[^\s\w])/u.exec(ended);
  const perl = /^(?:=~\s*)?(?:qr|m)(?=[/{!~|#])/u.exec(ended);
  const prefix = (ruby ?? perl)?.[0].length ?? 0;
  if (prefix || ended.startsWith("/")) {
    const literal = readDelimited(ended.slice(prefix));
    if (literal && prefix + literal.end === ended.length)
      return {
        pattern: literal.pattern,
        options: literal.flags,
        ...(prefix > 0 && { flavor: ruby ? "ruby" : "php" }),
        form: "literal",
        offset: offset + prefix + 1,
      };
    if (assignment || prefix) return bare;
  }
  const string = readString(ended, undefined);
  if (string && string.end === ended.length) {
    // A quoted PHP pattern carries its own delimiters.
    const inner = /^([/~#!@%])(?:\\[\s\S]|(?!\1)[^\\])+\1[A-Za-z]*$/u.test(string.value)
      ? readDelimited(string.value)
      : null;
    return inner
      ? {
          pattern: inner.pattern,
          options: inner.flags,
          flavor: "php",
          form: "string",
          offset: offset + string.start + 1,
        }
      : {
          pattern: string.value,
          options: "",
          ...(string.flavor && { flavor: string.flavor }),
          form: "string",
          offset: offset + string.start,
        };
  }
  // PHP's usual delimiters after the slash. Another chosen language keeps them as text.
  if (/^[~#]/u.test(ended) && (chosen ?? "php") === "php") {
    const literal = readDelimited(ended);
    if (literal?.end === ended.length && /^[imsxADSUXJun]*$/u.test(literal.flags))
      return {
        pattern: literal.pattern,
        options: literal.flags,
        flavor: "php",
        form: "literal",
        offset: offset + 1,
      };
  }
  return bare;
}
