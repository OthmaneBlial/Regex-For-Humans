import { combineLiterals } from "./reading-words.js";
import { forEachAtom, isPlace } from "./regex-to-rules.js";

/** @typedef {import('./regex-to-rules.js').PositionedAtom} PositionedAtom */
/** The pattern with every part captured, so a match says which characters each part took.
 * A name like p12_3 stands for the part at position 12; loops are read again, one turn at a time.
 * `starts` says where each piece begins in the original pattern, `literals` the plain text it stands for.
 * @typedef {{pieces: string[], starts: number[], literals: (string|undefined)[], loops: Record<string, Probe>}} Probe
 */

const LONGEST = 4000;
/** @param {import('./read.js').OpenTree} tree @returns {Probe|null} */
export function probeOf({ atoms, source, place }) {
  if (source.length > LONGEST) return null;
  let names = 0;
  /** @param {PositionedAtom[]} sequence @returns {Probe} */
  const probe = (sequence) => {
    const list = combineLiterals(sequence);
    let groups = 0;
    let originals = 0;
    forEachAtom(atoms, (atom) => {
      if (atom.group?.capturing && atom.index < (list[0]?.index ?? 0)) originals++;
    });
    /** @type {Map<number, number>} */
    const renumbered = new Map();
    /** @type {Record<string, Probe>} */
    const loops = {};

    /** Copy the source, with its nested parts replaced.
     * @param {number} from @param {number} to @param {PositionedAtom[]} inside @param {boolean} capture
     */
    const copy = (from, to, inside, capture) => {
      let text = "";
      let at = from;
      for (const atom of inside) {
        text += source.slice(at, atom.index) + write(atom, capture);
        at = atom.end;
      }
      return text + source.slice(at, to);
    };
    /** @param {PositionedAtom} atom @param {boolean} capture @returns {string} */
    const write = (atom, capture) => {
      const inside = atom.alternation
        ? atom.alternation.branches.flatMap((branch) => combineLiterals(branch.atoms))
        : (atom.group ?? atom.assertion) &&
          combineLiterals((atom.group ?? atom.assertion)?.atoms ?? []);
      const wrapped = capture && !isPlace(atom);
      if (!inside) {
        const text = source.slice(atom.index, atom.end);
        const name = wrapped ? `p${place(atom.index, atom.end)[0]}_${names++}` : "";
        if (wrapped) groups++;
        const linked = text.replace(/^\\([1-9]\d*)/u, "\\$1;");
        return wrapped ? `(?<${name}>${linked})` : linked;
      }
      const repeats = atom.group && atom.kind !== null && atom.kind !== "optional";
      const loop = wrapped && repeats ? `l${names++}` : "";
      if (loop) groups++;
      if (atom.group?.capturing) renumbered.set(++originals, ++groups);
      const text = copy(atom.index, atom.end, inside, capture && !atom.assertion && !loop);
      if (!loop) return text;
      loops[loop] = probe(inside);
      return `(?<${loop}>${text})`;
    };
    const written = list.map((atom, index) => {
      const next = list[index + 1];
      return write(atom, true) + (next ? source.slice(atom.end, next.index) : "");
    });
    const pieces = written.map((piece) =>
      piece.replace(/\\([1-9]\d*);/gu, (whole, number) => {
        const group = renumbered.get(Number(number));
        return group ? `\\${group}` : whole;
      }),
    );
    return {
      pieces,
      starts: list.map(({ index, end }) => place(index, end)[0]),
      literals: list.map(({ literal, kind }) => (kind === null ? literal : undefined)),
      loops,
    };
  };
  return probe(atoms);
}
