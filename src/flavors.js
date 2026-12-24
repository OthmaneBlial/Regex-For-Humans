import { forEachAtom, readAll } from "./regex-to-rules.js";

/** What each engine means by the same symbols. "test" strings are JavaScript class contents (v mode).
 * @typedef {object} Profile
 * @property {string} label
 * @property {Set<string>} features
 * @property {string} options Letters an inline group such as (?i) accepts.
 * @property {string} digit
 * @property {string} word
 * @property {string} space
 * @property {boolean} unicode True when \w and \d cover every script.
 * @property {'strict'|'newline'|'line'} dollar Where a plain $ matches.
 * @property {boolean} trailingLine True when ^ in line mode also matches after a final line break.
 */

/** @typedef {import('./regex-to-rules.js').PositionedAtom} PositionedAtom */
/** @typedef {{i: boolean, m: boolean, s: boolean, x: boolean, ungreedy: boolean, explicit: boolean, ascii: boolean, strictEnd: boolean}} State */
/** @typedef {string | {open: number} | {atomic: number} | {back: number|string} | {atomicBack: number}} TestPiece */
/** @typedef {{code: string, severity: 'error'|'warning'|'info', values: string[]}} FlavorNote */

const ASCII_WORD = "A-Za-z0-9_";
const JAVA_BREAKS = "\\n\\r\\u0085\\u2028\\u2029";

/** @param {string} names */
const set = (names) => new Set(names.split(" "));

/** @type {Readonly<Record<string, Profile>>} */
export const PROFILES = Object.freeze({
  python: {
    label: "Python",
    features: set(
      "ahead behind back atomic possessive conditional P Pback comment x z upto u U8 [b",
    ),
    options: "aimsux",
    digit: "\\p{Nd}",
    word: "\\p{L}\\p{N}_",
    space: "\\p{White_Space}\\x1c-\\x1f",
    unicode: true,
    dollar: "newline",
    trailingLine: true,
  },
  php: {
    label: "PHP (PCRE)",
    features: set(
      "ahead behind back atomic possessive conditional recursion call P name quote Pback comment x z posix h v R K X Q G N reset verbs flag-scope upto e c xbrace [b property pshort p^ g k< k{ k'",
    ),
    options: "imsxnUJ",
    digit: "0-9",
    word: ASCII_WORD,
    space: " \\t\\n\\r\\f\\v",
    unicode: false,
    dollar: "newline",
    trailingLine: false,
  },
  java: {
    label: "Java",
    features: set(
      "ahead behind back atomic possessive name x z h v R X Q G sets flag-scope e c u xbrace property pshort k<",
    ),
    options: "idmsuxU",
    digit: "0-9",
    word: ASCII_WORD,
    space: " \\t\\n\\r\\f\\v",
    unicode: false,
    dollar: "newline",
    trailingLine: false,
  },
  go: {
    label: "Go",
    features: set("P name z posix Q flag-scope xbrace property pshort p^"),
    options: "imsU",
    digit: "0-9",
    word: ASCII_WORD,
    space: " \\t\\n\\r\\f",
    unicode: false,
    dollar: "strict",
    trailingLine: true,
  },
  csharp: {
    label: "C# (.NET)",
    features: set(
      "ahead behind back atomic conditional name quote comment x z G subtract flag-scope e c u [b property k< k'",
    ),
    options: "imnsx",
    digit: "\\p{Nd}",
    word: "\\p{L}\\p{Mn}\\p{Nd}\\p{Pc}",
    space: "\\f\\n\\r\\t\\v\\x85\\p{Z}",
    unicode: true,
    dollar: "newline",
    trailingLine: true,
  },
  ruby: {
    label: "Ruby",
    features: set(
      "ahead behind back atomic possessive conditional recursion name quote comment x z posix hex R K X G sets flag-scope upto e c u ubrace [b property p^ k< k'",
    ),
    options: "imxadu",
    digit: "0-9",
    word: ASCII_WORD,
    space: " \\t\\n\\r\\f\\v",
    unicode: false,
    dollar: "line",
    trailingLine: false,
  },
  rust: {
    label: "Rust",
    features: set("P name x z posix sets rust flag-scope u U8 xbrace ubrace property pshort"),
    options: "imsRUux",
    digit: "\\p{Nd}",
    word: "\\p{Alphabetic}\\p{M}\\p{Nd}\\p{Pc}\\p{Join_Control}",
    space: "\\p{White_Space}",
    unicode: true,
    dollar: "strict",
    trailingLine: true,
  },
});

/** ASCII members of the POSIX names, as [reading, test] class contents. @type {Record<string, string>} */
const POSIX = {
  alpha: "A-Za-z",
  digit: "0-9",
  alnum: "A-Za-z0-9",
  upper: "A-Z",
  lower: "a-z",
  punct: "\\x21-\\x2f\\x3a-\\x40\\x5b-\\x60\\x7b-\\x7e",
  space: " \\t\\n\\r\\f\\v",
  blank: " \\t",
  xdigit: "0-9A-Fa-f",
  cntrl: "\\x00-\\x1f\\x7f",
  graph: "\\x21-\\x7e",
  print: "\\x20-\\x7e",
  ascii: "\\x00-\\x7f",
  word: ASCII_WORD,
};

/** Ruby's POSIX names cover every script. @type {Record<string, string>} */
const UNICODE_POSIX = {
  alpha: "\\p{Alphabetic}",
  digit: "\\p{Nd}",
  alnum: "\\p{Alphabetic}\\p{Nd}",
  upper: "\\p{Uppercase}",
  lower: "\\p{Lowercase}",
  punct: "\\p{P}\\x24\\x2b\\x3c-\\x3e\\x5e\\x60\\x7c\\x7e",
  space: "\\p{White_Space}",
  word: "\\p{L}\\p{M}\\p{N}\\p{Pc}",
};

/** Unicode blocks .NET patterns name most often. @type {Record<string, string>} */
const BLOCKS = {
  BasicLatin: "\\x00-\\x7f",
  "Latin-1Supplement": "\\x80-\\xff",
  "LatinExtended-A": "\\u0100-\\u017f",
  Greek: "\\u0370-\\u03ff",
  GreekandCoptic: "\\u0370-\\u03ff",
  Cyrillic: "\\u0400-\\u04ff",
  Hebrew: "\\u0590-\\u05ff",
  Arabic: "\\u0600-\\u06ff",
  Thai: "\\u0e00-\\u0e7f",
  Hiragana: "\\u3040-\\u309f",
  Katakana: "\\u30a0-\\u30ff",
  CJKUnifiedIdeographs: "\\u4e00-\\u9fff",
  HangulSyllables: "\\uac00-\\ud7af",
};

