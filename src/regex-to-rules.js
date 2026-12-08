import { PATH_SEGMENT_EXCLUDED } from "./ast.js";
import { CompileError, fail } from "./diagnostics.js";
import { quoteText } from "./display.js";
import { applyModifiers } from "./flags.js";
import { LIMITS, parse } from "./parser.js";

const ESCAPED_ATOMS = new Map([
  ["d", "digit"],
  ["D", "not digit"],
  ["w", "word"],
  ["W", "not word"],
  ["s", "space"],
  ["S", "not space"],
]);

const CLASS_ATOMS = new Map([
  ["0-9", "digit"],
  ["^0-9", "not digit"],
  ["A-Z", "uppercase letter"],
  ["a-z", "lowercase letter"],
  ["A-Za-z", "letter"],
  ["a-zA-Z", "letter"],
  ["0-9A-Fa-f", "hex digit"],
  ["0-9a-fA-F", "hex digit"],
  ["A-F0-9a-f", "hex digit"],
  ["A-Fa-f0-9", "hex digit"],
  ["a-f0-9A-F", "hex digit"],
  ["a-fA-F0-9", "hex digit"],
]);

const CONTROL_ESCAPES = new Map([
  ["f", "\f"],
  ["n", "\n"],
  ["r", "\r"],
  ["t", "\t"],
  ["v", "\v"],
]);

const UNSUPPORTED_HINT =
  "Supported syntax includes literals, anchors, common character classes, greedy/lazy repetition, nested groups, captures, backward capture references, ordered alternatives, lookahead/lookbehind and d/g/i/m/s/u/v/y flags. Forward/open references are not supported.";
const LINE_TERMINATORS = ["\n", "\r", "\u2028", "\u2029"];

/** @typedef {{legacy: boolean, captureCount: number, hasNamedCapture: boolean}} Reading */
/** @typedef {{end: number, index?: number, literal?: string, phrase?: string, strings?: {value: string, codePoints?: string[]}[], classSet?: {operation: import('./ast.js').ClassSetOperation, negative: boolean, members: SetOperandToken[], close: number}, empty?: boolean, allCharacters?: boolean, nativeDot?: boolean, category?: string, set?: {values: string[], negative: boolean}, group?: {capturing: boolean, name: string|null, modifiers?: string, atoms: PositionedAtom[], close: number, openEnd?: number}, assertion?: {direction: 'ahead'|'behind', negative: boolean, atoms: PositionedAtom[], close: number, openEnd?: number}, alternation?: {branches: {atoms: PositionedAtom[], index: number}[], close: number}}} AtomToken */
/** @typedef {AtomToken & {index: number}} SetOperandToken */
/** @typedef {{end: number, kind: 'zeroOrMore'|'oneOrMore'|'optional'|'exact'|'range'|'atLeast'|null, min?: number, max?: number, lazy?: boolean}} QuantifierToken */
/** @typedef {AtomToken & QuantifierToken & {index: number}} PositionedAtom */

/** @param {string} message @param {number} index @param {string} [hint] @returns {never} */
function unsupported(message, index, hint = UNSUPPORTED_HINT) {
  fail("UNSUPPORTED_REGEX", message, { line: 1, column: index + 1 }, hint);
}

/** @param {string} left @param {string} right */
function joinsSurrogates(left, right) {
  return /[\ud800-\udbff]$/u.test(left) && /^[\udc00-\udfff]/u.test(right);
}

/** Legacy escapes have a different grammar, including capture-dependent decimal escapes.
 * @param {string} source @param {number} index @param {boolean} inClass @param {Reading} reading
 * @returns {AtomToken|undefined}
 */
function readLegacyEscape(source, index, inClass, reading) {
  const escaped = source[index + 1];
  if (/^[0-9]$/u.test(escaped)) {
    const digits = /^[0-9]+/u.exec(source.slice(index + 1))?.[0] ?? escaped;
    if (!inClass && escaped !== "0" && Number(digits) <= reading.captureCount) {
      return { end: index + 1 + digits.length, phrase: `same as capture ${digits}` };
    }
    const octal = /^(?:[0-3][0-7]{0,2}|[4-7][0-7]?)/u.exec(digits)?.[0];
    return octal
      ? { end: index + 1 + octal.length, literal: String.fromCharCode(Number.parseInt(octal, 8)) }
      : { end: index + 2, literal: escaped };
  }
  if (escaped === "c") {
    const following = source[index + 2] ?? "";
    if (/^[A-Za-z]$/u.test(following)) return undefined;
    if (inClass && /^[0-9_]$/u.test(following)) {
      return { end: index + 3, literal: String.fromCharCode(following.charCodeAt(0) % 32) };
    }
    return { end: index + 1, literal: "\\" };
  }
  if (escaped === "u" || escaped === "x") {
    const digits = source.slice(index + 2, index + (escaped === "u" ? 6 : 4));
    const valid = escaped === "u" ? /^[0-9a-f]{4}$/iu.test(digits) : /^[0-9a-f]{2}$/iu.test(digits);
    return valid
      ? {
          end: index + 2 + digits.length,
          literal: String.fromCharCode(Number.parseInt(digits, 16)),
        }
      : { end: index + 2, literal: escaped };
  }
  if (escaped === "k" && !inClass && reading.hasNamedCapture) return undefined;
  if (/[dDwWsSfnrtvb]/u.test(escaped) || (!inClass && escaped === "B")) return undefined;
  return { end: index + 2, literal: escaped };
}

