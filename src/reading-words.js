import { quoteText } from "./display.js";
import { applyModifiers } from "./flags.js";
import { wordingFor } from "./wording.js";

/** Name the options an inline group such as (?i) switches on or off.
 * @param {string[]} options @param {import('./wording.js').Wording} words
 */
export function optionsMeaning(options, words) {
  return options
    .map((option) => words.special[`flag ${option}`] ?? words.special["flag other"])
    .join(", ");
}

/** @typedef {import('./regex-to-rules.js').PositionedAtom} PositionedAtom */
/** @typedef {import('./regex-to-rules.js').AtomToken} AtomToken */
/** @typedef {import('./wording.js').Noun} Noun */
/** @typedef {import('./wording.js').Wording} Wording */
/** @typedef {{text: string, check?: boolean, either?: boolean, literal?: boolean}} Item */
/** How the writer speaks. Higher levels leave more detail to the fragment list.
 * @typedef {{words: Wording, source: string, unicodeWords: boolean, level: number, depth: number, marks?: [number, number][][]}} Writer
 * With `marks`, each phrase is wrapped in private characters that say which parts of the regex it reads.
 */

const SUMMARY_LIMIT = 300;
const BRIEF_SUMMARY_LIMIT = 420;
const BRIEF_GROUP = 48;
const NUMBERS_LIMIT = 70_000;
const LISTED_SYMBOLS = 4;
const DIGITS = 'range "0" to "9"';
const LOWER = 'range "a" to "z"';
const UPPER = 'range "A" to "Z"';

/** @type {Record<string, string>} */
const PROPERTIES = {
  L: "letter",
  Letter: "letter",
  Lu: "uppercase",
  Ll: "lowercase",
  N: "number",
  Nd: "digit",
  P: "punctuation",
  Emoji: "emoji",
  Emoji_Presentation: "emoji",
  Extended_Pictographic: "emoji",
};

/** @param {{language?: string|undefined, source: string, unicodeWords?: boolean|undefined}} options @returns {Writer} */
export function createWriter({ language = "en", source, unicodeWords = false }) {
  return { words: wordingFor(language), source, unicodeWords, level: 0, depth: 0 };
}

const MARK = 0xe000;
const MOST_MARKS = 6000;
const CLOSE = "\uf8ff";
const bare = (/** @type {string} */ text) => text.replace(/[\ue000-\uf8ff]/gu, "");

/** @param {Writer} writer @param {string} text @param {[number, number][]} ranges */
function mark({ marks }, text, ...ranges) {
  if (!marks || !text || marks.length === MOST_MARKS) return text;
  marks.push(ranges);
  return `${String.fromCharCode(MARK + marks.length - 1)}${text}${CLOSE}`;
}

/** The parts read by the marks in a text, in order. @param {string} text @param {[number, number][][]} marks */
const marked = (text, marks) =>
  [...text.matchAll(/[\ue000-\uf8fe]/gu)].map(([code]) => marks[code.charCodeAt(0) - MARK]);

/** Take the marks out of a sentence, keeping where each phrase was and what it reads.
 * @param {string} sentence @param {[number, number][][]} marks
 */
export function unmark(sentence, marks) {
  /** @type {import('../index.d.ts').RegexPhrase[]} */
  const phrases = [];
  /** @type {import('../index.d.ts').RegexPhrase[]} */
  const open = [];
  let text = "";
  for (const character of sentence.split("")) {
    const code = character.charCodeAt(0);
    if (character === CLOSE) {
      const phrase = open.pop();
      if (phrase) phrase.end = text.length;
    } else if (code >= MARK && code < MARK + marks.length) {
      const phrase = { start: text.length, end: 0, parts: marks[code - MARK] };
      open.push(phrase);
      phrases.push(phrase);
    } else text += character;
  }
  return { text, phrases };
}

