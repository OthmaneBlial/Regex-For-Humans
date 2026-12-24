import { combineLiterals } from "./reading-words.js";

/** @typedef {import('./regex-to-rules.js').PositionedAtom} PositionedAtom */
/** A part that looks right and does something else. Offsets are in the original pattern.
 * @typedef {{code: 'wildDot'|'looseChoice'|'wideRange'|'digitRange'|'wordsInClass', values: [string, string?], start: number, end: number, replacement: string|null}} Trap
 */

/** Text or repeated letters and digits, as around the dot of "example.com" or "12.50".
 * @param {PositionedAtom|undefined} atom @param {'start'|'end'} edge
 */
function wordy(atom, edge) {
  if (atom?.literal !== undefined)
    return atom.kind === null && (edge === "start" ? /^\w{2}/u : /\w{2}$/u).test(atom.literal);
  if (!atom || atom.kind === null || atom.kind === "optional" || atom.kind === "zeroOrMore")
    return false;
  const members = atom.classMembers;
  return (
    /^(?:digit|word)$/u.test(atom.phrase ?? "") ||
    Boolean(members && !members.negative && members.members.some((name) => /^range/u.test(name)))
  );
}

/** The pattern with every certain mistake mended, or null when there is none.
 * @param {Pick<import('../index.d.ts').RegexReading, 'source'|'notes'>} reading
 */
export function mend({ source, notes }) {
  let text = source;
  for (const { start, end, replacement } of notes.toReversed())
    if (start !== undefined && typeof replacement === "string")
      text = text.slice(0, start) + replacement + text.slice(end);
  return text === source ? null : text;
}

/** Find the classic mistakes in a pattern.
 * @param {import('./read.js').OpenTree} tree @param {string} original @param {string} options
 */
export function findTraps({ atoms, flags, place }, original, options) {
  /** @type {Trap[]} */
  const traps = [];
  /** The first or last part someone meets when entering a sequence. @param {PositionedAtom|undefined} atom @param {0|-1} side @returns {PositionedAtom|undefined} */
  const edge = (atom, side) =>
    atom?.group && atom.kind === null && !atom.group.atoms[0]?.alternation
      ? edge(combineLiterals(atom.group.atoms).at(side), side)
      : atom;

  /** @param {PositionedAtom[]} sequence @param {PositionedAtom} [before] @param {PositionedAtom} [after] */
  const visit = (sequence, before, after) => {
    const list = combineLiterals(sequence);
    for (const [index, atom] of list.entries()) {
      const previous = list[index - 1] ?? before;
      const next = list[index + 1] ?? after;
      const [start, end] = place(atom.index, atom.end);
      if (atom.alternation)
        for (const branch of atom.alternation.branches) visit(branch.atoms, previous, next);
      const inner = atom.group ?? atom.assertion;
      if (inner) visit(inner.atoms, atom.group && previous, atom.group && next);
      if (
        atom.nativeDot &&
        atom.kind === null &&
        wordy(edge(previous, -1), "end") &&
        wordy(edge(next, 0), "start")
      )
        traps.push({ code: "wildDot", values: [""], start, end, replacement: "\\." });

      const text = original.slice(start, end);
      if (!text.startsWith("[")) continue;
      const wide = /(?<!\\)A-z/u.exec(text);
      if (wide)
        traps.push({
          code: "wideRange",
          values: ["A-z"],
          start: start + wide.index,
          end: start + wide.index + 3,
          replacement: "A-Za-z",
        });
      const number = /^\[(\d)-(\d\d+)\]/u.exec(text);
      if (number)
        traps.push({
          code: "digitRange",
          values: [number[0], `${number[1]}–${number[2]}`],
          start,
          end: start + number[0].length,
          replacement: null,
        });
      const words = /^\[((?:\w{2,}\|)+\w{2,})\]/u.exec(text);
      if (words)
        traps.push({
          code: "wordsInClass",
          values: [words[0]],
          start,
          end: start + words[0].length,
          replacement: `(?:${words[1]})`,
        });
    }
  };
  visit(atoms);

  // In ^a|b$ the first choice has no end and the last one no start.
  const branches = atoms.length === 1 ? atoms[0].alternation?.branches : undefined;
  if (branches && !/[gm]/u.test(options + flags)) {
    const parts = branches.map((branch) => combineLiterals(branch.atoms));
    const opens = parts.map((list) => list[0]?.phrase === "start");
    const closes = parts.map((list) => list.at(-1)?.phrase === "end");
    const last = parts.length - 1;
    const loose =
      opens.every((open, index) => open === (index === 0)) &&
      closes.every((close, index) => close === (index === last)) &&
      parts.every((list, index) => wordy(list[index === 0 ? 1 : 0], "start"));
    if (loose) {
      const [from] = place(parts[0][0].index, parts[0][0].end);
      const [closing] = parts[last].slice(-1);
      const [, to] = place(closing.index, closing.end);
      traps.push({
        code: "looseChoice",
        values: [""],
        start: from,
        end: to,
        replacement: `${original[from]}(?:${original.slice(from + 1, to - 1)})${original[to - 1]}`,
      });
    }
  }
  return traps.sort((left, right) => left.start - right.start);
}