/** @param {string} source @param {number} index @param {boolean} [inClass] @param {boolean} [unicodeSets] @param {Reading} [reading] @returns {AtomToken} */
function readEscape(source, index, inClass = false, unicodeSets = false, reading) {
  const escaped = source[index + 1];
  if (escaped === undefined) unsupported("The regex ends with an incomplete escape.", index);

  const legacy = reading?.legacy && readLegacyEscape(source, index, inClass, reading);
  if (legacy) return legacy;

  if (!inClass && /^[1-9]$/u.test(escaped)) {
    let end = index + 2;
    while (/^[0-9]$/u.test(source[end] ?? "")) end += 1;
    return { end, phrase: `same as capture ${Number(source.slice(index + 1, end))}` };
  }
  if (!inClass && source.startsWith("\\k<", index)) {
    const close = source.indexOf(">", index + 3);
    if (close < 0) unsupported("The named reference is not closed.", index);
    return {
      end: close + 1,
      phrase: `same as capture ${quoteText(readCaptureName(source, index + 3, close))}`,
    };
  }

  if (!inClass && ESCAPED_ATOMS.has(escaped)) {
    return { end: index + 2, phrase: ESCAPED_ATOMS.get(escaped) };
  }
  if (inClass && ESCAPED_ATOMS.has(escaped)) {
    return { end: index + 2, category: escaped };
  }

  if (inClass && unicodeSets && escaped === "q") return readStringSet(source, index);

  if (escaped === "p" || escaped === "P") {
    const close = source.indexOf("}", index + 3);
    if (source[index + 2] !== "{" || close < 0)
      unsupported("The Unicode property escape is incomplete.", index);
    return {
      end: close + 1,
      phrase: `${escaped === "P" ? "not " : ""}unicode property ${quoteText(source.slice(index + 3, close))}`,
    };
  }

  if (escaped === "u") {
    if (source[index + 2] === "{") {
      const close = source.indexOf("}", index + 3);
      if (close < 0) unsupported("The Unicode code-point escape is incomplete.", index);
      const digits = source.slice(index + 3, close);
      if (!/^[0-9a-f]+$/iu.test(digits)) {
        unsupported("Use hexadecimal digits in a Unicode code-point escape.", index);
      }
      const point = Number.parseInt(digits, 16);
      if (point > 0x10ffff) unsupported("The Unicode code point is out of range.", index);
      return { end: close + 1, literal: String.fromCodePoint(point) };
    }
    const digits = source.slice(index + 2, index + 6);
    if (!/^[0-9a-f]{4}$/iu.test(digits)) {
      unsupported("Use four hexadecimal digits in a Unicode escape.", index);
    }
    const unit = Number.parseInt(digits, 16);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const low = /^\\u([dD][c-fC-F][0-9a-fA-F]{2})$/u.exec(source.slice(index + 6, index + 12));
      if (low) {
        return {
          end: index + 12,
          literal: String.fromCharCode(unit, Number.parseInt(low[1], 16)),
        };
      }
    }
    return { end: index + 6, literal: String.fromCharCode(unit) };
  }

  if (escaped === "x") {
    const digits = source.slice(index + 2, index + 4);
    if (!/^[0-9a-f]{2}$/iu.test(digits)) {
      unsupported("Use two hexadecimal digits in a hexadecimal escape.", index);
    }
    return { end: index + 4, literal: String.fromCharCode(Number.parseInt(digits, 16)) };
  }

  if (escaped === "c" && /^[A-Za-z]$/u.test(source[index + 2] ?? "")) {
    return { end: index + 3, literal: String.fromCharCode(source.charCodeAt(index + 2) % 32) };
  }
  const control = CONTROL_ESCAPES.get(escaped);
  if (control !== undefined) return { end: index + 2, literal: control };
  if (escaped === "0") {
    if (/^[0-9]$/u.test(source[index + 2] ?? "")) {
      unsupported("Octal escapes cannot be translated.", index);
    }
    return { end: index + 2, literal: "\0" };
  }
  if (inClass && escaped === "b") return { end: index + 2, literal: "\b" };
  if (!inClass && (escaped === "b" || escaped === "B"))
    return { end: index + 2, phrase: escaped === "b" ? "word boundary" : "not word boundary" };

  const special = inClass
    ? unicodeSets
      ? "\\()[]{}/-|!#$%&*+,.:;<=>?@^`~"
      : "\\[]^-/"
    : "\\^$.*+?()[]{}|/";
  if (special.includes(escaped)) return { end: index + 2, literal: escaped };
  unsupported(`The escape ${quoteText(`\\${escaped}`)} is not supported.`, index);
}

/** @param {string} source @param {number} start @returns {AtomToken} */
function readStringSet(source, start) {
  if (source[start + 2] !== "{") unsupported("The string set needs an opening brace.", start);
  const values = [];
  let value = "";
  /** @type {string[]} */
  let points = [];
  let separateSurrogates = false;
  let cursor = start + 3;
  for (; cursor < source.length; ) {
    if (source[cursor] === "|" || source[cursor] === "}") {
      values.push({ value, ...(separateSurrogates ? { codePoints: points } : {}) });
      value = "";
      points = [];
      separateSurrogates = false;
      if (source[cursor] === "}") return { end: cursor + 1, strings: values };
      cursor += 1;
    } else if (source[cursor] === "\\") {
      const escaped = readEscape(source, cursor, true, true);
      if (escaped.literal === undefined)
        unsupported("String-set members contain only literals.", cursor);
      separateSurrogates ||= joinsSurrogates(value, escaped.literal);
      points.push(escaped.literal);
      value += escaped.literal;
      cursor = escaped.end;
    } else {
      const point = source.codePointAt(cursor);
      if (point === undefined) unsupported("Invalid string-set character.", cursor);
      const character = String.fromCodePoint(point);
      separateSurrogates ||= joinsSurrogates(value, character);
      points.push(character);
      value += character;
      cursor += character.length;
    }
  }
  unsupported("The string set is not closed.", start);
}

/** @param {string} source @param {number} start @param {number} depth @returns {AtomToken} */
function readUnicodeSet(source, start, depth) {
  if (depth >= LIMITS.groupDepth)
    fail("SET_DEPTH_LIMIT", `Groups and sets cannot nest more than ${LIMITS.groupDepth} levels.`, {
      line: 1,
      column: start + 1,
    });
  let cursor = start + 1;
  const negative = source[cursor] === "^";
  if (negative) cursor += 1;
  /** @type {import('./ast.js').ClassSetOperation} */
  let operation = "union";
  /** @type {SetOperandToken[]} */
  const members = [];
  /** @param {number} index @returns {AtomToken} */
  const readItem = (index) => {
    if (source[index] === "\\") return readEscape(source, index, true, true);
    if (source[index] === "[") return readCharacterClass(source, index, true, depth + 1);
    const point = source.codePointAt(index);
    if (point === undefined) unsupported("Invalid Unicode set operand.", index);
    const literal = String.fromCodePoint(point);
    return { literal, end: index + literal.length };
  };
  while (cursor < source.length && source[cursor] !== "]") {
    if (members.length && (source.startsWith("&&", cursor) || source.startsWith("--", cursor))) {
      const next = source.startsWith("&&", cursor) ? "intersection" : "subtraction";
      if (
        (operation !== "union" && operation !== next) ||
        (operation === "union" && members.length > 1)
      )
        unsupported("Mixing Unicode set operations needs an explicit nested set.", cursor);
      operation = next;
      cursor += 2;
    }
    const index = cursor;
    let member = readItem(cursor);
    if (source[member.end] === "-" && !source.startsWith("--", member.end)) {
      const upper = readItem(member.end + 1);
      if (member.literal === undefined || upper.literal === undefined)
        unsupported("A character range needs two single-code-point endpoints.", member.end);
      member = {
        end: upper.end,
        phrase: `range ${quoteText(member.literal)} to ${quoteText(upper.literal)}`,
      };
    }
    members.push({ ...member, index });
    cursor = member.end;
  }
  if (source[cursor] !== "]") unsupported("The Unicode set is not closed.", start);
  return { end: cursor + 1, classSet: { operation, negative, members, close: cursor } };
}