/** Show text as people write it, without JSON's doubled backslashes and quotes. @param {string} text */
function quoted(text) {
  const visible = quoteText(text)
    .slice(1, -1)
    .replace(/\\(["\\])/gu, "$1");
  return text.includes('"') ? `'${visible}'` : `"${visible}"`;
}

/** @param {string} phrase @param {Writer} writer */
const wordPhrase = (phrase, { unicodeWords }) =>
  unicodeWords ? phrase.replace(/^(not )?word$/u, "$1unicode word") : phrase;

/** @param {string} phrase @param {Writer} writer @returns {Noun|undefined} */
function propertyNoun(phrase, { words }) {
  const property = /^(not )?unicode property "(.*)"$/u.exec(phrase);
  if (!property) return undefined;
  const known = Object.hasOwn(PROPERTIES, property[2]) ? PROPERTIES[property[2]] : undefined;
  const script = /^(?:Script(?:_Extensions)?|scx?)=(.*)$/u.exec(property[2]);
  if (script && !property[1]) return words.script(script[1]);
  return known && !property[1]
    ? words.properties[known]
    : words.property(property[2], property[1] !== undefined);
}

/** @param {string} member @param {Writer} writer */
function classMember(member, writer) {
  const { words } = writer;
  const range = /^range (".*") to (".*")$/u.exec(member);
  if (range) {
    const from = JSON.parse(range[1]);
    const to = JSON.parse(range[2]);
    return /^[A-Za-z0-9]{2}$/u.test(from + to) ? `${from}–${to}` : words.range(range[1], range[2]);
  }
  if (member.startsWith('"')) {
    const value = JSON.parse(member);
    return Object.hasOwn(words.names, value) ? words.named(words.names[value]) : quoted(value);
  }
  const phrase = wordPhrase(member, writer);
  if (Object.hasOwn(words.members, phrase)) return words.members[phrase];
  return propertyNoun(member, writer)?.one ?? member;
}

/** Name the members of a class, counting long runs of punctuation in shorter readings.
 * @param {string[]} raw @param {Writer} writer
 */
function classList(raw, writer) {
  const symbols = countedSymbols(raw, writer);
  const listed = raw.filter(
    (member) =>
      !symbols.includes(member) &&
      !(
        (raw.includes("digit") && member === DIGITS) ||
        (raw.includes("word") && [DIGITS, "digit", LOWER, UPPER, '"_"'].includes(member))
      ),
  );
  const names = listed.map((member) => classMember(member, writer));
  if (symbols.length) names.push(writer.words.symbols(symbols.length));
  return writer.words.or(names);
}

/** @param {string[]} raw @param {Writer} writer */
function countedSymbols(raw, writer) {
  const symbols = raw.filter(
    (member) => member.startsWith('"') && /^[^\p{L}\p{N}\s]$/u.test(JSON.parse(member)),
  );
  return writer.level > 0 && symbols.length > LISTED_SYMBOLS ? symbols : [];
}

/** @param {AtomToken} atom */
function isEverything(atom) {
  if (atom.allCharacters) return true;
  const { members, negative } = atom.classMembers ?? { members: [], negative: true };
  return (
    !negative &&
    ["digit", "word", "space"].some(
      (kind) => members.includes(kind) && members.includes(`not ${kind}`),
    )
  );
}

/** @param {string[]} members @param {string} flags */
function isAlphanumeric(members, flags) {
  const ranges = new Set(members);
  const has = (/** @type {string} */ from, /** @type {string} */ to) =>
    ranges.has(`range "${from}" to "${to}"`);
  const digits = has("0", "9") || ranges.has("digit");
  return (
    digits &&
    (ranges.size === 3
      ? has("a", "z") && has("A", "Z")
      : ranges.size === 2 && flags.includes("i") && (has("a", "z") || has("A", "Z")))
  );
}

/** @param {AtomToken} atom @returns {{positive: AtomToken[], excluded: AtomToken[]}|undefined} */
function exclusion(atom) {
  if (atom.classSet?.operation !== "intersection") return undefined;
  const isNegative = (/** @type {AtomToken} */ member) =>
    (member.set ?? member.classMembers ?? member.classSet)?.negative === true;
  const positive = atom.classSet.members.filter((member) => !isNegative(member));
  const excluded = atom.classSet.members.filter(isNegative);
  return positive.length === 1 && excluded.length > 0 ? { positive, excluded } : undefined;
}

/** @param {AtomToken} atom @returns {AtomToken} */
function complement(atom) {
  if (atom.set) return { ...atom, set: { ...atom.set, negative: false } };
  if (atom.classMembers)
    return { ...atom, classMembers: { ...atom.classMembers, negative: false } };
  return atom.classSet ? { ...atom, classSet: { ...atom.classSet, negative: false } } : atom;
}

/** @param {AtomToken} atom @param {string} flags @param {Writer} writer @returns {Noun} */
function noun(atom, flags, writer) {
  const found = fullNoun(atom, flags, writer);
  if (writer.level === 0) return found;
  const short = (/** @type {string} */ text) => text.replace(/\s?[(（][^()（）]*[)）]$/u, "");
  return { one: short(found.one), many: short(found.many) };
}

/** @param {AtomToken} atom @param {string} flags @param {Writer} writer @returns {Noun} */
function fullNoun(atom, flags, writer) {
  const { words } = writer;
  if (isEverything(atom)) return words.dot.lines;
  if (atom.nativeDot) return flags.includes("s") ? words.dot.lines : words.dot.plain;
  if (atom.classSet) {
    const { operation, negative, members } = atom.classSet;
    const one = (/** @type {AtomToken} */ member) =>
      member.literal === undefined
        ? noun(member, flags, writer).one
        : classMember(quoteText(member.literal), writer);
    const without = negative ? undefined : exclusion(atom);
    if (without)
      return words.set(
        "subtraction",
        [...without.positive, ...without.excluded.map(complement)].map(one),
        false,
      );
    return words.set(operation, members.map(one), negative);
  }
  if (atom.strings) return words.strings(words.or(atom.strings.map(({ value }) => quoted(value))));
  if (atom.set || atom.classMembers) {
    const negative = (atom.set ?? atom.classMembers)?.negative;
    const raw = atom.set ? atom.set.values.map(quoteText) : (atom.classMembers?.members ?? []);
    const range = !negative && raw.length === 1 && /^range "(\d)" to "(\d)"$/u.exec(raw[0]);
    if (range) return words.digitRange(range[1], range[2]);
    if (!negative && raw.length === 1 && !/^(?:range )?"/u.test(raw[0]))
      return fullNoun({ end: atom.end, phrase: raw[0] }, flags, writer);
    if (!negative && isAlphanumeric(raw, flags)) return words.nouns["letter or digit"];
    const list = classList(raw, writer);
    if (negative) return words.noneOf(list);
    const literals =
      raw.every((member) => member.startsWith('"')) && !countedSymbols(raw, writer).length;
    return words.oneOf(list, literals);
  }
  const phrase = wordPhrase(atom.phrase ?? atom.category ?? "", writer);
  const known = propertyNoun(phrase, writer);
  if (known) return known;
  if (phrase.startsWith("special: ")) {
    const special = words.special[phrase.slice(9)];
    return { one: special, many: special };
  }
  const letters = ["uppercase letter", "lowercase letter", "letter"];
  if (flags.includes("i") && letters.includes(phrase)) return words.nouns["letter, either case"];
  return Object.hasOwn(words.nouns, phrase) ? words.nouns[phrase] : { one: phrase, many: phrase };
}

/** @param {PositionedAtom} atom @param {string} source @param {Writer} writer */
function times(atom, source, { words }) {
  const { kind, min, max } = atom;
  if (kind === "zeroOrMore" || kind === "oneOrMore" || kind === "optional")
    return words.times(kind, "", "");
  if (!Number.isSafeInteger(min) || (kind === "range" && !Number.isSafeInteger(max)))
    return words.times("written", quoted(source), "");
  if (kind === "atLeast") return words.times("atLeast", String(min), "");
  if (kind === "range" && min !== max)
    return words.times(min === 0 ? "upTo" : "between", String(min), String(max));
  return words.times(min === 1 ? "once" : "exactly", String(min), "");
}

/** @param {PositionedAtom} atom @param {string} source @param {Writer} writer */
function groupRepeat(atom, source, writer) {
  if (atom.kind === null) return "";
  const { words } = writer;
  const lazy = atom.lazy ? words.lazy : "";
  return atom.kind === "optional"
    ? `${words.repeatedOptional}${lazy}`
    : `${words.repeated(times(atom, source, writer))}${lazy}`;
}

/** A quantified non-group atom. @param {PositionedAtom} atom @param {string} flags @param {Writer} writer */
function leafMeaning(atom, flags, writer) {
  const { words } = writer;
  const source = writer.source.slice(atom.index, atom.end);
  const phrase = atom.phrase ?? "";
  const lazy = atom.lazy && atom.kind !== "exact" ? words.lazy : "";
  const position = Object.hasOwn(words.positions, phrase);
  const reference = /^same as capture (.*)$/u.exec(phrase);
  const again = /^pattern of group (.*)$/u.exec(phrase);
  if (atom.literal !== undefined || position || reference || again) {
    const base = reference
      ? words.sameAs(reference[1])
      : again
        ? words.again(again[1])
        : position
          ? words.positions[phrase]
          : quoted(atom.literal ?? "");
    const literal = atom.literal ?? "";
    const name = Object.hasOwn(words.names, literal) ? words.names[literal] : undefined;
    if (atom.kind === null) return name ? words.named(name) : base;
    if (atom.kind === "optional") return `${words.optionalLiteral(base, name)}${lazy}`;
    if (atom.kind === "oneOrMore") return `${words.oneOrMoreOf(base)}${lazy}`;
    if (atom.kind === "zeroOrMore") return `${words.zeroOrMoreOf(base)}${lazy}`;
    return `${words.literalTimes(base, times(atom, source, writer))}${lazy}`;
  }
  const name = noun(atom, flags, writer);
  const { one, many } = name;
  if (atom.kind === null) return one;
  if (atom.kind === "optional") return `${words.optional(name)}${lazy}`;
  if (atom.kind === "zeroOrMore" || atom.kind === "oneOrMore") {
    const orNothing = atom.kind === "zeroOrMore" ? words.orNothing : "";
    const short = atom.lazy ? words.shortest : "";
    if (isEverything(atom) || (atom.nativeDot && flags.includes("s")))
      return `${words.anyText.lines}${orNothing}${short}`;
    if (atom.nativeDot) return `${words.anyText.plain}${orNothing}${short}`;
    return `${atom.kind === "zeroOrMore" ? words.zeroOrMore(many) : words.oneOrMore(many)}${lazy}`;
  }
  const { min, max } = atom;
  if (!Number.isSafeInteger(min) || (atom.kind === "range" && !Number.isSafeInteger(max)))
    return words.literalTimes(many, times(atom, source, writer));
  if (atom.kind === "atLeast") return `${words.atLeast(String(min), many)}${lazy}`;
  if (atom.kind === "range" && min !== max)
    return `${min === 0 ? words.upTo(String(max), many) : words.between(String(min), String(max), many)}${lazy}`;
  return min === 1 ? one : words.exactly(String(min), many);
}

/** @param {PositionedAtom[]} sequence */
export function combineLiterals(sequence) {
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

/** Read "\d\d" as two digits. @param {PositionedAtom[]} sequence @param {string} source */
function mergeRepeats(sequence, source) {
  /** @type {PositionedAtom[]} */
  const merged = [];
  const single = (/** @type {PositionedAtom|undefined} */ atom) =>
    atom !== undefined &&
    atom.literal === undefined &&
    (atom.nativeDot ||
      atom.set ||
      atom.classMembers ||
      /^(?:not )?(?:digit|word|space)$/u.test(atom.phrase ?? "")) &&
    !atom.possessive &&
    !atom.lazy &&
    [null, "exact", "optional", "range"].includes(atom.kind);
  /** @param {PositionedAtom} atom @returns {[number, number]} */
  const count = ({ kind, min = 1, max = min }) =>
    kind === null
      ? [1, 1]
      : kind === "optional"
        ? [0, 1]
        : kind === "exact"
          ? [min, min]
          : [min, max];
  const symbol = (/** @type {PositionedAtom} */ { index, end }) =>
    source.slice(index, end).replace(/(?:\?|\{[\d,]+\})$/u, "");
  for (const atom of sequence) {
    const previous = merged.at(-1);
    if (previous && single(previous) && single(atom) && symbol(previous) === symbol(atom)) {
      const [low, high] = [count(previous), count(atom)];
      const [min, max] = [low[0] + high[0], low[1] + high[1]];
      merged[merged.length - 1] = {
        ...previous,
        kind: min === max ? "exact" : "range",
        min,
        max,
        until: atom.end,
      };
    } else merged.push(atom);
  }
  return merged;
}

/** The meaning of one fragment that contains no others. @param {PositionedAtom} atom @param {string} flags @param {Writer} writer */
export function fragmentMeaning(atom, flags, writer) {
  const { words } = writer;
  const meaning = `${leafMeaning(atom, flags, writer)}${atom.possessive ? words.possessive : ""}`;
  if (atom.phrase?.endsWith("word boundary"))
    return `${meaning}${words.wordNote(writer.unicodeWords)}`;
  if (atom.phrase?.startsWith("same as capture ")) return `${meaning}${words.unmatchedGroup}`;
  return meaning;
}

/** @param {PositionedAtom} atom @param {number|undefined} number @param {Writer} writer */
export function groupOpening(atom, number, { words }) {
  if (atom.assertion)
    return words.opening(`${atom.assertion.negative ? "not " : ""}${atom.assertion.direction}`, "");
  const { group } = atom;
  if (group?.special) return optionsMeaning(group.special, words);
  if (group?.condition !== undefined)
    return group.condition === ""
      ? words.opening("ahead_condition", "")
      : words.opening("condition", group.condition);
  if (group?.capturing)
    return group.name
      ? words.opening("named", quoted(group.name))
      : words.opening("numbered", String(number));
  if (group?.atomic) return words.opening("atomic", "");
  if (group?.modifiers) return words.opening("flags", quoted(group.modifiers));
  return words.opening("group", "");
}

/** @param {PositionedAtom} atom @param {Writer} writer */
export function groupClosing(atom, writer) {
  const inner = atom.group ?? atom.assertion;
  const repeat = groupRepeat(atom, writer.source.slice((inner?.close ?? 0) + 1, atom.end), writer);
  const kind = atom.assertion
    ? "check"
    : atom.group?.condition !== undefined
      ? "choice"
      : atom.group?.capturing
        ? "capture"
        : "group";
  return `${writer.words.closing(kind)}${repeat}${atom.possessive ? writer.words.possessive : ""}`;
}

/** @param {PositionedAtom} atom */
const isOneLine = (atom) => atom.nativeDot && atom.kind === "zeroOrMore";

/** @param {PositionedAtom[]} atoms @param {string} flags @param {Writer} writer @returns {string} */
function inline(atoms, flags, writer) {
  return join(parts(atoms, flags, writer), writer) || writer.words.nothing;
}

/** Every text a short run of digits can match, or null when it is anything else.
 * @param {PositionedAtom[]} atoms @returns {string[]|null}
 */
function digitTexts(atoms) {
  let texts = [""];
  for (const atom of atoms) {
    /** @type {string[]|null} */
    let choices = null;
    if (atom.literal !== undefined) choices = /^\d+$/u.test(atom.literal) ? [atom.literal] : null;
    else if (atom.alternation) {
      const branches = atom.alternation.branches.map((branch) => digitTexts(branch.atoms));
      choices = branches.every((branch) => branch !== null) ? branches.flat() : null;
    } else if (atom.group && !atom.group.name && atom.group.condition === undefined)
      choices = digitTexts(atom.group.atoms);
    else if (atom.phrase === "digit") choices = [..."0123456789"];
    else if (atom.set && !atom.set.negative) choices = atom.set.values;
    else if (atom.classMembers && !atom.classMembers.negative)
      choices = atom.classMembers.members.flatMap((member) => {
        const range = /^range "(\d)" to "(\d)"$/u.exec(member);
        if (range)
          return Array.from({ length: Number(range[2]) - Number(range[1]) + 1 }, (_, index) =>
            String(Number(range[1]) + index),
          );
        return member === "digit" ? [..."0123456789"] : [/^"\d"$/u.test(member) ? member[1] : "?"];
      });
    if (!choices?.every((text) => /^\d*$/u.test(text))) return null;
    const [min, max] =
      atom.kind === null
        ? [1, 1]
        : atom.kind === "optional"
          ? [0, 1]
          : atom.kind === "exact"
            ? [atom.min ?? 0, atom.min ?? 0]
            : atom.kind === "range"
              ? [atom.min ?? 0, atom.max ?? 0]
              : [0, Infinity];
    if (max > 5) return null;
    /** @type {string[]} */
    const next = [];
    let repeated = texts;
    for (let count = 0; count <= max; count++) {
      if (count > 0) {
        if (repeated.length * choices.length > NUMBERS_LIMIT) return null;
        const values = choices;
        repeated = repeated.flatMap((text) => values.map((value) => text + value));
      }
      if (count >= min) next.push(...repeated);
    }
    if (next.length > NUMBERS_LIMIT) return null;
    texts = next;
  }
  return texts;
}

/** Say "a number from 0 to 255" when a group spells out exactly that range.
 * @param {PositionedAtom[]} atoms @param {Writer} writer
 */
function numberRange(atoms, { source, words }) {
  const inner =
    atoms.length === 1 && atoms[0].group && atoms[0].kind === null ? atoms[0].group.atoms : atoms;
  const first = inner[0];
  const last = inner.at(-1);
  if (!first || !last) return undefined;
  if (
    /^(?:0\|\[1-9\](?:\\d|\[0-9\])\*|\[1-9\](?:\\d|\[0-9\])\*\|0)$/u.test(
      source.slice(first.index, last.end),
    )
  )
    return words.wholeNumber;
  // Plain digits already read well; only choices and narrowed digits spell out a range.
  if (!inner.some((atom) => atom.alternation || atom.classMembers || atom.set)) return undefined;
  const texts = digitTexts(inner);
  if (!texts || texts.length < 3 || texts.some((text) => text === "")) return undefined;
  const values = [...new Set(texts)].sort((a, b) => Number(a) - Number(b) || a.length - b.length);
  const start = Number(values[0]);
  const padded = values.every((text) => text.length === values[0].length);
  if (!padded && values.some((text) => text.length > 1 && text.startsWith("0"))) return undefined;
  if (!values.every((text, index) => Number(text) === start + index)) return undefined;
  if (Number(values.at(-1)) < 10) return undefined;
  return words.number(values[0], values.at(-1) ?? "");
}

/** @param {PositionedAtom[]} atoms @param {string} text @param {Writer} writer */
function brief(atoms, text, { words, level, depth }) {
  if (level < 2 || depth < 6 - level || bare(text).length <= BRIEF_GROUP) return text;
  const choices = atoms.length === 1 ? atoms[0].alternation?.branches.length : undefined;
  if (choices !== undefined) return words.choices(choices);
  const steps = combineLiterals(atoms).length;
  return steps === 1 ? text : words.steps(steps);
}

/** @param {PositionedAtom} atom @param {string} flags @param {Writer} writer @returns {Item} */
function phrase(atom, flags, writer) {
  const { words, source } = writer;
  const { index, end, until = end } = atom;
  if (atom.alternation) {
    const number = atom.kind === null && numberRange([atom], writer);
    if (number) return { text: mark(writer, number, [index, end]) };
    return {
      text: choice(
        atom.alternation.branches.map(({ atoms }) => atoms),
        flags,
        writer,
      ),
      either: true,
    };
  }
  const nested = { ...writer, depth: writer.depth + 1 };
  if (atom.assertion) {
    const { direction, negative, atoms, close } = atom.assertion;
    if (negative && !atoms.length) return { text: words.never };
    const text = brief(atoms, wrap(parts(atoms, flags, nested), nested), nested);
    const repeat = groupRepeat(atom, source.slice(close + 1, atom.end), writer);
    return { text: `${words.check(direction, negative, text)}${repeat}`, check: true };
  }
  if (atom.group) {
    const { group } = atom;
    const inner = group.modifiers ? applyModifiers(flags, group.modifiers) : flags;
    if (group.condition) {
      const branches = group.atoms[0]?.alternation?.branches.map(({ atoms }) => atoms) ?? [
        group.atoms,
      ];
      const [yes, no = []] = branches.map((atoms) => wrap(parts(atoms, inner, nested), nested));
      return { text: words.conditional(group.condition, yes, String(no) || words.nothing) };
    }
    const contents = parts(group.atoms, inner, nested);
    const name = group.name ? words.as(quoted(group.name)) : "";
    const repeated = atom.kind !== null && group.atoms.some(({ kind }) => kind !== null);
    const number = numberRange(group.atoms, writer);
    let text =
      number === undefined
        ? brief(group.atoms, wrap(contents, nested), nested)
        : mark(writer, number, [index, end]);
    if (repeated && !number && !enclosed(text)) text = `(${text})`;
    if (inner.includes("i") !== flags.includes("i"))
      text += inner.includes("i") ? words.anyCase : words.exactCase;
    if (atom.kind === "optional" && !atom.lazy)
      return { text: `${words.optionalGroup(text)}${name}` };
    const repeat = groupRepeat(atom, source.slice(group.close + 1, atom.end), writer);
    return { text: `${text}${name}${repeat}` };
  }
  const literal = atom.literal !== undefined && atom.kind === null;
  return { text: mark(writer, leafMeaning(atom, flags, writer), [index, until]), literal };
}

/** Lookarounds describe the position just reached, so they follow a comma instead of "then".
 * @param {Item[]} items @param {Writer} writer
 */
function join(items, { words }) {
  return items
    .map(({ text, check }, index) => {
      if (index === 0) return check ? words.first(text) : text;
      return `${check ? words.nextCheck : words.next}${text}`;
    })
    .join("");
}

/** True when one pair of brackets already holds the whole text. @param {string} text */
function enclosed(text) {
  if (!text.startsWith("(")) return false;
  let depth = 0;
  const bare = text.replace(/'[^']*'|"[^"]*"/gu, (quote) => "x".repeat(quote.length));
  for (let index = 0; index < bare.length; index++) {
    if (bare[index] === "(") depth++;
    else if (bare[index] === ")" && --depth === 0) return index === bare.length - 1;
  }
  return false;
}

/** @param {Item[]} items @param {Writer} writer */
function wrap(items, writer) {
  const text = join(items, writer) || writer.words.nothing;
  return items.length > 1 || items[0]?.either ? `(${text})` : text;
}

/** Fold "a, x, a, x, a" into one phrase that counts the repeats. @param {Item[]} items @param {Writer} writer */
function foldSeparated(items, { words, marks }) {
  const same = (/** @type {Item|undefined} */ one, /** @type {Item} */ other) =>
    one !== undefined && bare(one.text) === bare(other.text);
  /** @type {Item[]} */
  const folded = [];
  for (let index = 0; index < items.length; index++) {
    const [item, separator] = [items[index], items[index + 1]];
    let end = index;
    while (
      separator?.literal &&
      !item.check &&
      same(items[end + 1], separator) &&
      same(items[end + 2], item)
    )
      end += 2;
    const count = (end - index) / 2 + 1;
    if (count >= 3) {
      // One phrase now reads every turn.
      if (marks)
        for (let turn = index + 2; turn <= end; turn++) {
          const first = marked(items[turn % 2 === index % 2 ? index : index + 1].text, marks);
          for (const [order, ranges] of marked(items[turn].text, marks).entries())
            first[order]?.push(...ranges);
        }
      folded.push({ text: words.separated(item.text, count, separator.text) });
      index = end;
    } else folded.push(item);
  }
  return folded;
}

/** @param {PositionedAtom[]} atoms @param {string} flags @param {Writer} writer @returns {Item[]} */
function parts(atoms, flags, writer) {
  return foldSeparated(sequence(atoms, flags, writer), writer);
}

/** @param {PositionedAtom[]} atoms @param {string} flags @param {Writer} writer @returns {Item[]} */
function sequence(atoms, flags, writer) {
  return mergeRepeats(combineLiterals(atoms), writer.source).flatMap((atom) => {
    // A plain group adds nothing to the sentence, so its contents join the sequence.
    const { group } = atom;
    const plain =
      group && !group.name && !group.modifiers && group.condition === undefined && !atom.kind;
    if (plain && numberRange(group.atoms, writer)) return [phrase(atom, flags, writer)];
    if (plain && (!group.atoms[0]?.alternation || atoms.length === 1))
      return sequence(group.atoms, flags, writer);
    return [phrase(atom, flags, writer)];
  });
}

/** @param {PositionedAtom[][]} branches @param {string} flags @param {Writer} writer */
function choice(branches, flags, writer) {
  const { words } = writer;
  const place = (/** @type {PositionedAtom|undefined} */ atom, /** @type {RegExp} */ kind) =>
    atom && kind.test(atom.phrase ?? "")
      ? mark(writer, words.positions[atom.phrase ?? ""], [atom.index, atom.end])
      : "";
  return words.either(
    branches.map((atoms) => {
      const first = place(atoms[0], /^(?:line )?start$/u);
      const last = place(atoms.at(-1), /^(?:line )?end$/u);
      const text = join(
        parts(atoms.slice(first ? 1 : 0, last ? -1 : undefined), flags, writer),
        writer,
      );
      const body = words.ambiguous.test(text) && !enclosed(text) ? `(${text})` : text;
      if (first && last) return words.fromTo(body || words.nothing, first, last);
      if (!body) return first || last || words.nothing;
      return first || last ? words.at(body, first || last) : body;
    }),
  );
}

/** Conditions such as (?=.*\d) at the start of a pattern. @param {PositionedAtom} atom @param {string} flags @param {Writer} writer
 * @returns {{must: import('./wording.js').Condition, body: string}|undefined}
 */
function condition(atom, flags, writer) {
  if (atom.assertion?.direction !== "ahead" || atom.kind !== null) return undefined;
  const { atoms, negative } = atom.assertion;
  const anywhere = atoms.length > 1 && isOneLine(atoms[0]) && !atoms[0].lazy;
  // Anchors inside the check change what "contain" and "start with" mean.
  if (atoms.at(-1)?.phrase === "end") return undefined;
  const body = inline(anywhere ? atoms.slice(1) : atoms, flags, writer);
  const kind = anywhere ? "contain" : "start with";
  return { must: negative ? `not ${kind}` : kind, body };
}

/** One sentence for the whole pattern. @param {PositionedAtom[]} pattern @param {string} flags @param {Writer} writer */
export function summarize(pattern, flags, writer) {
  const { words } = writer;
  let atoms = pattern;
  const first = atoms[0]?.phrase ?? "";
  const last = atoms.length > 1 ? (atoms.at(-1)?.phrase ?? "") : "";
  const starts = first === "start" || first === "line start";
  const ends = last === "end" || last === "line end" || (atoms.length === 1 && first === "end");
  atoms = atoms.slice(starts ? 1 : 0, ends ? -1 : undefined);
  const lines = first === "line start" || last === "line end";
  /** @param {Writer} voice */
  const read = (voice) => {
    /** @type {Map<import('./wording.js').Condition, string[]>} */
    const found = new Map();
    let rest = atoms;
    while (starts && !lines && rest.length > (ends ? 1 : 0)) {
      const rule = condition(rest[0], flags, voice);
      if (!rule) break;
      found.set(rule.must, [...(found.get(rule.must) ?? []), rule.body]);
      rest = rest.slice(1);
    }
    return {
      items: parts(rest, flags, voice),
      conditions: [...found].map(([must, bodies]) => words.must(must, bodies)),
    };
  };
  const size = (/** @type {{items: Item[]}} */ { items }) =>
    items.reduce((length, { text }) => length + bare(text).length + 7, 0);
  let reading = read(writer);
  // Say less about each part before leaving parts out of the sentence.
  let limit = SUMMARY_LIMIT;
  for (let level = 1; level <= 5 && size(reading) > limit; level++) {
    limit = BRIEF_SUMMARY_LIMIT;
    reading = read({ ...writer, level });
  }
  let { items } = reading;
  const { conditions } = reading;
  let length = 0;
  const cut = items.findIndex(({ text }) => {
    length += bare(text).length + 7;
    return length > limit;
  });
  if (cut >= 0 && items.length > 1) {
    const kept = Math.max(cut, bare(items[0].text).length > limit ? 0 : 1);
    items = [...items.slice(0, kept), { text: words.parts(items.length - kept, kept > 0) }];
  }
  const body = join(items, writer);
  const ignoring = flags.includes("i") ? words.ignoringCase : "";
  const close = `${ignoring}${words.fullStop}`;
  if (!body && !conditions.length) {
    if (starts && ends) return lines ? words.empty.emptyLine : words.empty.emptyText;
    if (starts || ends)
      return words.findsPlace(
        mark(
          writer,
          words.positions[starts ? first : last || first],
          .../** @type {[number, number][]} */ (pattern.map(({ index, end }) => [index, end])),
        ),
      );
    return words.empty.emptySpot;
  }
  if (!body) return `${words.onlyConditions(conditions)}${close}`;
  const lead = lines
    ? starts && ends
      ? "line"
      : starts
        ? "lineStart"
        : "lineEnd"
    : starts && ends
      ? "whole"
      : starts
        ? "starts"
        : ends
          ? "ends"
          : "finds";
  // "The text must start with" reads the anchors.
  /** @type {[number, number][]} */
  const anchors = [];
  if (starts) anchors.push([pattern[0].index, pattern[0].end]);
  if (ends) anchors.push([pattern[pattern.length - 1].index, pattern[pattern.length - 1].end]);
  let sentence = words.sentence(lead, body);
  const before = sentence.indexOf(body);
  if (anchors.length && before > 0) {
    const opening = sentence.slice(0, before).replace(/\s*[:：]?\s*$/u, "");
    sentence = mark(writer, opening, ...anchors) + sentence.slice(opening.length);
  }
  return `${words.withConditions(sentence, conditions)}${close}`;
}
