import { FlavorError, PROFILES, translate } from "./flavors.js";
import { LIMITS } from "./limits.js";
import { optionsMeaning } from "./reading-words.js";
import { describe, forEachAtom, nativeReading, readAll } from "./regex-to-rules.js";
import { findTraps } from "./traps.js";
import { unwrap } from "./unwrap.js";
import { wordingFor } from "./wording.js";

/** @typedef {import('../index.d.ts').RegexFlavor} RegexFlavor */
/** @typedef {import('../index.d.ts').RegexReading} RegexReading */

/** Every engine this reader follows, most asked for first. */
export const FLAVORS = Object.freeze(
  /** @type {RegexFlavor[]} */ (["javascript", ...Object.keys(PROFILES)]),
);

/** Syntax that points to an engine: [syntax, {engine: weight}, true when it can sit in a class].
 * A sign also rules JavaScript out.
 * @type {[RegExp, Record<string, number>, boolean?][]}
 */
const SIGNS = [
  [/\(\?P[<=]/u, { python: 3, go: 1, rust: 1, php: 1 }],
  [/\\Z/u, { python: 2, java: 1, csharp: 1, php: 1, ruby: 1 }],
  [/\\A(?!.*\(\?P<).*\\z/su, { ruby: 2, php: 1 }],
  [/\\A|\\z/u, { go: 0.5 }],
  [/\[\[?:\^?[a-z]+:\]/u, { php: 2, ruby: 1, go: 1 }],
  [/\\h\{\d/u, { ruby: 4 }, true],
  [/\\h/u, { php: 2, java: 1 }, true],
  [/\\[RKX]|\\Q/u, { php: 2, java: 1 }],
  [/\(\?(?:\||R\)|&|P>|[+-]?\d+\)|\((?:DEFINE|R))|\(\*/u, { php: 4 }],
  [/\\g</u, { ruby: 4 }],
  [/\(\?<[A-Za-z_]?\w*-\w+>|[^\\[]-\[[^\]]+\]\]|\\p\{Is[A-Z]/u, { csharp: 3, java: 1 }, true],
  [/\\p\{(?:java\w+|Alnum|Alpha|Punct|Upper|Lower|XDigit|IsAlphabetic)\}/u, { java: 4 }, true],
  [/\[[^\]]*&&/u, { java: 2, ruby: 1.5 }, true],
  [/[*+?}]\+/u, { java: 1.5, php: 2 }],
  [/\(\?>/u, { php: 2, ruby: 1, csharp: 1 }],
  [/\(\?\(/u, { php: 2, csharp: 1, python: 1 }],
  [/\\b\{(?:start|end)|\\[<>]/u, { rust: 4 }],
  [/\(\?[imsxUna^-]+\)|\(\?#/u, { python: 1, php: 1, go: 1 }],
  [/\{,\d+\}/u, { python: 1 }],
  [/\\U[\da-fA-F]{8}|\\N\{/u, { python: 2 }],
  [/\\x\{/u, { php: 2, go: 1 }],
];

const LETTERS = /** @type {Record<string, RegExp>} */ ({
  javascript: /^[dgimsuvy]*$/u,
  php: /^[imsxADSUXJunr]*$/u,
  ruby: /^[imxounse]*$/u,
});

/** Blank what only looks like a sign: escaped punctuation, and quantifiers inside a class.
 * @param {string} pattern @param {boolean} classes Keep the classes.
 */
function signText(pattern, classes) {
  const text = pattern.replace(/\\[^A-Za-z0-9<>]/gu, "  ");
  return classes ? text : text.replace(/\[\^?\]?[^\]]*\]/gu, "[]");
}

/** @param {string} pattern @param {string} options */
function nativeRegex(pattern, options) {
  if (!LETTERS.javascript.test(options)) return null;
  for (const flags of /[uv]/u.test(options) ? [options] : [`${options}u`, options])
    try {
      const regex = new RegExp(pattern, flags);
      return flags === options ? regex : new RegExp(pattern, options);
    } catch {
      // The other mode may still accept it.
    }
  return null;
}

/** @param {string} pattern @param {string} flavor @param {string} options */
function attempt(pattern, flavor, options) {
  try {
    return translate(pattern, flavor, options);
  } catch (error) {
    if (error instanceof FlavorError) return error;
    throw error;
  }
}

/** Find which engine a pattern was written for.
 * @param {string} pattern @param {string} options @param {string|undefined} hint
 * @returns {{flavor: string, candidates: string[], signed: boolean}}
 */
function detect(pattern, options, hint) {
  const texts = [signText(pattern, false), signText(pattern, true)];
  /** @type {Record<string, number>} */
  const scores = {};
  let signed = false;
  for (const [syntax, weights, inClass] of SIGNS) {
    if (!syntax.test(texts[inClass ? 1 : 0])) continue;
    signed = true;
    for (const [flavor, weight] of Object.entries(weights))
      scores[flavor] = (scores[flavor] ?? 0) + weight;
  }
  if (hint === "ruby" || (options && !LETTERS.ruby.test(options))) scores.ruby ??= -9;
  if (options && !LETTERS.javascript.test(options)) scores.php = (scores.php ?? 0) + 2;
  if (hint) scores[hint] = 99;
  const order = Object.keys(PROFILES)
    .filter((flavor) => {
      const result = attempt(pattern, flavor, options);
      return (
        !(result instanceof Error) && !result.notes.some(({ severity }) => severity === "error")
      );
    })
    .sort((left, right) => (scores[right] ?? 0) - (scores[left] ?? 0));
  const native = nativeRegex(pattern, options);
  if (native && (hint === "javascript" || !signed || /[uv]/u.test(options)))
    order.splice(hint && hint !== "javascript" ? 1 : 0, 0, "javascript");
  return { flavor: hint ?? order[0] ?? "", candidates: order, signed: signed || Boolean(hint) };
}

/** The parsed pattern behind a reading, in JavaScript syntax. `place` finds a part in the original.
 * @typedef {import('./samples.js').Tree & {place: (start: number, end: number) => [number, number]}} OpenTree
 */

/** Read a regex written for any supported engine, bare or inside a line of code.
 * @param {string} input
 * @param {import('../index.d.ts').ReadOptions} [options]
 * @returns {RegexReading}
 */
export const read = (input, options) => open(input, options).reading;

/** @param {string} input @param {import('../index.d.ts').ReadOptions} [options]
 * @returns {{reading: RegexReading, tree: OpenTree}}
 */
export function open(input, options = {}) {
  if (typeof input !== "string") throw new TypeError("Expected a regex as text.");
  const { flavor } = options;
  if (flavor !== undefined && !FLAVORS.includes(flavor))
    throw new RangeError(`Unknown regex flavor "${flavor}". Use one of: ${FLAVORS.join(", ")}.`);
  if (!input.trim()) throw new Error("Paste a regex first, such as `^\\d{4}$`.");
  return openPattern(unwrap(input, flavor), options);
}

/** @param {ReturnType<typeof unwrap>} found @param {import('../index.d.ts').ReadOptions} options
 * @returns {{reading: RegexReading, tree: OpenTree}}
 */
export function openPattern(
  { pattern, options, flavor: hint, form, offset },
  { flavor: chosen, language },
) {
  if (pattern.length > LIMITS.sourceLength)
    throw new Error(`A regex cannot exceed ${LIMITS.sourceLength} UTF-16 code units.`);
  const words = wordingFor(language);
  const found = detect(pattern, options, hint);
  const flavor = /** @type {RegexFlavor} */ (chosen ?? (found.flavor || "javascript"));
  const base = {
    flavor,
    detected: /** @type {RegexReading['detected']} */ (
      chosen ? "chosen" : hint ? "code" : found.signed ? "syntax" : "default"
    ),
    candidates: /** @type {RegexFlavor[]} */ (found.candidates),
    form,
    offset,
    source: pattern,
  };

  if (flavor === "javascript") {
    const regex = nativeRegex(pattern, options);
    if (!regex) {
      // Show why the engine refused it, or the nearest reader's reason.
      let reason = "This is not a valid JavaScript regex.";
      try {
        new RegExp(pattern, options);
      } catch (error) {
        if (error instanceof Error) reason = error.message;
      }
      const near = attempt(pattern, "php", "");
      if (!chosen && near instanceof FlavorError) throw new FlavorError(near.message, near.index);
      throw new Error(reason);
    }
    const { flags } = regex;
    const { summary, phrases, fragments } = describe(pattern, flags, {
      language,
      reading: nativeReading(pattern, flags),
    });
    /** @type {OpenTree} */
    const tree = {
      atoms: readAll(pattern, flags, nativeReading(pattern, flags)),
      source: pattern,
      flags,
      place: (start, end) => [start, end],
    };
    const names = new RegExp(`${pattern}|`, regex.flags).exec("");
    const count = (names?.length ?? 1) - 1;
    return {
      reading: {
        ...base,
        flags,
        summary,
        phrases,
        fragments,
        notes: trapNotes(tree, pattern, flags, words),
        javascript: { source: pattern, flags, captures: captureList(pattern, count) },
      },
      tree,
    };
  }

  // PHP is the only one whose u option changes what \w and \d match.
  const letters = options.replace(flavor === "php" ? /[gyvdoeS]/gu : /[gyuvdoeS]/gu, "");
  const translated = translate(pattern, flavor, letters);
  const { starts, ends, extras } = translated;
  const reading = describe(translated.read, translated.readFlags, {
    language,
    unicodeWords: translated.unicodeWords,
    adjust: translated.adjust,
  });
  /** @type {import('../index.d.ts').RegexFragment[]} */
  const fragments = [];
  for (const { start, end, meaning, depth, kind } of reading.fragments) {
    const from = starts[start];
    const to = ends[end - 1];
    if (from < to)
      fragments.push({
        start: from,
        end: to,
        source: pattern.slice(from, to),
        meaning,
        depth,
        kind,
      });
  }
  for (const { start, end, special, options: letters, depth } of extras)
    fragments.push({
      start,
      end,
      source: pattern.slice(start, end),
      meaning: special ? words.special[special] : optionsMeaning(letters, words),
      depth,
      kind: "structure",
    });
  fragments.sort((left, right) => left.start - right.start || right.end - left.end);

  /** @type {RegexReading['javascript']} */
  let javascript = null;
  if (translated.test) {
    try {
      new RegExp(translated.test.source, translated.test.flags);
      javascript = translated.test;
    } catch {
      // This runtime lacks a feature the equivalent pattern needs, such as scoped flags.
    }
  }
  const { label } = PROFILES[flavor];
  const atoms = readAll(translated.read, translated.readFlags);
  forEachAtom(atoms, translated.adjust);
  const tree = {
    atoms,
    source: translated.read,
    flags: translated.readFlags,
    /** @type {OpenTree['place']} */
    place: (start, end) => [starts[start] ?? pattern.length, ends[end - 1] ?? 0],
  };
  /** @type {RegexReading} */
  const result = {
    ...base,
    flags: translated.options,
    summary: reading.summary,
    phrases: reading.phrases.map(({ start, end, parts }) => ({
      start,
      end,
      parts: parts.map(([from, to]) => tree.place(from, to)),
    })),
    fragments,
    notes: [
      ...trapNotes(tree, pattern, letters, words),
      ...[
        ...translated.notes,
        {
          code: javascript ? "translated" : "untestable",
          severity: /** @type {const} */ ("info"),
          values: [label],
        },
      ].map(({ code, severity, values }) => ({
        code,
        severity,
        message: words.notes[code](values[0] ?? label, values[1] ?? ""),
      })),
    ],
    javascript,
  };
  return { reading: result, tree };
}

/** @param {OpenTree} tree @param {string} pattern @param {string} options @param {import('./wording.js').Wording} words
 * @returns {import('../index.d.ts').ReadingNote[]}
 */
const trapNotes = (tree, pattern, options, words) =>
  findTraps(tree, pattern, options).map(({ code, values, start, end, replacement }) => ({
    code,
    severity: "warning",
    message: words.notes[code](values[0], values[1] ?? ""),
    start,
    end,
    replacement,
  }));

/** Name the captures of a native pattern, in order. @param {string} pattern @param {number} count */
function captureList(pattern, count) {
  /** @type {(string|null)[]} */
  const names = [];
  let inClass = false;
  for (let index = 0; index < pattern.length && names.length < count; index++) {
    const character = pattern[index];
    if (character === "\\") index++;
    else if (character === "[") inClass = true;
    else if (character === "]") inClass = false;
    else if (character === "(" && !inClass) {
      const name = /^\(\?<([^=!>][^>]*)>/u.exec(pattern.slice(index));
      if (name) names.push(name[1]);
      else if (pattern[index + 1] !== "?") names.push(null);
    }
  }
  return names.map((name, index) => ({ index: index + 1, name, group: index + 1 }));
}