/** @param {string} source @param {number} start @param {boolean} [unicodeSets] @param {number} [depth] @param {Reading} [reading] @returns {AtomToken} */
function readCharacterClass(source, start, unicodeSets = false, depth = 0, reading) {
  let contentStart = start + 1;
  let negative = false;
  if (source[contentStart] === "^") {
    negative = true;
    contentStart += 1;
  }

  let end = contentStart;
  let escaped = false;
  for (; end < source.length; end += 1) {
    const character = source[end];
    if (escaped) escaped = false;
    else if (character === "\\") {
      if (unicodeSets && source[end + 1] === "q") {
        end = readStringSet(source, end).end - 1;
        continue;
      }
      escaped = true;
    } else if (
      unicodeSets &&
      (character === "[" || source.startsWith("&&", end) || source.startsWith("--", end))
    )
      return readUnicodeSet(source, start, depth);
    else if (character === "]") break;
  }
  if (end === source.length) unsupported("The character class is not closed.", start);

  const body = source.slice(contentStart, end);
  const known = CLASS_ATOMS.get(`${negative ? "^" : ""}${body}`);
  if (known) return { end: end + 1, phrase: known };

  const wordParts = body.match(/A-Z|a-z|0-9|_/gu);
  if (wordParts && wordParts.join("") === body && new Set(wordParts).size === 4) {
    return { end: end + 1, phrase: negative ? "not word" : "word" };
  }

  if (/^\\[dDwWsS]$/u.test(body)) {
    const category = body.charAt(1);
    const phrase = ESCAPED_ATOMS.get(negative ? swapClassCategory(category) : category);
    if (phrase) return { end: end + 1, phrase };
  }

  /** @type {string[]} */
  const values = [];
  /** @type {string[]} */
  const members = [];
  let complex = false;
  /** @param {number} index @returns {AtomToken} */
  const readItem = (index) => {
    if (source[index] === "\\") return readEscape(source, index, true, unicodeSets, reading);
    const point = reading?.legacy ? source.charCodeAt(index) : source.codePointAt(index);
    if (point === undefined) unsupported("Invalid character class.", index);
    const value = String.fromCodePoint(point);
    return { end: index + value.length, literal: value };
  };
  for (let index = contentStart; index < end; ) {
    const item = readItem(index);
    if (source[item.end] === "-" && item.end + 1 < end) {
      const upper = readItem(item.end + 1);
      if (reading?.legacy && (item.literal === undefined || upper.literal === undefined)) {
        const describe = (/** @type {AtomToken} */ member) =>
          member.literal === undefined
            ? ESCAPED_ATOMS.get(member.category ?? "")
            : quoteText(member.literal);
        members.push(describe(item) ?? "", quoteText("-"), describe(upper) ?? "");
        complex = true;
        index = upper.end;
        continue;
      }
      if (item.literal === undefined || upper.literal === undefined)
        unsupported("A character range needs two single-code-point endpoints.", item.end);
      members.push(`range ${quoteText(item.literal)} to ${quoteText(upper.literal)}`);
      complex = true;
      index = upper.end;
    } else if (item.literal !== undefined) {
      values.push(item.literal);
      members.push(quoteText(item.literal));
      index = item.end;
    } else {
      if (item.strings) {
        members.push(
          ...item.strings.map((string) =>
            string.codePoints
              ? `string code points: ${string.codePoints.map(quoteText).join(" + ")}`
              : `string ${quoteText(string.value)}`,
          ),
        );
        complex = true;
        index = item.end;
        continue;
      }
      const phrase = item.category ? ESCAPED_ATOMS.get(item.category) : item.phrase;
      if (!phrase) unsupported("This character-class escape is not supported.", index);
      members.push(phrase);
      complex = true;
      index = item.end;
    }
  }

  if (members.length === 0) {
    if (unicodeSets) return readUnicodeSet(source, start, depth);
    if (negative) return { end: end + 1, phrase: "any character", allCharacters: true };
    if (reading) return { end: end + 1, phrase: "empty character class" };
    unsupported("An empty character class has no rule-language equivalent.", start);
  }
  if (complex)
    return {
      end: end + 1,
      phrase: `${negative ? "not " : ""}character class: ${members.join(", ")}`,
    };
  if (negative) {
    const excluded = new Set(values);
    if (
      excluded.size === PATH_SEGMENT_EXCLUDED.length &&
      PATH_SEGMENT_EXCLUDED.every((value) => excluded.has(value))
    )
      return { end: end + 1, phrase: "path segment character" };
  }
  if (values.length === 1 && !negative) {
    return { end: end + 1, literal: values[0] };
  }
  const phrase = negative ? "none of:" : "one of:";
  return {
    end: end + 1,
    phrase: `${phrase} ${values.map(quoteText).join(", ")}`,
    set: { values, negative },
  };
}

/** @param {string} category */
function swapClassCategory(category) {
  return { d: "D", D: "d", w: "W", W: "w", s: "S", S: "s" }[category] ?? category;
}

/** @param {string} source @param {number} start @param {number} end */
function readCaptureName(source, start, end) {
  let name = "";
  for (let index = start; index < end; ) {
    if (source[index] === "\\") {
      const escaped = readEscape(source, index);
      if (escaped.literal === undefined) unsupported("Unsupported capture-name escape.", index);
      name += escaped.literal;
      index = escaped.end;
    } else {
      name += source[index];
      index += 1;
    }
  }
  return name;
}

