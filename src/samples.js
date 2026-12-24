import { applyModifiers } from "./flags.js";
import { forEachAtom } from "./regex-to-rules.js";

/** @typedef {import('./regex-to-rules.js').PositionedAtom} PositionedAtom */
/** @typedef {{atoms: PositionedAtom[], source: string, flags: string}} Tree A pattern in JavaScript syntax */

/** Characters worth trying, the most readable first. */
const ALPHABET = [
  ..."ab1Ac2B0xyz3XYZ9 -_.@,:;/#\"'!?+*=()[]{}<>|\\&%$^~`dentCDEFGHIJKLMNOPQRSTUVWfghijklmopqrsuvw45678",
  "\n",
  "\t",
  "\r",
  "\0",
  "\u00a0",
  "\u200c",
  "\u2028",
  ..."éßÉ٣日ñΩ😀",
];

const LONGEST_TEXT = 300;

/** Repeatable "random" numbers, so a check gives the same answer every time. @param {number} seed */
export function dice(seed) {
  let state = seed;
  return (/** @type {number} */ sides) => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) % sides;
  };
}

/** The atom without its quantifier. @param {PositionedAtom} atom @param {string} source */
export function symbol(atom, source) {
  const text = source.slice(atom.index, atom.end);
  return atom.kind === null ? text : text.replace(/(?:[*+?]|\{\d+(?:,\d*)?\})[?+]?$/u, "");
}

/** Which characters an atom accepts, from the engine itself. @param {string} source @returns {(atom: PositionedAtom, flags: string) => string[]} */
export function characterReader(source) {
  /** @type {Map<string, string[]>} */
  const known = new Map();
  return (atom, flags) => {
    if (atom.group || atom.assertion || atom.alternation) return [];
    const text = symbol(atom, source);
    const active = flags.replace(/[dgy]/gu, "");
    const key = `${active}/${text}`;
    let accepted = known.get(key);
    if (!accepted) {
      /** @type {RegExp|undefined} */
      let regex;
      try {
        regex = new RegExp(`^(?:${text})(?![^])`, active);
      } catch {
        // A backreference or a position has no characters of its own.
      }
      const extra = atom.literal !== undefined && !ALPHABET.includes(atom.literal);
      accepted = (extra ? [atom.literal ?? "", ...ALPHABET] : ALPHABET).filter((character) =>
        regex?.test(character),
      );
      known.set(key, accepted);
    }
    return accepted;
  };
}

/** Build texts from the shape of a pattern. They often match; the caller always runs the regex.
 * @param {Tree} tree @param {(sides: number) => number} roll
 */