/** The shortest and longest text some atoms can match. @param {PositionedAtom[]} atoms @returns {[number, number]} */
export function matchWidth(atoms) {
  let [low, high] = [0, 0];
  for (const atom of atoms) {
    /** @type {[number, number]} */
    let width = [1, 1];
    if (atom.alternation) {
      const widths = atom.alternation.branches.map((branch) => matchWidth(branch.atoms));
      width = [Math.min(...widths.map(([min]) => min)), Math.max(...widths.map(([, max]) => max))];
    } else if (atom.group) width = matchWidth(atom.group.atoms);
    else if (
      atom.assertion ||
      /^(?:line )?(?:start|end)$|^(?:not )?word (?:boundary|start|end)$|: (?:keep|last match end)$/u.test(
        atom.phrase ?? "",
      )
    )
      width = [0, 0];
    else if (/^(?:same as capture|pattern of group|special: grapheme)/u.test(atom.phrase ?? ""))
      width = [0, Infinity];
    else if (atom.phrase === "special: line break") width = [1, 2];
    const [min, max] =
      atom.kind === null
        ? [1, 1]
        : atom.kind === "optional"
          ? [0, 1]
          : atom.kind === "exact"
            ? [atom.min ?? 0, atom.min ?? 0]
            : atom.kind === "range"
              ? [atom.min ?? 0, atom.max ?? 0]
              : [atom.kind === "oneOrMore" ? 1 : (atom.min ?? 0), Infinity];
    low += width[0] * min;
    high += width[1] === 0 || max === 0 ? 0 : width[1] * max;
  }
  return [low, high];
}

/** A pattern this reader cannot follow. */
export class FlavorError extends Error {
  /** @param {string} message @param {number} index Offset in the pattern. */
  constructor(message, index) {
    super(message);
    this.name = "FlavorError";
    this.index = index;
  }
}

/** @param {string} property */
function isProperty(property) {
  try {
    new RegExp(`\\p{${property}}`, "u");
    return true;
  } catch {
    return false;
  }
}

/** Escape one character for a JavaScript class in u or v mode. @param {string} character */
function classLiteral(character) {
  const code = character.codePointAt(0) ?? 0;
  return code < 128 && !/[A-Za-z0-9 _]/u.test(character)
    ? `\\x${code.toString(16).padStart(2, "0")}`
    : character;
}

/** @param {string} character */
const literalSource = (character) =>
  /[\\^$.*+?()[\]{}|/]/u.test(character) ? `\\${character}` : character;

/** List the captures in opening order. @param {string} source @param {boolean} extended */
function captureNames(source, extended) {
  /** @type {(string|null)[]} */
  const names = [];
  let inClass = 0;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (character === "\\") index++;
    else if (inClass) {
      if (character === "[" && source[index + 1] === ":") {
        const close = source.indexOf(":]", index + 2);
        if (close > 0) index = close + 1;
      } else if (character === "]") inClass--;
    } else if (character === "[") {
      inClass++;
      if (source[index + 1] === "^") index++;
      if (source[index + 1] === "]") index++;
    } else if (extended && character === "#") {
      const close = source.indexOf("\n", index);
      if (close < 0) break;
      index = close;
    } else if (character === "(") {
      const named = /^\(\?(?:P?<([^=!>][^>]*)>|'([^']+)')/u.exec(source.slice(index));
      if (named) names.push(named[1] ?? named[2]);
      else if (source.startsWith("(?#", index)) {
        const close = source.indexOf(")", index);
        if (close < 0) break;
        index = close;
      } else if (source[index + 1] !== "?" && source[index + 1] !== "*") names.push(null);
    }
  }
  return names;
}

/** Follow a pattern written for another engine.
 * The reading keeps every original position; the test source mimics the engine in JavaScript v mode.
 * @param {string} source @param {string} flavor @param {string} [options] Letters i, m, s, x, U, A, D, a, n.
 */