/** @param {string} source @param {number} start @param {boolean} multiline @param {number} depth @param {boolean} unicodeSets @param {Reading} [reading] @returns {AtomToken} */
function readGroup(source, start, multiline, depth, unicodeSets, reading) {
  // The compiler wraps repeated literals and numeric references without adding a rule block.
  const scalarLimit =
    depth === LIMITS.groupDepth &&
    (source.startsWith("(?:", start) || source.startsWith("(?m:", start));
  if (depth >= LIMITS.groupDepth && !scalarLimit) {
    fail("GROUP_DEPTH_LIMIT", `Groups cannot nest more than ${LIMITS.groupDepth} levels.`, {
      line: 1,
      column: start + 1,
    });
  }
  const assertion = /^\(\?(<)?([=!])/u.exec(source.slice(start));
  if (assertion) {
    const openEnd = start + assertion[0].length;
    const { atoms, end: close } = readDisjunction(
      source,
      openEnd,
      multiline,
      depth + 1,
      unicodeSets,
      reading,
    );
    if (source[close] !== ")") unsupported("The assertion is not closed.", start);
    return {
      end: close + 1,
      assertion: {
        direction: assertion[1] ? "behind" : "ahead",
        negative: assertion[2] === "!",
        atoms,
        close,
        openEnd,
      },
    };
  }
  const modifier = /^\(\?((?:[ims]+(?:-[ims]*)?|-[ims]+)):/u.exec(source.slice(start));
  const capturing = !modifier && !source.startsWith("(?:", start);
  let name = null;
  let contentStart = start + (modifier ? modifier[0].length : capturing ? 1 : 3);
  if (source.startsWith("(?<", start)) {
    const close = source.indexOf(">", start + 3);
    if (close < 0) unsupported("The capture name is not closed.", start);
    name = readCaptureName(source, start + 3, close);
    contentStart = close + 1;
  } else if (capturing && source[start + 1] === "?") {
    unsupported("Only capturing and noncapturing groups can be translated.", start);
  }
  const { atoms, end: close } = readDisjunction(
    source,
    contentStart,
    modifier ? applyModifiers(multiline ? "m" : "", modifier[1]).includes("m") : multiline,
    depth + 1,
    unicodeSets,
    reading,
  );
  if (source[close] !== ")") unsupported("The group is not closed.", start);
  const end = close + 1;
  if (reading) {
    return {
      end,
      group: {
        capturing,
        name,
        atoms,
        close,
        openEnd: contentStart,
        ...(modifier ? { modifiers: modifier[1] } : {}),
      },
    };
  }
  if (modifier) {
    if (scalarLimit) {
      const atom = atoms[0];
      if (
        modifier[1] === "m" &&
        atoms.length === 1 &&
        atom.kind === null &&
        (atom.phrase === "line start" || atom.phrase === "line end") &&
        !/^[*+?{]/u.test(source[end] ?? "")
      )
        return { end, phrase: atom.phrase, index: atom.index };
      fail("GROUP_DEPTH_LIMIT", `Groups cannot nest more than ${LIMITS.groupDepth} levels.`, {
        line: 1,
        column: start + 1,
      });
    }
    return { end, group: { capturing: false, name: null, modifiers: modifier[1], atoms, close } };
  }
  if (capturing) return { end, group: { capturing, name, atoms, close } };
  if (atoms.length === 0) return { end, phrase: "any character", empty: true };
  if (
    atoms.length === 1 &&
    atoms[0].kind === null &&
    atoms[0].phrase?.startsWith("same as capture ")
  )
    return { end, phrase: atoms[0].phrase, index: atoms[0].index };

  // Keep the existing compact literal-group output when merging cannot join surrogate atoms.
  let value = "";
  for (const atom of atoms) {
    if (atom.literal === undefined || atom.kind !== null || joinsSurrogates(value, atom.literal)) {
      if (scalarLimit)
        fail("GROUP_DEPTH_LIMIT", `Groups cannot nest more than ${LIMITS.groupDepth} levels.`, {
          line: 1,
          column: start + 1,
        });
      if (atoms.length === 1 && atom.alternation && atom.kind === null)
        return { end, alternation: { ...atom.alternation, close } };
      return { end, group: { capturing, name, atoms, close } };
    }
    value += atom.literal;
  }
  return { end, literal: value };
}

/** @param {string} source @param {number} index @param {Reading} [reading] @returns {QuantifierToken} */
function readQuantifier(source, index, reading) {
  const character = source[index];
  if (character === "*") return { end: index + 1, kind: "zeroOrMore" };
  if (character === "+") return { end: index + 1, kind: "oneOrMore" };
  if (character === "?") return { end: index + 1, kind: "optional" };
  if (character !== "{") return { end: index, kind: null };

  const match = /^\{([0-9]+)(?:,([0-9]*))?\}/u.exec(source.slice(index));
  if (!match && reading?.legacy) return { end: index, kind: null };
  if (!match) unsupported("This repetition form cannot be translated.", index);
  const min = Number(match[1]);
  if (!reading && (!Number.isSafeInteger(min) || min > LIMITS.repetition)) {
    unsupported(`Repetition counts cannot exceed ${LIMITS.repetition}.`, index);
  }
  if (match[2] === undefined) return { end: index + match[0].length, kind: "exact", min };
  if (match[2] === "") {
    const kind = min === 0 ? "zeroOrMore" : min === 1 ? "oneOrMore" : "atLeast";
    return { end: index + match[0].length, kind, min };
  }
  const max = Number(match[2]);
  if (!reading && (!Number.isSafeInteger(max) || max > LIMITS.repetition)) {
    unsupported(`Repetition counts cannot exceed ${LIMITS.repetition}.`, index);
  }
  if (max < min)
    unsupported("The repetition's upper bound is smaller than its lower bound.", index);
  if (min === 0 && max === 1) return { end: index + match[0].length, kind: "optional" };
  return { end: index + match[0].length, kind: "range", min, max };
}

/** @param {string} source @param {number} start @param {boolean} multiline @param {number} depth @param {boolean} unicodeSets @param {Reading} [reading] @returns {{atoms: PositionedAtom[], end: number}} */
function readSequence(source, start, multiline, depth, unicodeSets, reading) {
  /** @type {PositionedAtom[]} */
  const atoms = [];
  let cursor = start;
  while (cursor < source.length) {
    const index = cursor;
    const character = source[cursor];
    if (character === "|" || (character === ")" && depth > 0)) break;
    if (character === "^" && (reading || atoms.length === 0)) {
      const absolute = !reading && source.startsWith("^(?<![\\s\\S])", cursor);
      cursor += absolute ? "^(?<![\\s\\S])".length : 1;
      atoms.push({
        phrase: absolute || !multiline ? "start" : "line start",
        kind: null,
        index,
        end: cursor,
      });
      continue;
    }
    const absoluteEnd = !reading && character === "$" && source.startsWith("$(?![\\s\\S])", cursor);
    const anchorEnd = cursor + (absoluteEnd ? "$(?![\\s\\S])".length : 1);
    if (
      character === "$" &&
      (reading ||
        anchorEnd === source.length ||
        source[anchorEnd] === "|" ||
        (depth > 0 && source[anchorEnd] === ")"))
    ) {
      cursor = anchorEnd;
      atoms.push({
        phrase: absoluteEnd || !multiline ? "end" : "line end",
        kind: null,
        index,
        end: cursor,
      });
      continue;
    }
    if (character === "^" || character === "$" || character === ")") {
      unsupported(
        "Only a start anchor at the beginning and an end anchor at the end can be translated.",
        index,
      );
    }
    /** @type {AtomToken} */
    let atom;
    if (character === "[") atom = readCharacterClass(source, cursor, unicodeSets, depth, reading);
    else if (character === "\\") atom = readEscape(source, cursor, false, unicodeSets, reading);
    else if (character === "(")
      atom = readGroup(source, cursor, multiline, depth, unicodeSets, reading);
    else if (character === ".")
      atom = { phrase: "any character", end: cursor + 1, nativeDot: true };
    else if ((reading?.legacy ? "*+?" : "*+?{}]").includes(character))
      unsupported("Unexpected regex operator.", cursor);
    else {
      const point = reading?.legacy ? source.charCodeAt(cursor) : source.codePointAt(cursor);
      if (point === undefined) unsupported("Invalid regex character.", cursor);
      const literal = String.fromCodePoint(point);
      atom = { literal, end: cursor + literal.length };
    }
    cursor = atom.end;
    let quantifier = readQuantifier(source, cursor, reading);
    cursor = quantifier.end;
    if (quantifier.kind !== null && source[cursor] === "?")
      quantifier = { ...quantifier, lazy: true, end: ++cursor };
    if (atom.empty) quantifier = { ...quantifier, end: cursor, kind: "exact", min: 0 };
    atoms.push({ ...atom, ...quantifier, index: atom.index ?? index });
  }
  return { atoms, end: cursor };
}

/** @param {string} source @param {number} start @param {boolean} multiline @param {number} depth @param {boolean} unicodeSets @param {Reading} [reading] @returns {{atoms: PositionedAtom[], end: number}} */
function readDisjunction(source, start, multiline, depth, unicodeSets, reading) {
  /** @type {{atoms: PositionedAtom[], index: number}[]} */
  const branches = [];
  let cursor = start;
  while (true) {
    const { atoms, end } = readSequence(source, cursor, multiline, depth, unicodeSets, reading);
    branches.push({ atoms, index: cursor });
    cursor = end;
    if (source[cursor] !== "|") break;
    cursor += 1;
  }
  return {
    atoms:
      branches.length === 1
        ? branches[0].atoms
        : [{ alternation: { branches, close: cursor }, index: start, kind: null, end: cursor }],
    end: cursor,
  };
}

/** Legacy identity escapes and unpaired class/quantifier punctuation can be literal data.
 * @param {string} original @param {string} flags
 */
function normalizeLegacy(original, flags) {
  let source = "";
  /** @type {number[]} */
  const positions = [];
  /** @param {string} text @param {number} index */
  const append = (text, index) => {
    source += text;
    for (let unit = 0; unit < text.length; unit++) positions.push(index);
  };
  let inClass = false;
  let astralSensitive = false;
  let caseFoldSensitive = false;
  const hasIgnoreCase = flags.includes("i") || /\(\?[ms]*i[ms-]*:/u.test(original);
  for (let index = 0; index < original.length; index++) {
    const character = original[index];
    if (character === "\\") {
      const escaped = original[index + 1];
      if (escaped === "u" && original[index + 2] === "{") {
        unsupported("This legacy escape can change meaning in Unicode mode.", index);
      }
      const keepEscape = inClass ? "\\[]^-/b" : "\\^$.*+?()[]{}|/bBk";
      const identity =
        /^[\x20-\x7e]$/u.test(escaped) &&
        !keepEscape.includes(escaped) &&
        !/[0-9dDwWsSfnrtvcux]/u.test(escaped);
      if (identity) append(escaped, index);
      else {
        append(character, index);
        append(escaped, index + 1);
      }
      astralSensitive ||=
        /[DWS]/u.test(escaped) ||
        (escaped === "u" && /^[dD][89a-f]/iu.test(original.slice(index + 2, index + 4)));
      caseFoldSensitive ||= /[wWbBux]/u.test(escaped) || (identity && /[a-z]/iu.test(escaped));
      index++;
      continue;
    }
    astralSensitive ||= /[\ud800-\udfff]/u.test(character);
    caseFoldSensitive ||= /[a-z\u0080-\uffff]/iu.test(character);
    if (inClass) {
      if (character === "]") inClass = false;
    } else {
      if (character === "." || original.startsWith("[^", index)) astralSensitive = true;
      if (character === "[") inClass = true;
      if (character === "{" || character === "}" || character === "]") {
        const count = character === "{" && /^\{\d+(?:,\d*)?\}/u.exec(original.slice(index));
        if (count) {
          for (const digit of count[0]) append(digit, index++);
          index--;
        } else append(`\\${character}`, index);
        continue;
      }
    }
    append(character, index);
  }
  positions.push(original.length);
  try {
    new RegExp(source, `${flags}u`);
  } catch {
    fail(
      "UNICODE_FLAG_REQUIRED",
      "This regex uses legacy JavaScript syntax that cannot be translated to Unicode rules.",
      { line: 1, column: 1 },
    );
  }
  const caseWarning = hasIgnoreCase && caseFoldSensitive;
  return {
    source,
    positions,
    warning:
      astralSensitive && caseWarning
        ? "The editable rules use Unicode. Character counts and case-insensitive matches can differ from the original."
        : astralSensitive
          ? "The editable rules use Unicode. An emoji counts as one character there and can span two matching units in the original."
          : caseWarning
            ? "The editable rules use Unicode. Case-insensitive matching can differ for some non-ASCII letters."
            : undefined,
  };
}

/** @param {RegExp} regex @returns {{source: string, flags: string}} */
function nativeRegexInfo(regex) {
  /** @param {PropertyKey} property */
  const nativeValue = (property) => Reflect.get(RegExp.prototype, property, regex);
  try {
    // The native getter checks the RegExp brand across contexts without running the pattern.
    if (typeof nativeValue("global") !== "boolean") throw new TypeError();
  } catch {
    throw new TypeError("Expected a JavaScript RegExp.");
  }
  // The flags accessor reads properties; route them to native getters, not instance overrides.
  const nativeFlags = Reflect.get(
    RegExp.prototype,
    "flags",
    new Proxy({}, { get: (_target, property) => nativeValue(property) }),
  );
  if (/[^dgimsuvy]/u.test(nativeFlags)) {
    fail(
      "UNSUPPORTED_REGEX_FLAGS",
      "Only JavaScript flags d, g, i, m, s, u, v and y can be translated.",
      {
        line: 1,
        column: 1,
      },
    );
  }
  /** @type {string} */
  const source = nativeValue("source");
  if (source.length > LIMITS.sourceLength) {
    fail(
      "REGEX_SOURCE_LIMIT",
      `Regex source cannot exceed ${LIMITS.sourceLength} UTF-16 code units.`,
      { line: 1, column: LIMITS.sourceLength + 1 },
    );
  }

  return { source, flags: nativeFlags };
}

/** Convert a supported JavaScript RegExp into controlled-English rules.
 * @param {RegExp} regex
 */
export function regexToRules(regex) {
  const { source, flags: nativeFlags } = nativeRegexInfo(regex);
  if (nativeFlags.includes("u") || nativeFlags.includes("v")) {
    return translateSource(source, nativeFlags);
  }
  const normalized = normalizeLegacy(source, nativeFlags);
  try {
    const translated = translateSource(normalized.source, nativeFlags);
    return normalized.warning ? { ...translated, warning: normalized.warning } : translated;
  } catch (error) {
    if (error instanceof CompileError && error.code === "UNSUPPORTED_REGEX") {
      error.column = (normalized.positions[error.column - 1] ?? source.length) + 1;
    }
    throw error;
  }
}

/** @param {string} source @param {string} nativeFlags
 * @returns {import('../index.d.ts').ReverseTranslation}
 */
function translateSource(source, nativeFlags) {
  const multiline = nativeFlags.includes("m");
  const unicodeSets = nativeFlags.includes("v");
  const { atoms, end: cursor } = readDisjunction(source, 0, multiline, 0, unicodeSets);

  if (cursor !== source.length) unsupported("The regex contains unsupported syntax.", cursor);
  if (atoms.length === 0) {
    unsupported("An empty regex matches zero characters anywhere and cannot be translated.", 0);
  }

  const originalDotAll = nativeFlags.includes("s");
  /** @type {PositionedAtom[]} */
  const allAtoms = [];
  /** @param {PositionedAtom[]} list */
  const collect = (list) => {
    for (const atom of list) {
      allAtoms.push(atom);
      if (atom.group) collect(atom.group.atoms);
      if (atom.assertion) collect(atom.assertion.atoms);
      if (atom.alternation) for (const branch of atom.alternation.branches) collect(branch.atoms);
    }
  };
  collect(atoms);
  const hasModifiers = allAtoms.some((atom) => atom.group?.modifiers !== undefined);
  if (hasModifiers)
    for (const atom of allAtoms)
      if (atom.allCharacters) atom.phrase = "character class: space, not space";
  const needsDotAll =
    !hasModifiers &&
    allAtoms.some(
      (atom) =>
        atom.allCharacters &&
        !(atom.kind === "exact" && atom.min === 0) &&
        !(atom.kind === "range" && atom.min === 0 && atom.max === 0),
    );
  const dotAll = originalDotAll || needsDotAll;
  const optionFlags = [..."dgimsvy"]
    .filter((flag) => (flag === "s" ? dotAll : nativeFlags.includes(flag)))
    .join("");
  if (needsDotAll && !originalDotAll) {
    const nonLineTerminator = `none of: ${LINE_TERMINATORS.map(quoteText).join(", ")}`;
    for (const atom of allAtoms) {
      if (!atom.nativeDot || atom.empty) continue;
      atom.phrase = nonLineTerminator;
      atom.set = { values: LINE_TERMINATORS, negative: true };
    }
  }

  /** @type {string[]} */
  const rules = [];
  /** @type {number[]} */
  const positions = [];
  /** @param {string} rule @param {number} index */
  const addRule = (rule, index) => {
    rules.push(rule);
    positions.push(index);
  };
  let literalRun = "";
  let literalIndex = 0;
  const flushLiteral = () => {
    if (!literalRun) return;
    addRule(quoteText(literalRun), literalIndex);
    literalRun = "";
  };
  /** @param {SetOperandToken} atom @param {string} [prefix] */
  function emitSet(atom, prefix = "") {
    const set = atom.classSet;
    if (!set) unsupported("This Unicode set has no structural representation.", atom.index);
    addRule(
      `${prefix ? `${prefix} ` : ""}${set.negative ? "not " : ""}character set ${set.operation} {`,
      atom.index,
    );
    for (const member of set.members) {
      if (member.classSet) emitSet(member);
      else if (member.strings) {
        const strings = member.strings.map((value) =>
          value.codePoints
            ? `string code points: ${value.codePoints.map(quoteText).join(" + ")}`
            : `string ${quoteText(value.value)}`,
        );
        addRule(`character class: ${strings.join(", ")}`, member.index);
      } else if (member.allCharacters) addRule("character class: space, not space", member.index);
      else {
        const phrase =
          member.literal !== undefined
            ? quoteText(member.literal)
            : member.category
              ? ESCAPED_ATOMS.get(member.category)
              : member.phrase;
        if (!phrase) unsupported("This Unicode set operand cannot be represented.", member.index);
        addRule(phrase, member.index);
      }
    }
    addRule("}", set.close);
  }
  /** @param {PositionedAtom[]} list */
  function emit(list) {
    for (const atom of list) {
      if (
        atom.phrase === "start" ||
        atom.phrase === "line start" ||
        atom.phrase === "end" ||
        atom.phrase === "line end"
      ) {
        flushLiteral();
        addRule(atom.phrase, atom.index);
        continue;
      }
      if (atom.literal !== undefined && atom.kind === null) {
        if (joinsSurrogates(literalRun, atom.literal)) flushLiteral();
        if (!literalRun) literalIndex = atom.index;
        literalRun += atom.literal;
        continue;
      }
      flushLiteral();
      let prefix =
        atom.kind === null
          ? ""
          : atom.kind === "optional"
            ? "optional"
            : atom.kind === "zeroOrMore"
              ? "zero or more"
              : atom.kind === "oneOrMore"
                ? "one or more"
                : atom.kind === "exact"
                  ? String(atom.min)
                  : atom.kind === "range"
                    ? `between ${atom.min} and ${atom.max}`
                    : atom.kind === "atLeast"
                      ? `at least ${atom.min}`
                      : unsupported("Unknown repetition form.", atom.index);
      if (atom.lazy) prefix = `lazy ${prefix}`;
      if (atom.classSet) {
        emitSet(atom, prefix);
        continue;
      }
      if (atom.assertion) {
        const assertion = atom.assertion;
        const label = `${assertion.negative ? "not " : ""}${assertion.direction === "ahead" ? "followed" : "preceded"} by`;
        addRule(`${label} {`, atom.index);
        emit(assertion.atoms);
        addRule("}", assertion.close);
        continue;
      }
      if (atom.alternation) {
        addRule(`${prefix ? `${prefix} ` : ""}either {`, atom.index);
        for (const branch of atom.alternation.branches) {
          const before = rules.length;
          emit(branch.atoms);
          const count = rules.length - before;
          if (count === 0) {
            addRule("group {", branch.index);
            addRule("}", atom.alternation.close);
          } else if (count > 1 && branch.atoms.length !== 1) {
            // A single block already represents the entire alternative.
            rules.splice(before, 0, "group {");
            positions.splice(before, 0, branch.index);
            addRule("}", atom.alternation.close);
          }
        }
        addRule("}", atom.alternation.close);
        continue;
      }
      if (atom.group) {
        const group = atom.group;
        const label = group.capturing
          ? group.name === null
            ? "capture"
            : `capture ${quoteText(group.name)}`
          : group.modifiers
            ? `group with flags ${quoteText(group.modifiers)}`
            : "group";
        addRule(`${prefix ? `${prefix} ` : ""}${label} {`, atom.index);
        emit(group.atoms);
        addRule("}", group.close);
        continue;
      }
      if (atom.literal !== undefined) atom.phrase = quoteText(atom.literal);
      if (!atom.phrase) unsupported("This regex atom has no rule-language equivalent.", atom.index);
      const set = atom.set;
      if (set?.negative && atom.kind === "zeroOrMore") {
        addRule(
          `${atom.lazy ? "lazy " : ""}text without: ${set.values.map(quoteText).join(", ")}`,
          atom.index,
        );
        continue;
      }
      if (atom.phrase === "any character" && atom.kind === "zeroOrMore") {
        addRule(`${atom.lazy ? "lazy " : ""}any text`, atom.index);
        continue;
      }
      addRule(prefix ? `${prefix} ${atom.phrase}` : atom.phrase, atom.index);
    }
    flushLiteral();
  }
  emit(atoms);

  const translated = rules.join("\n");
  try {
    parse(translated);
  } catch (error) {
    if (error instanceof CompileError && ["SOURCE_LIMIT", "LINE_LIMIT"].includes(error.code)) {
      const limit =
        error.code === "LINE_LIMIT"
          ? `${LIMITS.lines} lines`
          : `${LIMITS.sourceLength} UTF-16 code units`;
      fail(
        error.code,
        `Translated rules cannot exceed ${limit}.`,
        { line: 1, column: 1 },
        "Simplify the regex so its translated rules fit these limits.",
      );
    }
    if (
      error instanceof CompileError &&
      ["GROUP_DEPTH_LIMIT", "SET_DEPTH_LIMIT"].includes(error.code)
    ) {
      fail(
        error.code,
        `Translated rules cannot nest more than ${LIMITS.groupDepth} levels.`,
        { line: 1, column: (positions[error.line - 1] ?? 0) + 1 },
        "Simplify nested alternatives, groups or sets so their translated blocks fit this limit.",
      );
    }
    if (
      error instanceof CompileError &&
      [
        "MISSING_CAPTURE_REFERENCE",
        "FORWARD_CAPTURE_REFERENCE",
        "SELF_CAPTURE_REFERENCE",
        "INVALID_CAPTURE_REFERENCE",
        "DUPLICATE_CAPTURE_NAME",
      ].includes(error.code)
    ) {
      unsupported(error.message, positions[error.line - 1] ?? 0);
    }
    throw error;
  }
  return {
    rules: translated,
    flags: optionFlags,
  };
}

/** @param {string} source */
function captureShape(source) {
  let inClass = false;
  let captureCount = 0;
  let hasNamedCapture = false;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (character === "\\") index++;
    else if (!inClass && character === "[") inClass = true;
    else if (inClass && character === "]") inClass = false;
    else if (!inClass && character === "(") {
      const named = source.startsWith("(?<", index) && !["=", "!"].includes(source[index + 3]);
      if (named || source[index + 1] !== "?") captureCount++;
      hasNamedCapture ||= named;
    }
  }
  return { captureCount, hasNamedCapture };
}

/** @param {PositionedAtom} atom @param {string} source */
function repeatMeaning(atom, source) {
  switch (atom.kind) {
    case "zeroOrMore":
      return "zero or more times";
    case "oneOrMore":
      return "one or more times";
    case "optional":
      return "optionally";
    case "exact":
      return Number.isSafeInteger(atom.min)
        ? `exactly ${atom.min} times`
        : `with count from ${quoteText(source)}`;
    case "range":
      return Number.isSafeInteger(atom.min) && Number.isSafeInteger(atom.max)
        ? `between ${atom.min} and ${atom.max} times`
        : `with count from ${quoteText(source)}`;
    case "atLeast":
      return Number.isSafeInteger(atom.min)
        ? `at least ${atom.min} times`
        : `with count from ${quoteText(source)}`;
    default:
      return "";
  }
}

/** @param {string} base @param {PositionedAtom} atom @param {string} source */
function repeatDescription(base, atom, source) {
  const count = repeatMeaning(atom, source);
  if (!count) return base;
  if (atom.phrase === "digit" && atom.kind === "exact" && Number.isSafeInteger(atom.min)) {
    return `exactly ${atom.min} ${atom.min === 1 ? "digit" : "digits"} (0–9)`;
  }
  return `${base}, ${count}${atom.lazy ? " (try the fewest repetitions first)" : ""}`;
}

/** @type {Record<string, string>} */
const ASCII_SHORTHANDS = {
  digit: "a digit from 0 to 9",
  "not digit": "anything except a digit from 0 to 9",
  "hex digit": "a hexadecimal digit (0–9, A–F, a–f)",
  "uppercase letter": "a letter from A to Z",
  "lowercase letter": "a letter from a to z",
  letter: "an ASCII letter",
  word: "an ASCII letter, digit or underscore",
  "not word": "anything outside the JavaScript word class",
  space: "a whitespace character, including line breaks",
  "not space": "a non-whitespace character",
};

/** @type {Record<string, string>} */
const ANCHOR_MEANINGS = {
  start: "start of the input",
  end: "end of the input",
  "line start": "start of a line",
  "line end": "end of a line",
  "word boundary":
    "the position where a JavaScript word character meets a non-word character or input edge",
  "not word boundary":
    "the position where both sides have the same JavaScript word-character status",
};

/** @param {AtomToken} atom @param {string} flags @returns {string} */
function meaningOfAtom(atom, flags) {
  if (atom.literal !== undefined) return `literal text ${quoteText(atom.literal)}`;
  const unit = /[uv]/u.test(flags) ? "Unicode code point" : "UTF-16 code unit";
  if (atom.allCharacters) return `any ${unit}, including line breaks`;
  if (atom.nativeDot) {
    return `any ${unit}${flags.includes("s") ? ", including line breaks" : " except a line break"}`;
  }
  if (atom.classSet) {
    const { operation, negative, members } = atom.classSet;
    const set = members.length
      ? `the ${operation} of ${members.map((member) => meaningOfAtom(member, flags)).join(" and ")}`
      : "the empty set";
    return negative ? `the complement of ${set}` : set;
  }
  if (atom.strings)
    return `one of the strings ${atom.strings.map(({ value }) => quoteText(value)).join(", ")}`;
  if (atom.set) {
    return `one ${unit} ${atom.set.negative ? "other than" : "from"} ${atom.set.values.map(quoteText).join(", ")}`;
  }
  const phrase = atom.phrase ?? (atom.category ? (ESCAPED_ATOMS.get(atom.category) ?? "") : "");
  const unicodeCase = /[uv]/u.test(flags) && flags.includes("i");
  if (Object.hasOwn(ANCHOR_MEANINGS, phrase)) {
    const boundary = phrase.endsWith("boundary");
    return boundary
      ? `${ANCHOR_MEANINGS[phrase]} (ASCII letters, digits and underscore count as word characters${unicodeCase ? ", as do a few Unicode case equivalents" : ""})`
      : ANCHOR_MEANINGS[phrase];
  }
  if (phrase.startsWith("same as capture "))
    return `${phrase} (an unmatched capture counts as empty text)`;
  if (phrase === "not word" && unicodeCase)
    return "a character outside the ASCII word class and its Unicode case equivalents";
  if (phrase === "word" && unicodeCase)
    return `${ASCII_SHORTHANDS.word}, or a Unicode case equivalent`;
  if (flags.includes("i") && ["uppercase letter", "lowercase letter", "letter"].includes(phrase)) {
    return `a letter from A to Z in either case${unicodeCase ? ", including Unicode case equivalents" : ""}`;
  }
  if (Object.hasOwn(ASCII_SHORTHANDS, phrase)) return ASCII_SHORTHANDS[phrase];
  if (phrase === "empty character class") return "an empty class that never matches";
  if (phrase.startsWith("not character class:"))
    return phrase.replace("not character class:", `one ${unit} excluded from the following class:`);
  if (phrase.startsWith("character class:"))
    return phrase.replace("character class:", `one ${unit} from the following class:`);
  return phrase;
}

/** @param {PositionedAtom} atom @param {number} [number] */
function groupMeaning(atom, number) {
  if (atom.assertion)
    return `${atom.assertion.negative ? "negative" : "positive"} look${atom.assertion.direction}, checking without consuming text`;
  if (atom.group?.capturing) {
    const name = atom.group.name ? ` named ${quoteText(atom.group.name)}` : "";
    return number ? `capture #${number}${name}` : name ? `a capture${name}` : "a numbered capture";
  }
  if (atom.group?.modifiers) return `a group with local flags ${quoteText(atom.group.modifiers)}`;
  return "a group without capturing";
}

/** @param {PositionedAtom} atom @param {string} flags @param {string} source @returns {string} */
function summaryShape(atom, flags, source) {
  if (atom.group) {
    const { atoms, capturing, modifiers } = atom.group;
    const label = groupMeaning(atom);
    const members = combineLiterals(atoms);
    if (
      !members.length ||
      members.length > 3 ||
      members.some((member) => member.group || member.assertion || member.alternation) ||
      members.every((member) => member.phrase?.includes("character class:") || member.classSet)
    )
      return label;
    const innerFlags = modifiers ? applyModifiers(flags, modifiers) : flags;
    const contents = members
      .map((member) =>
        repeatDescription(
          summaryShape(member, innerFlags, source),
          member,
          source.slice(member.index, member.end),
        ),
      )
      .join(", then ");
    if (contents.length > 120) return label;
    return `${capturing || modifiers ? `${label} containing` : "the sequence"} (${contents})`;
  }
  if (atom.assertion) return groupMeaning(atom);
  if (atom.phrase?.endsWith("boundary") || atom.phrase?.startsWith("same as capture "))
    return atom.phrase;
  if (atom.phrase?.includes("character class:") || atom.classSet) return "a character class";
  if (atom.literal && atom.literal.length > 32)
    return `literal text spanning ${atom.literal.length} UTF-16 units`;
  return meaningOfAtom(atom, flags);
}

/** @param {PositionedAtom[]} sequence */
function combineLiterals(sequence) {
  /** @type {PositionedAtom[]} */
  const parts = [];
  for (const atom of sequence) {
    const previous = parts.at(-1);
    if (
      previous?.literal !== undefined &&
      atom.literal !== undefined &&
      previous.kind === null &&
      atom.kind === null
    ) {
      previous.literal += atom.literal;
      previous.end = atom.end;
    } else {
      parts.push({ ...atom });
    }
  }
  return parts;
}

/** @param {RegExp} regex @returns {import('../index.d.ts').RegexExplanation} */
export function explain(regex) {
  const { source, flags } = nativeRegexInfo(regex);
  const unicodeSets = flags.includes("v");
  const legacy = !flags.includes("u") && !unicodeSets;
  const reading = {
    legacy,
    ...(legacy ? captureShape(source) : { captureCount: 0, hasNamedCapture: false }),
  };
  const { atoms, end } = readDisjunction(source, 0, flags.includes("m"), 0, unicodeSets, reading);
  if (end !== source.length) unsupported("The regex contains unsupported syntax.", end);
  /** @type {import('../index.d.ts').RegexFragment[]} */
  const fragments = [];
  /** @param {number} start @param {number} end @param {string} meaning */
  const add = (start, end, meaning) => {
    fragments.push({ start, end, source: source.slice(start, end), meaning });
  };
  let captureNumber = 0;
  /** @param {PositionedAtom[]} sequence @param {string} activeFlags */
  const visit = (sequence, activeFlags) => {
    for (const atom of combineLiterals(sequence)) {
      const inner = atom.group ?? atom.assertion;
      if (atom.alternation) {
        for (const [index, branch] of atom.alternation.branches.entries()) {
          if (index > 0) add(branch.index - 1, branch.index, "try the next alternative if needed");
          visit(branch.atoms, activeFlags);
        }
      } else if (inner?.openEnd !== undefined) {
        add(
          atom.index,
          inner.openEnd,
          groupMeaning(atom, atom.group?.capturing ? ++captureNumber : undefined),
        );
        visit(
          inner.atoms,
          atom.group?.modifiers ? applyModifiers(activeFlags, atom.group.modifiers) : activeFlags,
        );
        add(
          inner.close,
          atom.end,
          atom.kind === null
            ? "end of this group"
            : `repeat the entire group ${repeatMeaning(atom, source.slice(inner.close + 1, atom.end))}${atom.lazy ? " (try the fewest repetitions first)" : ""}`,
        );
      } else {
        const meaning = meaningOfAtom(atom, activeFlags);
        add(
          atom.index,
          atom.end,
          repeatDescription(meaning, atom, source.slice(atom.index, atom.end)),
        );
      }
    }
  };
  visit(atoms, flags);
  const wholeInput = atoms[0]?.phrase === "start" && atoms.at(-1)?.phrase === "end";
  const content = combineLiterals(wholeInput ? atoms.slice(1, -1) : atoms);
  const structure = captureNumber
    ? ` with ${captureNumber} ${captureNumber === 1 ? "capture" : "captures"}`
    : "";
  const outline =
    content.length > 5
      ? `${content.length} parts in sequence${structure}`
      : content
          .map((atom) => {
            if (atom.alternation) return `${atom.alternation.branches.length} ordered alternatives`;
            const shape = summaryShape(atom, flags, source);
            return repeatDescription(shape, atom, source.slice(atom.index, atom.end));
          })
          .join(", then ");
  const sentence = wholeInput
    ? outline
      ? `Match the whole input with ${outline}.`
      : "Match only empty input."
    : `Match ${outline || "an empty position"}.`;
  const summary =
    flags.includes("i") && sentence.endsWith(".") && sentence !== "Match only empty input."
      ? `${sentence.slice(0, -1)}, ignoring case.`
      : sentence;
  return { source, flags, summary, fragments };
}