export function sampler({ atoms, source, flags }, roll) {
  const characters = characterReader(source);
  /** @type {Map<string, string>} */
  const captures = new Map();
  /** @type {Map<PositionedAtom, number>} */
  const numbers = new Map();
  forEachAtom(atoms, (atom) => {
    if (atom.group?.capturing) numbers.set(atom, numbers.size + 1);
  });

  /** @param {PositionedAtom} atom @param {string} active @param {boolean} shortest @returns {string} */
  const once = (atom, active, shortest) => {
    if (atom.alternation) {
      const { branches } = atom.alternation;
      return text(branches[shortest ? 0 : roll(branches.length)].atoms, active, shortest);
    }
    if (atom.assertion) {
      const { negative, atoms: inside } = atom.assertion;
      return !shortest && roll(negative ? 8 : 2) === 0 ? text(inside, active, shortest) : "";
    }
    if (atom.group) {
      const { modifiers, name, atoms: inside } = atom.group;
      const found = text(inside, modifiers ? applyModifiers(active, modifiers) : active, shortest);
      const number = numbers.get(atom);
      if (number) captures.set(String(number), found);
      if (name) captures.set(JSON.stringify(name), found);
      return found;
    }
    if (atom.strings) return atom.strings[shortest ? 0 : roll(atom.strings.length)]?.value ?? "";
    const reference = /^same as capture (.*)$/u.exec(atom.phrase ?? "");
    if (reference) return captures.get(reference[1]) ?? "";
    const accepted = characters(atom, active);
    if (!accepted.length) return "";
    // Common characters first: a text people can read makes a better counterexample.
    const near = Math.min(accepted.length, roll(4) ? 6 : accepted.length);
    return accepted[shortest ? 0 : roll(near)];
  };

  /** @param {PositionedAtom} atom @param {boolean} shortest */
  const count = ({ kind, min = 1, max = min }, shortest) => {
    if (kind === null) return 1;
    const least = kind === "zeroOrMore" || kind === "optional" ? 0 : kind === "oneOrMore" ? 1 : min;
    if (shortest || kind === "exact") return Math.min(least, LONGEST_TEXT);
    const most = kind === "optional" ? 1 : kind === "range" ? max : Infinity;
    if (Number.isFinite(most) && roll(4) === 0) return Math.min(most, LONGEST_TEXT);
    return Math.min(least + roll(4), most, LONGEST_TEXT);
  };

  /** @param {PositionedAtom[]} sequence @param {string} active @param {boolean} shortest */
  const text = (sequence, active, shortest) => {
    let result = "";
    for (const atom of sequence)
      for (let left = count(atom, shortest); left > 0 && result.length < LONGEST_TEXT; left--)
        result += once(atom, active, shortest);
    return result;
  };

  return {
    characters,
    /** @param {PositionedAtom[]} [sequence] @param {string} [active] */
    any: (sequence = atoms, active = flags) => text(sequence, active, false),
    /** @param {PositionedAtom[]} [sequence] @param {string} [active] */
    shortest: (sequence = atoms, active = flags) => text(sequence, active, true),
  };
}

/** Change a text a little: near misses show where two patterns part.
 * @param {string} text @param {(sides: number) => number} roll @param {string[]} characters
 */
function mutate(text, roll, characters) {
  const points = [...text];
  const at = roll(points.length + 1);
  const other = characters[roll(characters.length)] ?? "a";
  switch (roll(8)) {
    case 0:
      points.splice(at, 1);
      break;
    case 1:
      points.splice(at, 1, other);
      break;
    case 2:
      points.splice(at, 0, other);
      break;
    case 3:
      points.splice(at, 0, points[at] ?? other);
      break;
    case 4:
      return points.slice(0, at).join("");
    case 5:
      return points
        .map((point) => (point === point.toLowerCase() ? point.toUpperCase() : point.toLowerCase()))
        .join("");
    case 6:
      return `${other}${text}`;
    default:
      return `${text}${roll(3) ? other : "\n"}`;
  }
  return points.join("");
}

/** Texts that exercise one or more patterns, shortest first.
 * @param {Tree[]} trees @param {number} [amount]
 */
export function sampleTexts(trees, amount = 1500) {
  const roll = dice(42);
  /** @type {Set<string>} */
  const used = new Set(["a", "1", " ", "-"]);
  const samplers = trees.map((tree) => {
    const made = sampler(tree, roll);
    forEachAtom(tree.atoms, (atom) => {
      const accepted = made.characters(atom, tree.flags);
      for (const character of accepted.slice(0, 2)) used.add(character);
      const refused = ALPHABET.find((character) => !accepted.includes(character));
      if (accepted.length && refused) used.add(refused);
    });
    return made;
  });
  const characters = [...used];
  /** @type {Set<string>} */
  const texts = new Set(["", ...samplers.map((made) => made.shortest())]);
  // A pattern with few possible texts runs out of new ones, so the attempts are limited too.
  for (let attempt = 0; attempt < amount * 4 && texts.size < amount; attempt++) {
    let text = samplers[attempt % samplers.length].any();
    for (let changes = roll(3); changes > 0; changes--) text = mutate(text, roll, characters);
    if (text.length <= LONGEST_TEXT) texts.add(text);
  }
  return [...texts].sort((left, right) => left.length - right.length);
}