export function translate(source, flavor, options = "") {
  const base = PROFILES[flavor];
  // PHP's u option also makes \w, \d and \s cover every script.
  const profile =
    flavor === "php" && options.includes("u")
      ? {
          ...base,
          digit: "\\p{Nd}",
          word: "\\p{L}\\p{N}_",
          space: "\\p{White_Space}",
          unicode: true,
        }
      : base;
  const has = (/** @type {string} */ feature) => profile.features.has(feature);
  let read = "";
  /** @type {number[]} */
  const starts = [];
  /** @type {number[]} */
  const ends = [];
  /** @type {TestPiece[]} */
  const test = [];
  /** @type {Map<number, string>} */
  const phrases = new Map();
  /** @type {Map<number, {atomic?: boolean, condition?: string, special?: string[]}>} */
  const groups = new Map();
  /** @type {Set<number>} */
  const possessive = new Set();
  /** @type {{start: number, end: number, special: string, options: string[], depth: number}[]} */
  const extras = [];
  /** @type {Map<string, FlavorNote>} */
  const notes = new Map();
  let untestable = "";
  let sets = false;
  let cursor = 0;
  let captures = 0;
  let atomics = 0;
  let started = false;

  /** @param {string} letters @returns {State} */
  const initialState = (letters) => ({
    i: letters.includes("i"),
    m: flavor !== "ruby" && letters.includes("m"),
    s: letters.includes(flavor === "ruby" ? "m" : "s"),
    x: letters.includes("x"),
    ungreedy: letters.includes("U"),
    explicit: letters.includes("n"),
    ascii: letters.includes("a"),
    strictEnd: letters.includes("D"),
  });
  const global = initialState(options);
  const names = captureNames(source, global.x);
  // Named groups switch the plain ones off in Ruby.
  if (flavor === "ruby" && names.some((name) => name !== null)) global.explicit = true;
  /** Names of the captures met so far. @type {(string|null)[]} */
  const opened = [];

  /** .NET numbers its named groups after the others. @param {number} order */
  const captureNumber = (order) => {
    if (flavor !== "csharp") return order + 1;
    const plain = opened.filter((name) => name === null).length;
    return opened[order] === null
      ? opened.slice(0, order + 1).filter((name) => name === null).length
      : plain + opened.slice(0, order + 1).filter((name) => name !== null).length;
  };

  /** @param {string} code @param {'error'|'warning'|'info'} severity @param {string[]} values */
  const note = (code, severity, ...values) => {
    const key = `${code} ${values[1] ?? ""}`;
    if (!notes.has(key)) notes.set(key, { code, severity, values });
  };
  /** @param {string} feature @param {string} syntax */
  const need = (feature, syntax) => {
    if (!has(feature)) note("notSupported", "error", profile.label, syntax);
  };
  /** @param {string} message @param {number} [index] @returns {never} */
  const fail = (message, index = cursor) => {
    throw new FlavorError(message, index);
  };
  /** @param {string} text @param {number} from @param {number} to */
  const say = (text, from, to) => {
    read += text;
    for (let unit = 0; unit < text.length; unit++) {
      starts.push(from);
      ends.push(to);
    }
  };
  /** A reading that JavaScript syntax cannot express. @param {string} phrase @param {number} from @param {number} to */
  const sayPhrase = (phrase, from, to) => {
    phrases.set(read.length, phrase);
    say("\ue000", from, to);
  };

  const digits = (/** @type {State} */ state) => (state.ascii ? "0-9" : profile.digit);
  const words = (/** @type {State} */ state) => (state.ascii ? ASCII_WORD : profile.word);
  const spaces = (/** @type {State} */ state) => (state.ascii ? " \\t\\n\\r\\f\\v" : profile.space);
  const breaks = flavor === "java" ? JAVA_BREAKS : "\\n";

  /** @param {State} state */
  function lineStart(state) {
    if (flavor !== "ruby" && !state.m) return "^";
    if (flavor === "java") return "(?:^|(?<=[\\n\\u0085\\u2028\\u2029]|\\r(?!\\n)))(?=[\\s\\S])";
    return profile.trailingLine ? "(?:^|(?<=\\n))" : "(?:^|(?<=\\n)(?=[\\s\\S]))";
  }

  /** @param {State} state */
  function lineEnd(state) {
    if (flavor === "ruby" || state.m)
      return flavor === "java" ? `(?=[${breaks}]|$)(?<!\\r(?=\\n))` : "(?=\\n|$)";
    if (profile.dollar === "strict" || state.strictEnd) return "$";
    return flavor === "java" ? `(?=(?:\\r\\n|[${breaks}])?$)(?<!\\r(?=\\n))` : "(?=\\n?$)";
  }

  /** @param {State} state @param {boolean} negative */
  function boundary(state, negative) {
    // Ruby's \b follows every script although its \w is ASCII. Java's did too before Java 19.
    const word = flavor === "ruby" ? "[\\p{L}\\p{M}\\p{N}\\p{Pc}]" : `[${words(state)}]`;
    return negative
      ? `(?:(?<=${word})(?=${word})|(?<!${word})(?!${word}))`
      : `(?:(?<=${word})(?!${word})|(?<!${word})(?=${word}))`;
  }

  /** Shorthand classes, as [reading, test contents, negated]. @param {string} letter @param {State} state
   * @returns {[string, string, boolean]|undefined}
   */
  function shorthand(letter, state) {
    const lower = letter.toLowerCase();
    const negative = letter !== lower;
    if (lower === "d") return [`\\${letter}`, digits(state), negative];
    if (lower === "w") return [`\\${letter}`, words(state), negative];
    if (lower === "s") return [`\\${letter}`, spaces(state), negative];
    if (lower === "h" && has("hex")) return ["0-9A-Fa-f", "0-9A-Fa-f", negative];
    if (lower === "h" && has("h"))
      return [" \\t", " \\t\\xa0\\u1680\\u180e\\u2000-\\u200a\\u202f\\u205f\\u3000", negative];
    if (lower === "v" && has("v"))
      return ["\\n\\x0b\\x0c\\r", "\\n\\x0b\\x0c\\r\\x85\\u2028\\u2029", negative];
    if (letter === "N" && has("N")) return ["\\n", "\\n", true];
    return undefined;
  }

  /** @returns {[string, string, boolean]|undefined} */
  function readProperty() {
    const from = cursor;
    const outer = source[cursor + 1] === "P";
    let name = source[cursor + 2];
    if (name === "{") {
      const close = source.indexOf("}", cursor);
      if (close < 0) fail("The Unicode property is not closed.", from);
      name = source.slice(cursor + 3, close);
      cursor = close + 1;
    } else {
      if (!name) fail("The Unicode property needs a name.", from);
      cursor += 3;
    }
    const syntax = source.slice(from, cursor);
    need("property", syntax);
    if (source[from + 2] !== "{") need("pshort", syntax);
    let negative = outer;
    if (name.startsWith("^")) {
      need("p^", syntax);
      negative = !negative;
      name = name.slice(1);
    }
    const posix = name.toLowerCase();
    if (
      Object.hasOwn(POSIX, posix) &&
      (flavor === "ruby" || (flavor === "java" && /^[A-Z]/u.test(name)))
    ) {
      const contents = flavor === "java" ? POSIX[posix] : posixClass(posix);
      return [contents, contents, negative];
    }
    const prefixed = /^Is(?=[A-Z])/u.test(name) && /^(?:java|csharp)$/u.test(flavor);
    const value = (prefixed ? name.slice(2) : name)
      .replace(/^(?:sc|script)[=:]/iu, "")
      .replace(/^(?:gc|general_category)[=:]/iu, "");
    if (flavor === "csharp" && prefixed && Object.hasOwn(BLOCKS, value))
      return [BLOCKS[value], BLOCKS[value], negative];
    const category = /^(?:[CLMNPSZ][a-z]?|LC|L&)$/u.test(value);
    const property = category
      ? value.replace("L&", "LC")
      : [
          `Script=${value}`,
          `Script=${value[0]?.toUpperCase()}${value.slice(1).toLowerCase()}`,
          value,
        ].find(isProperty);
    const script = property?.startsWith("Script=");
    const known =
      property &&
      (category ||
        flavor === "rust" ||
        flavor === "ruby" ||
        (flavor === "java" && (prefixed || !script)) ||
        (/^(?:php|go)$/u.test(flavor) && script) ||
        (flavor === "php" && !/^(?:alpha|punct|digit|space|upper|lower|alnum)$/iu.test(value)));
    if (known) return [`\\p{${property}}`, `\\p{${property}}`, negative];
    if (prefixed || (flavor === "java" && /^java[A-Z]/u.test(name))) untestable ||= "property";
    else note("notSupported", "error", profile.label, syntax);
    return [`\\p{${name}}`, "", negative];
  }

  /** @param {string} name */
  const posixClass = (name) => (flavor === "ruby" ? UNICODE_POSIX[name] : undefined) ?? POSIX[name];

  /** A character written as an escape, or undefined for anything else. @param {boolean} inClass @returns {string|undefined} */
  function readCharacter(inClass) {
    const from = cursor;
    const escaped = source[cursor + 1];
    if (escaped === undefined) fail("The pattern ends with a lone backslash.");
    const rest = source.slice(cursor + 1);
    const hexadecimal =
      /^x\{\s*([0-9a-f]+)\s*\}/iu.exec(rest) ??
      /^u\{\s*([0-9a-f]+)\s*\}/iu.exec(rest) ??
      /^x([0-9a-f]{2})/iu.exec(rest) ??
      /^u([0-9a-f]{4})/iu.exec(rest) ??
      /^U([0-9a-f]{8})/iu.exec(rest) ??
      /^x([0-9a-f])/iu.exec(rest) ??
      /^N\{U\+([0-9a-f]+)\}/iu.exec(rest);
    const octal =
      /^o\{([0-7]+)\}/u.exec(rest) ??
      /^(0[0-7]{0,2})/u.exec(rest) ??
      (inClass || Number(/^\d+/u.exec(rest)?.[0] ?? 0) > names.length
        ? /^([0-3]?[0-7]{2}|[1-7](?!\d))/u.exec(inClass ? rest : rest.replace(/^\d(?!\d)/u, ""))
        : null);
    const found = hexadecimal ?? octal;
    if (found) {
      const syntax = source.slice(from, from + 1 + found[0].length);
      if (syntax.startsWith("\\x{")) need("xbrace", syntax);
      else if (syntax.startsWith("\\u{")) need("ubrace", syntax);
      else if (syntax.startsWith("\\u")) need("u", syntax);
      else if (syntax.startsWith("\\U")) need("U8", syntax);
      else if (octal && (flavor === "rust" || (flavor === "java" && !/^\\0./u.test(syntax))))
        note("notSupported", "error", profile.label, syntax);
      const point = Number.parseInt(found[1], hexadecimal ? 16 : 8);
      if (point > 0x10ffff) fail("The code point is out of range.", from);
      cursor += 1 + found[0].length;
      // Two \u escapes can spell one character.
      if (point >= 0xd800 && point <= 0xdbff) {
        const low = /^\\u(d[c-f][0-9a-f]{2})/iu.exec(source.slice(cursor));
        if (low) {
          cursor += low[0].length;
          return String.fromCharCode(point, Number.parseInt(low[1], 16));
        }
      }
      return String.fromCodePoint(point);
    }
    if (escaped === "c" && /[A-Za-z@[\\\]^_?]/u.test(source[cursor + 2] ?? "")) {
      need("c", source.slice(from, from + 3));
      cursor += 3;
      return String.fromCharCode(source.toUpperCase().charCodeAt(cursor - 1) ^ 64);
    }
    /** @type {Record<string, string>} */
    const controls = { a: "\x07", e: "\x1b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v" };
    if (Object.hasOwn(controls, escaped) && !(escaped === "v" && has("v"))) {
      if (escaped === "e") need("e", "\\e");
      cursor += 2;
      return controls[escaped];
    }
    if (inClass && escaped === "b") {
      need("[b", "[\\b]");
      cursor += 2;
      return "\b";
    }
    if (!/[A-Za-z0-9]/u.test(escaped)) {
      const character = String.fromCodePoint(source.codePointAt(cursor + 1) ?? 0);
      if (flavor === "rust" && /[<>]/u.test(escaped) && !inClass) return undefined;
      cursor += 1 + character.length;
      return character;
    }
    return undefined;
  }

  /** @param {State} state @param {number} depth @returns {{read: string, test: string, negative: boolean, sets: boolean}} */
  function readClass(state, depth) {
    const from = cursor;
    if (depth > 60) fail("Sets are nested too deeply.", from);
    cursor++;
    const negative = source[cursor] === "^";
    if (negative) cursor++;
    /** @type {{op: string, read: string, test: string}[]} */
    const operands = [];
    let op = "";
    let text = "";
    let script = "";
    let nested = false;
    let count = 0;
    /** @type {{read: string, test: string, negative: boolean}|undefined} */
    let only;
    const contentStart = cursor;
    /** @param {string} reading @param {string} testing @param {boolean} excluded */
    const add = (reading, testing, excluded) => {
      count++;
      only = count === 1 ? { read: reading, test: testing, negative: excluded } : undefined;
      if (excluded && !/^\\[DWS]$/u.test(reading)) {
        text += `[^${reading}]`;
        nested = true;
      } else text += reading;
      script += excluded ? `[^${testing}]` : testing;
    };
    const finishOperand = () => {
      const whole = (/** @type {string} */ contents) =>
        count === 1 && contents.startsWith("[") ? contents : `[${contents}]`;
      operands.push({ op, read: whole(text), test: whole(script) });
      count = 0;
      text = "";
      script = "";
    };
    while (true) {
      const character = source[cursor];
      if (character === undefined) fail("The character class is not closed.", from);
      if (character === "]" && cursor !== contentStart) break;
      if (state.x && /^(?:java|rust)$/u.test(flavor) && /[\s#]/u.test(character)) {
        const close = character === "#" ? source.indexOf("\n", cursor) : cursor;
        cursor = close < 0 ? source.length : close + 1;
        continue;
      }
      const posix = has("posix") && /^\[:(\^?)([a-z]+):\]/u.exec(source.slice(cursor));
      if (posix) {
        const contents = posixClass(posix[2]);
        if (!contents) fail(`There is no POSIX class named "${posix[2]}".`);
        add(
          posix[2] === "word" ? "\\w" : posix[2] === "space" ? "\\s" : contents,
          contents,
          posix[1] === "^",
        );
        cursor += posix[0].length;
        continue;
      }
      if (
        has("sets") &&
        (source.startsWith("&&", cursor) || (has("rust") && source.startsWith("--", cursor)))
      ) {
        finishOperand();
        op = source.slice(cursor, cursor + 2);
        cursor += 2;
        continue;
      }
      if (has("subtract") && source.startsWith("-[", cursor) && cursor !== contentStart) {
        cursor++;
        finishOperand();
        op = "--";
        const inner = readClass(state, depth + 1);
        text = `[${inner.negative ? "^" : ""}${inner.read}]`;
        script = `[${inner.negative ? "^" : ""}${inner.test}]`;
        count = 1;
        continue;
      }
      if (character === "[" && has("sets")) {
        const inner = readClass(state, depth + 1);
        nested ||= inner.sets;
        if (inner.negative || inner.sets) {
          count++;
          only = undefined;
          text += `[${inner.negative ? "^" : ""}${inner.read}]`;
          script += `[${inner.negative ? "^" : ""}${inner.test}]`;
          nested = true;
        } else add(inner.read, inner.test, false);
        continue;
      }
      /** @type {string|undefined} */
      let literal;
      if (character === "\\") {
        if (has("Q") && source[cursor + 1] === "Q") {
          const close = source.indexOf("\\E", cursor);
          const quotedText = source.slice(cursor + 2, close < 0 ? source.length : close);
          for (const quoted of quotedText) add(classLiteral(quoted), classLiteral(quoted), false);
          cursor = close < 0 ? source.length : close + 2;
          continue;
        }
        if (/[pP]/u.test(source[cursor + 1] ?? "")) {
          const [reading, testing, excluded] = readProperty() ?? ["", "", false];
          if (excluded && /^\\p\{[^}]*\}$/u.test(reading)) {
            add(reading.replace("\\p", "\\P"), testing.replace("\\p", "\\P"), false);
          } else add(reading, testing, excluded);
          continue;
        }
        const known = shorthand(source[cursor + 1] ?? "", state);
        if (known) {
          cursor += 2;
          add(...known);
          if (
            (has("rust") ? /^-[^\]\\[-]/u : /^-(?:[^\]\\[]|\\[dws])/iu).test(
              source.slice(cursor),
            ) &&
            (/^(?:python|php|ruby|rust)$/u.test(flavor) || source.startsWith("--", cursor))
          )
            note("notSupported", "error", profile.label, source.slice(cursor - 2, cursor + 2));
          continue;
        }
        const at = cursor;
        literal = readCharacter(true);
        if (literal === undefined) {
          literal = source[at + 1];
          note("notSupported", "error", profile.label, `\\${literal}`);
          cursor = at + 2;
        }
      } else {
        literal = String.fromCodePoint(source.codePointAt(cursor) ?? 0);
        cursor += literal.length;
      }
      const next = source[cursor + 1];
      if (
        source[cursor] === "-" &&
        next !== undefined &&
        next !== "]" &&
        !(next === "[" && (has("subtract") || has("sets"))) &&
        !(has("rust") && next === "-")
      ) {
        const at = cursor++;
        const upper =
          source[cursor] === "\\"
            ? /[dDwWsSpPhH]/u.test(source[cursor + 1] ?? "")
              ? undefined
              : readCharacter(true)
            : String.fromCodePoint(source.codePointAt(cursor) ?? 0);
        if (upper === undefined) {
          cursor = at;
        } else {
          if (source[cursor] !== "]" && source.slice(at + 1, cursor) === "") cursor += upper.length;
          if ((literal.codePointAt(0) ?? 0) > (upper.codePointAt(0) ?? 0))
            fail(`The range ${literal}-${upper} is out of order.`, at);
          const range = `${classLiteral(literal)}-${classLiteral(upper)}`;
          add(range, range, false);
          continue;
        }
      }
      add(classLiteral(literal), classLiteral(literal), false);
    }
    cursor++;
    if (!operands.length) {
      if (only?.negative && !/^\\[DWS]$/u.test(only.read))
        return { read: only.read, test: only.test, negative: !negative, sets: false };
      return { read: text, test: script, negative, sets: nested };
    }
    finishOperand();
    const chain = (/** @type {'read'|'test'} */ key) =>
      operands.slice(1).reduce((left, operand, index) => {
        const previous = index > 0 && operands[index].op !== operand.op ? `[${left}]` : left;
        return `${previous}${operand.op}${operand[key]}`;
      }, operands[0][key]);
    return { read: chain("read"), test: chain("test"), negative, sets: true };
  }

  /** @param {State} state @param {number} from */
  function classAtom(state, from) {
    const result = readClass(state, 0);
    sets ||= result.sets;
    say(`[${result.negative ? "^" : ""}${result.read}]`, from, cursor);
    test.push(`[${result.negative ? "^" : ""}${result.test}]`);
  }

  /** @param {string} name @param {number} from */
  function backreference(name, from) {
    need("back", source.slice(from, cursor));
    if (/^[+-]?\d+$/u.test(name)) {
      let number = Number(name);
      if (name.startsWith("-")) number = captures + 1 + number;
      if (name.startsWith("+")) number = captures + number;
      if (number < 1 || number > names.length) fail(`There is no group ${number}.`, from);
      sayPhrase(`same as capture ${number}`, from, cursor);
      test.push({ back: number });
    } else {
      if (!names.includes(name)) fail(`There is no group named "${name}".`, from);
      sayPhrase(`same as capture ${JSON.stringify(name)}`, from, cursor);
      test.push({ back: name });
    }
  }

  /** @param {string} group @param {number} from */
  function recursion(group, from) {
    need("recursion", source.slice(from, cursor));
    sayPhrase(`pattern of group ${group === "R" ? "0" : group}`, from, cursor);
    untestable ||= "recursion";
  }

  /** @param {State} state */
  function escapeAtom(state) {
    const from = cursor;
    const letter = source[cursor + 1];
    const rest = source.slice(cursor);
    if (letter === "A" || letter === "z" || letter === "Z") {
      cursor += 2;
      if (letter === "z" && flavor === "python") note("pythonZ", "info");
      if (letter === "Z" && /^(?:go|rust)$/u.test(flavor))
        note("notSupported", "error", profile.label, "\\Z");
      const strict = letter === "z" || flavor === "python";
      phrases.set(read.length, letter === "A" ? "start" : "end");
      say(letter === "A" ? "^" : "$", from, cursor);
      if (letter === "Z" && !strict) note("endNewline", "warning", profile.label);
      test.push(
        letter === "A"
          ? "^"
          : strict
            ? "$"
            : flavor === "ruby"
              ? "(?=\\n?$)"
              : lineEnd({ ...state, m: false, strictEnd: false }),
      );
      return;
    }
    const edge = has("rust") && /^\\(?:b\{(start|end)(-half)?\}|([<>]))/u.exec(rest);
    if (edge) {
      cursor += edge[0].length;
      const start = edge[1] === "start" || edge[3] === "<";
      const word = `[${words(state)}]`;
      sayPhrase(start ? "word start" : "word end", from, cursor);
      const [before, after] = start
        ? [`(?<!${word})`, `(?=${word})`]
        : [`(?<=${word})`, `(?!${word})`];
      test.push(edge[2] ? (start ? before : after) : before + after);
      return;
    }
    if (letter === "b" || letter === "B") {
      cursor += 2;
      say(`\\${letter}`, from, cursor);
      test.push(boundary(state, letter === "B"));
      return;
    }
    if (letter === "G" && has("G")) {
      cursor += 2;
      sayPhrase("special: last match end", from, cursor);
      untestable ||= "match-end";
      return;
    }
    if (letter === "K" && has("K")) {
      cursor += 2;
      sayPhrase("special: keep", from, cursor);
      untestable ||= "keep";
      return;
    }
    if (letter === "X" && has("X")) {
      cursor += 2;
      sayPhrase("special: grapheme", from, cursor);
      untestable ||= "grapheme";
      return;
    }
    if (letter === "R" && has("R")) {
      cursor += 2;
      sayPhrase("special: line break", from, cursor);
      const number = ++atomics;
      test.push("(?=", { atomic: number }, "\\r\\n|[\\n\\x0b\\x0c\\r\\x85\\u2028\\u2029]))", {
        atomicBack: number,
      });
      return;
    }
    if (letter === "Q" && has("Q")) {
      const close = source.indexOf("\\E", cursor);
      const end = close < 0 ? source.length : close;
      let at = cursor + 2;
      for (const character of source.slice(cursor + 2, end)) {
        say(literalSource(character), at === cursor + 2 ? from : at, at + character.length);
        test.push(literalSource(character));
        at += character.length;
      }
      cursor = close < 0 ? source.length : close + 2;
      if (ends.length) ends[ends.length - 1] = cursor;
      return;
    }
    if (letter === "p" || letter === "P") {
      const [reading, testing, negative] = readProperty() ?? ["", "", false];
      const single = /^\\p\{[^}]*\}$/u.test(reading);
      say(
        single
          ? negative
            ? reading.replace("\\p", "\\P")
            : reading
          : `[${negative ? "^" : ""}${reading}]`,
        from,
        cursor,
      );
      test.push(`[${negative ? "^" : ""}${testing}]`);
      return;
    }
    const known = shorthand(letter ?? "", state);
    if (known) {
      cursor += 2;
      const [reading, testing, negative] = known;
      say(
        /^\\[dDwWsS]$/u.test(reading) ? reading : `[${negative ? "^" : ""}${reading}]`,
        from,
        cursor,
      );
      test.push(`[${negative ? "^" : ""}${testing}]`);
      if (letter === "d" && profile.unicode && !state.ascii)
        note("unicodeDigits", "info", profile.label);
      return;
    }
    const named = /^\\(?:k(?:<([^>]+)>|\{([^}]+)\}|'([^']+)')|g\{([^}]+)\}|g([+-]?\d+))/u.exec(
      rest,
    );
    if (named) {
      cursor += named[0].length;
      need(named[0][1] === "g" ? "g" : named[0].slice(1, 3), named[0]);
      backreference((named[1] ?? named[2] ?? named[3] ?? named[4] ?? named[5]).trim(), from);
      return;
    }
    const call = /^\\g(?:<([^>]+)>|'([^']+)')/u.exec(rest);
    if (call) {
      cursor += call[0].length;
      recursion(call[1] ?? call[2], from);
      return;
    }
    if (/[1-9]/u.test(letter ?? "")) {
      let number = /^\\(\d+)/u.exec(rest)?.[1] ?? "";
      while (number.length > 1 && Number(number) > names.length) number = number.slice(0, -1);
      if (Number(number) <= names.length) {
        cursor += 1 + number.length;
        backreference(number, from);
        return;
      }
    }
    const literal = readCharacter(false);
    if (literal === undefined) {
      cursor = from + 2;
      if (/\d/u.test(letter ?? "")) fail(`There is no group ${letter}.`, from);
      note("notSupported", "error", profile.label, `\\${letter}`);
    }
    say(literalSource(literal ?? letter ?? ""), from, cursor);
    test.push(literalSource(literal ?? letter ?? ""));
  }

  /** @param {string} letters @param {State} state */
  function applyLetters(letters, state) {
    let on = true;
    /** @type {string[]} */
    const changed = [];
    for (const letter of letters) {
      if (letter === "-") {
        on = false;
        continue;
      }
      // Python cannot switch its Unicode and ASCII modes off.
      if (
        !(letter === "^" ? flavor === "php" : profile.options.includes(letter)) ||
        (!on && flavor === "python" && /[au]/u.test(letter))
      )
        note("notSupported", "error", profile.label, `(?${on ? "" : "-"}${letter})`);
      if (letter === "^") {
        Object.assign(state, { i: false, m: false, s: false, x: false });
        continue;
      }
      changed.push(on ? letter : `-${letter}`);
      if (letter === "i") state.i = on;
      else if (letter === "m") state[flavor === "ruby" ? "s" : "m"] = on;
      else if (letter === "s") state.s = on;
      else if (letter === "x") state.x = on;
      else if (letter === "U" && flavor !== "java") state.ungreedy = on;
      else if (letter === "n") state.explicit = on;
      else if (letter === "a") state.ascii = on;
      else if (letter === "u" && flavor === "rust") state.ascii = !on;
      else if (/[uUdR]/u.test(letter) && flavor !== "python") untestable ||= "option";
    }
    return changed;
  }

  /** The modifiers JavaScript needs to go from one state to another. @param {State} before @param {State} after */
  function modifiers(before, after) {
    const on = ["i", "m", "s"].filter(
      (flag) => after[/** @type {'i'} */ (flag)] && !before[/** @type {'i'} */ (flag)],
    );
    const off = ["i", "m", "s"].filter(
      (flag) => !after[/** @type {'i'} */ (flag)] && before[/** @type {'i'} */ (flag)],
    );
    const text = `${on.join("")}${off.length ? `-${off.join("")}` : ""}`;
    const caseOnly = before.i === after.i ? "" : after.i ? "i" : "-i";
    return { read: `(?${text}:`, test: `(?${caseOnly}:` };
  }

  /** @param {State} state */
  function skipSpace(state, depth = 0) {
    while (cursor < source.length) {
      if (state.x && /\s/u.test(source[cursor])) cursor++;
      else if (state.x && source[cursor] === "#") {
        const from = cursor;
        const close = source.indexOf("\n", cursor);
        cursor = close < 0 ? source.length : close + 1;
        extras.push({
          start: from,
          end: close < 0 ? source.length : close,
          special: "comment",
          options: [],
          depth,
        });
      } else if (source.startsWith("(?#", cursor) && has("comment")) {
        const from = cursor;
        const close = source.indexOf(")", cursor);
        if (close < 0) fail("The comment is not closed.", from);
        cursor = close + 1;
        extras.push({ start: from, end: cursor, special: "comment", options: [], depth });
      } else return;
    }
  }

  /** @param {State} state @param {number} testStart */
  function quantifier(state, testStart) {
    skipSpace(state);
    const from = cursor;
    let body = /^[*+?]/u.exec(source[cursor] ?? "")?.[0];
    if (body) cursor++;
    else {
      const counted = /^\{\s*(\d*)\s*(?:(,)\s*(\d*)\s*)?\}/u.exec(source.slice(cursor));
      if (!counted || (!counted[1] && (!counted[3] || !has("upto")))) return;
      if (counted[1] && counted[3] && Number(counted[3]) < Number(counted[1]))
        fail("The repetition's upper bound is smaller than its lower bound.");
      body = `{${counted[1] || "0"}${counted[2] ?? ""}${counted[3] ?? ""}}`;
      cursor += counted[0].length;
    }
    // JavaScript clears a group at each repetition; the other engines keep its last value.
    if (
      body !== "?" &&
      test.slice(testStart).some((piece) => typeof piece !== "string" && "open" in piece)
    )
      note("loopCaptures", "info");
    let lazy = state.ungreedy;
    let keeps = false;
    if (source[cursor] === "?") {
      lazy = !lazy;
      cursor++;
    } else if (source[cursor] === "+") {
      if (flavor === "ruby" && body.startsWith("{"))
        fail("This reader does not follow a repeated repetition.");
      need("possessive", source.slice(from, cursor + 1));
      if (flavor === "python") note("python311", "info");
      keeps = true;
      lazy = false;
      cursor++;
    }
    say(`${body}${lazy ? "?" : ""}`, from, cursor);
    if (keeps) {
      possessive.add(read.length);
      const number = ++atomics;
      test.splice(testStart, 0, "(?=", { atomic: number });
      test.push(body, "))", { atomicBack: number });
    } else test.push(`${body}${lazy ? "?" : ""}`);
    if (/^[*+?]/u.test(source[cursor] ?? ""))
      fail("A repetition cannot directly follow another one.");
  }

  /** @param {State} state @param {number} depth */
  function readGroup(state, depth) {
    const from = cursor;
    const rest = source.slice(cursor);
    const inner = { ...state };
    const testStart = test.length;
    const readStart = read.length;
    /** @param {number} length @param {string} reading @param {TestPiece[]} testing */
    const open = (length, reading, ...testing) => {
      cursor += length;
      say(reading, from, cursor);
      test.push(...testing);
    };
    /** @param {TestPiece[]} closing */
    const finish = (...closing) => {
      branches(inner, depth + 1);
      if (source[cursor] !== ")") fail("The group is not closed.", from);
      cursor++;
      say(")", cursor - 1, cursor);
      test.push(...closing);
      return true;
    };
    if (rest.startsWith("(*") && has("verbs")) {
      const close = source.indexOf(")", cursor);
      if (close < 0) fail("The instruction is not closed.", from);
      cursor = close + 1;
      if (/^\(\*(?:UTF8?|UCP|ANYCRLF|CRLF|LF|CR|ANY)\)/u.test(rest)) {
        extras.push({ start: from, end: cursor, special: "engine setting", options: [], depth });
        return false;
      }
      sayPhrase("special: engine instruction", from, cursor);
      untestable ||= "verb";
      return true;
    }
    const named = /^\(\?(?:P?<([^=!>][^>]*)>|'([^']+)')/u.exec(rest);
    if (named) {
      const name = named[1] ?? named[2];
      need(rest.startsWith("(?P") ? "P" : named[2] ? "quote" : "name", named[0]);
      if (flavor === "csharp" && name.includes("-")) {
        note("balancing", "info");
        untestable ||= "balancing";
      }
      opened.push(name);
      open(named[0].length, `(?<${name}>`, { open: captures++ });
      return finish(")");
    }
    const look = /^\(\?(<?)[=!]/u.exec(rest);
    if (look) {
      need(look[1] ? "behind" : "ahead", look[0]);
      open(look[0].length, look[0], look[0]);
      return finish(")");
    }
    if (rest.startsWith("(?>")) {
      need("atomic", "(?>");
      if (flavor === "python") note("python311", "info");
      groups.set(readStart, { atomic: true });
      const number = ++atomics;
      open(3, "(?:", "(?:(?=", { atomic: number });
      return finish("))", { atomicBack: number }, ")");
    }
    if (rest.startsWith("(?|")) {
      need("reset", "(?|");
      untestable ||= "reset";
      open(3, "(?:", "(?:");
      return finish(")");
    }
    const pythonBack = /^\(\?P=([^)]+)\)/u.exec(rest);
    if (pythonBack) {
      cursor += pythonBack[0].length;
      need("Pback", pythonBack[0]);
      backreference(pythonBack[1], from);
      return true;
    }
    const call = /^\(\?(?:(?:P>|&)([^)]+)|(R|[+-]?\d+))\)/u.exec(rest);
    if (call) {
      cursor += call[0].length;
      need("call", call[0]);
      recursion(call[1] ?? (call[2] === "0" ? "R" : call[2]), from);
      return true;
    }
    if (/^\(\?\(\?<?[=!]/u.test(rest))
      fail("This reader does not follow a lookaround used as a condition yet.");
    const condition = /^\(\?\((?:<([^>]+)>|'([^']+)'|([^)?]+))\)/u.exec(rest);
    if (condition) {
      need("conditional", "(?(");
      groups.set(readStart, { condition: condition[1] ?? condition[2] ?? condition[3] });
      untestable ||= "conditional";
      open(condition[0].length, "(?:", "(?:");
      return finish(")");
    }
    const flags = /^\(\?([a-zA-Z^-]*)([:)])/u.exec(rest);
    if (flags) {
      const changed = applyLetters(flags[1], inner);
      const { read: reading, test: testing } = modifiers(state, inner);
      if (flags[2] === ":") {
        open(flags[0].length, reading, testing);
        return finish(")");
      }
      cursor += flags[0].length;
      if (!started && depth === 0) {
        Object.assign(state, inner);
        Object.assign(global, inner);
        extras.push({ start: from, end: cursor, special: "", options: changed, depth });
        return false;
      }
      if (!has("flag-scope")) note("lateFlags", "error", profile.label, flags[0]);
      Object.assign(state, inner);
      groups.set(readStart, { special: changed });
      say(reading, from, cursor);
      test.splice(testStart, 0, testing);
      return { reading, testing };
    }
    if (rest.startsWith("(?"))
      fail(`${profile.label} groups cannot start with ${rest.slice(0, 3)}.`);
    if (state.explicit) open(1, "(?:", "(?:");
    else {
      opened.push(null);
      open(1, "(", { open: captures++ });
    }
    return finish(")");
  }

  /** @param {State} state @param {number} depth */
  function branches(state, depth) {
    if (depth > 60) fail("Groups are nested too deeply.");
    /** @type {{reading: string, testing: string}[]} */
    const implicit = [];
    const closeImplicit = () => {
      for (const _ of implicit) {
        say(")", cursor, cursor);
        test.push(")");
      }
    };
    while (true) {
      skipSpace(state, depth);
      const from = cursor;
      const character = source[cursor];
      if (character === undefined) break;
      if (character === ")") {
        if (depth > 0) break;
        fail("There is a closing parenthesis without an opening one.");
      }
      if (character === "|") {
        const reopen = flavor === "ruby" ? [] : implicit;
        if (reopen.length) closeImplicit();
        cursor++;
        say("|", from, cursor);
        test.push("|");
        for (const { reading, testing } of reopen) {
          groups.set(read.length, { special: [] });
          say(reading, cursor, cursor);
          test.push(testing);
        }
        started = true;
        continue;
      }
      const testStart = test.length;
      if (character === "(") {
        const result = readGroup(state, depth);
        if (result === false) continue;
        started = true;
        if (typeof result === "object") {
          implicit.push(result);
          continue;
        }
      } else {
        started = true;
        if (character === "[") classAtom(state, from);
        else if (character === "\\") escapeAtom(state);
        else if (character === "^" || character === "$") {
          cursor++;
          const line = flavor === "ruby" || state.m;
          const start = character === "^";
          phrases.set(read.length, `${line ? "line " : ""}${start ? "start" : "end"}`);
          say(character, from, cursor);
          test.push(start ? lineStart(state) : lineEnd(state));
          if (flavor === "ruby") note("rubyLines", "warning");
          else if (!start && !line && profile.dollar === "newline" && !state.strictEnd)
            note("dollarNewline", "warning", profile.label, flavor === "python" ? "\\Z" : "\\z");
        } else if (character === ".") {
          cursor++;
          say(".", from, cursor);
          test.push(state.s ? "[\\s\\S]" : `[^${breaks}]`);
        } else if (/[*+?]/u.test(character)) fail("There is nothing to repeat here.");
        else if (character === "{" && /^(?:java|rust)$/u.test(flavor))
          fail("A literal { needs a backslash here.");
        else {
          const literal = String.fromCodePoint(source.codePointAt(cursor) ?? 0);
          cursor += literal.length;
          say(literalSource(literal), from, cursor);
          test.push(literalSource(literal));
        }
      }
      if (test.length > testStart || read.length) quantifier(state, testStart);
    }
    closeImplicit();
  }

  branches({ ...global }, 0);
  if (cursor < source.length) fail("The pattern could not be read to its end.");

  /** Give every capture its number once all helper groups are known. */
  function buildTest() {
    /** @type {number[]} */
    const numbers = [];
    /** @type {number[]} */
    const helpers = [];
    let count = 0;
    for (const piece of test) {
      if (typeof piece === "string") continue;
      if ("open" in piece) numbers[piece.open] = ++count;
      if ("atomic" in piece) helpers[piece.atomic] = ++count;
    }
    const order = opened.map((_, index) => captureNumber(index));
    const text = test
      .map((piece) => {
        if (typeof piece === "string") return piece;
        if ("open" in piece || "atomic" in piece) return "(";
        if ("atomicBack" in piece) return `(?:\\${helpers[piece.atomicBack]})`;
        const { back } = piece;
        const index = typeof back === "number" ? order.indexOf(back) : opened.lastIndexOf(back);
        return `(?:\\${numbers[index]})`;
      })
      .join("");
    return {
      source: text || "(?:)",
      flags: global.i ? "iv" : "v",
      captures: opened
        .map((name, index) => ({ index: order[index], name, group: numbers[index] }))
        .sort((left, right) => left.index - right.index),
    };
  }

  const readFlags = `${global.i ? "i" : ""}${global.m ? "m" : ""}${global.s ? "s" : ""}${sets ? "v" : "u"}`;
  /** @param {PositionedAtom} atom */
  const adjust = (atom) => {
    if (possessive.has(atom.end)) atom.possessive = true;
    if (atom.group) Object.assign(atom.group, groups.get(atom.index));
    else if (!atom.assertion && !atom.alternation) {
      const phrase = phrases.get(atom.index);
      if (phrase !== undefined) {
        atom.phrase = phrase;
        delete atom.literal;
      }
    }
  };
  if (/^(?:python|php|ruby)$/u.test(flavor) && read.includes("(?<") && /\(\?<[=!]/u.test(read)) {
    const atoms = readAll(read, readFlags);
    forEachAtom(atoms, adjust);
    forEachAtom(atoms, ({ assertion }) => {
      if (assertion?.direction !== "behind") return;
      const branches = assertion.atoms[0]?.alternation?.branches.map((branch) => branch.atoms);
      const widths = (flavor === "ruby" && branches ? branches : [assertion.atoms]).map(matchWidth);
      if (flavor === "php" && widths.some(([, max]) => max === Infinity))
        note("lookbehindBounded", "error", profile.label);
      else if (/^(?:python|ruby)$/u.test(flavor) && widths.some(([min, max]) => min !== max))
        note("lookbehindFixed", "error", profile.label);
    });
  }

  return {
    read,
    readFlags,
    starts,
    ends,
    extras,
    notes: [...notes.values()],
    unicodeWords: profile.unicode && !global.ascii,
    options: ["i", "m", "s", "x"].filter((flag) => global[/** @type {'i'} */ (flag)]).join(""),
    untestable,
    test: untestable ? null : buildTest(),
    adjust,
  };
}
