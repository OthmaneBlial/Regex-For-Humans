import { applyModifiers } from "./flags.js";
import { attackText, SLOW_MILLISECONDS } from "./race.js";
import { open, openPattern } from "./read.js";
import { forEachAtom, readAll } from "./regex-to-rules.js";
import { characterReader, dice, sampler, sampleTexts, symbol } from "./samples.js";
import { unwrap } from "./unwrap.js";
import { wordingFor } from "./wording.js";

/** @typedef {import('./samples.js').PositionedAtom} PositionedAtom */
/** @typedef {import('./read.js').OpenTree} OpenTree */
/** @typedef {import('./race.js').Attack} Attack */
/** @typedef {import('./race.js').Lap} Lap */
/** "stuck" means a second passed without a word from the job. @typedef {{messages: any[], end: 'done'|'stuck'|'late'}} Outcome */
/** Run a job from race.js where it can be stopped after a second of silence.
 * @typedef {(job: import('./race.js').Job) => Promise<Outcome>} Runner
 */
/** @typedef {import('../index.d.ts').ReadOptions} ReadOptions */
/** @typedef {import('../index.d.ts').SpeedReport} SpeedReport */
/** @typedef {import('../index.d.ts').RegexComparison} RegexComparison */

const MOST_ATTACKS = 400;
const LINEAR = ["go", "rust"];

/** @param {PositionedAtom} atom */
const repeats = ({ kind, max = 0, min = 0 }) =>
  kind === "zeroOrMore" ||
  kind === "oneOrMore" ||
  kind === "atLeast" ||
  (kind !== null && Math.max(min, max) >= 8);

/** Texts that make an engine try the same characters again and again: something repeated, then a
 * character that spoils the match. @param {OpenTree} tree @returns {(Attack & {start: number, end: number})[]}
 */
export function listAttacks(tree) {
  const make = sampler(tree, dice(7));
  /** @type {Map<string, string[]>} */
  const classes = new Map();
  forEachAtom(tree.atoms, (atom) => {
    const accepted = make.characters(atom, tree.flags);
    if (accepted.length) classes.set(symbol(atom, tree.source), accepted);
  });
  // One character for each combination of classes: the others behave the same.
  /** @type {Map<string, string>} */
  const kinds = new Map();
  for (const character of new Set([...classes.values()].flat().concat("!", "\n", "\0"))) {
    const kind = [...classes.values()].map((all) => (all.includes(character) ? 1 : 0)).join("");
    if (!kinds.has(kind)) kinds.set(kind, character);
  }
  const characters = [...kinds.values()];
  /** @type {Map<string, Attack & {start: number, end: number}>} */
  const attacks = new Map();

  /** @param {PositionedAtom} atom @param {string} flags @returns {Set<string>} */
  const inside = (atom, flags) => {
    /** @type {Set<string>} */
    const found = new Set();
    forEachAtom([atom], (part) => {
      for (const character of make.characters(part, flags)) found.add(character);
    });
    return found;
  };

  /** @param {PositionedAtom[]} sequence @param {string} flags @param {string} before */
  const visit = (sequence, flags, before) => {
    let prefix = before;
    let anchored = false;
    for (const atom of sequence) {
      if (repeats(atom)) {
        const accepted = inside(atom, flags);
        const pumps = new Set(characters.filter((character) => accepted.has(character)));
        if (atom.group) {
          /** @type {PositionedAtom[]} */
          const once = [{ ...atom, kind: null }];
          pumps.add(make.shortest(once, flags));
          for (let tries = 0; tries < 12; tries++) pumps.add(make.any(once, flags).slice(0, 40));
        }
        pumps.delete("");
        const suffixes = [
          "",
          ...characters.filter((character) => !accepted.has(character)).slice(0, 4),
        ];
        // Something before the run, so that another alternative such as ^\s+ cannot take it.
        const prefixes = anchored || !suffixes[1] ? [prefix] : [prefix, suffixes[1] + prefix];
        for (const suffix of suffixes)
          for (const pump of pumps)
            for (const start of prefixes) {
              const key = JSON.stringify([start, pump, suffix]);
              const attack = { prefix: start, pump, suffix, start: atom.index, end: atom.end };
              if (!attacks.has(key)) attacks.set(key, attack);
            }
      }
      if (atom.group)
        visit(
          atom.group.atoms,
          atom.group.modifiers ? applyModifiers(flags, atom.group.modifiers) : flags,
          prefix,
        );
      else if (atom.assertion) visit(atom.assertion.atoms, flags, prefix);
      else if (atom.alternation)
        for (const branch of atom.alternation.branches) visit(branch.atoms, flags, prefix);
      prefix += make.shortest([atom], flags);
      anchored ||= atom.phrase === "start";
    }
  };
  visit(tree.atoms, tree.flags, "");
  return [...attacks.values()].slice(0, MOST_ATTACKS);
}

/** @param {number} min @param {number} max */
function quantifier(min, max) {
  if (max === Infinity) return min === 0 ? "*" : min === 1 ? "+" : `{${min},}`;
  if (min === max) return min === 1 ? "" : `{${min}}`;
  return min === 0 && max === 1 ? "?" : `{${min},${max}}`;
}

/** Find one repetition that can be written without a choice, keeping what the pattern matches.
 * Every rule here keeps the same matches for any text; the caller still tests the result.
 * @param {OpenTree} tree @param {string} original
 * @returns {{start: number, end: number, text: string}|undefined}
 */
function simplification(tree, original) {
  const characters = characterReader(tree.source);
  /** @type {Map<string, Uint8Array>} */
  const tables = new Map();
  let references = false;
  forEachAtom(tree.atoms, ({ phrase = "", group }) => {
    if (/^(?:same as capture|pattern of group)/u.test(phrase) || group?.condition !== undefined)
      references = true;
  });

  /** @param {number} start @param {number} end */
  const cut = (start, end) => original.slice(...tree.place(start, end));
  /** @param {PositionedAtom} atom */
  const base = (atom) =>
    symbol({ ...atom, index: 0, end: Infinity }, cut(atom.index, atom.end).trimEnd());
  /** @param {PositionedAtom|undefined} atom @returns {[number, number]} */
  const bounds = (atom) => {
    const { kind, min = 1, max = min } = atom ?? { kind: null };
    if (kind === "zeroOrMore") return [0, Infinity];
    if (kind === "oneOrMore") return [1, Infinity];
    if (kind === "optional") return [0, 1];
    if (kind === "atLeast") return [min, Infinity];
    return kind === null ? [1, 1] : [min, max];
  };

  /** @param {string} flags */
  const rules = (flags) => {
    /** One character, repeated or not. @param {PositionedAtom|undefined} atom @returns {atom is PositionedAtom} */
    const isCharacter = (atom) =>
      atom !== undefined && !atom.lazy && !atom.possessive && characters(atom, flags).length > 0;
    /** @param {PositionedAtom|undefined} atom @returns {atom is PositionedAtom} */
    const isRun = (atom) => isCharacter(atom) && bounds(atom)[0] === 1 && bounds(atom)[1] > 1e9;
    /** @param {PositionedAtom} atom */
    const table = (atom) => {
      const text = symbol(atom, tree.source);
      const key = `${flags}/${text}`;
      let found = tables.get(key);
      if (!found) {
        const regex = new RegExp(`^(?:${text})(?![^])`, flags.replace(/[dgy]/gu, ""));
        found = new Uint8Array(0x10000).map((_, code) =>
          regex.test(String.fromCharCode(code)) ? 1 : 0,
        );
        tables.set(key, found);
      }
      return found;
    };
    /** @param {PositionedAtom} left @param {PositionedAtom} right */
    const apart = (left, right) => {
      const other = table(right);
      return table(left).every((value, code) => !value || !other[code]);
    };
    /** Join single characters in one class. @param {PositionedAtom[]} atoms */
    const union = (atoms) => {
      const kept = atoms.filter((atom, index) => {
        const own = table(atom);
        return !atoms.some((other, position) => {
          if (position === index) return false;
          const all = table(other);
          const covered = own.every((value, code) => !value || all[code]);
          return covered && (position < index || !own.every((value, code) => value === all[code]));
        });
      });
      if (kept.length === 1) return base(kept[0]);
      const parts = kept.map((atom) => {
        if (atom.literal !== undefined)
          return /[\\^$.*+?()[\]{}|/-]/u.test(atom.literal) ? `\\${atom.literal}` : base(atom);
        const text = base(atom);
        if (/^\\[A-Za-z]/u.test(text)) return text;
        const members = /^\[([^^][^[]*)\]$/u.exec(text)?.[1];
        return members && !/&&|--/u.test(members)
          ? members.replace(/^-|(?<!\\)-$/gu, "\\-")
          : undefined;
      });
      return parts.includes(undefined) ? undefined : `[${parts.join("")}]`;
    };

    /** @param {PositionedAtom} atom @param {string} text @returns {{start: number, end: number, text: string}} */
    const replace = (atom, text) => ({ start: atom.index, end: atom.end, text });

    /** A repeated group. @param {PositionedAtom} atom @param {PositionedAtom|undefined} next @param {boolean} last */
    const loop = (atom, next, last) => {
      const { group } = atom;
      const [min, max] = bounds(atom);
      if (!group || min > 1 || max !== Infinity || atom.lazy || atom.possessive) return undefined;
      if (group.atomic || group.condition !== undefined || group.modifiers || group.special)
        return undefined;
      let { atoms } = group;
      // (?:(?:a|b))* : the inner brackets change nothing.
      while (atoms.length === 1 && atoms[0].kind === null && isPlain(atoms[0]))
        atoms = atoms[0].group?.atoms ?? [];
      const opening = cut(atom.index, group.openEnd ?? atom.index);
      const [first, second] = atoms;

      if (atoms.length === 1 && first.alternation) {
        const branches = first.alternation.branches.map((branch) => branch.atoms);
        const singles = branches.map((branch) =>
          branch.length === 1 &&
          isCharacter(branch[0]) &&
          (branch[0].kind === null || (!group.capturing && isRun(branch[0])))
            ? { ...branch[0] }
            : undefined,
        );
        if (singles.every((single) => single !== undefined)) {
          const joined = union(singles);
          if (joined === undefined) return undefined;
          return replace(
            atom,
            `${group.capturing ? `${opening}${joined})` : joined}${quantifier(min, max)}`,
          );
        }
        for (const [index, [run]] of branches.entries())
          if (
            singles[index] &&
            isRun(run) &&
            branches.every(
              ([start], other) =>
                other === index ||
                (isCharacter(start) && bounds(start)[0] > 0 && apart(run, start)),
            )
          )
            return replace(run, base(run));
        return undefined;
      }

      // (a+)+ is a+
      if (atoms.length === 1 && isCharacter(first)) {
        const [least, most] = bounds(first);
        if (most !== Infinity) return undefined;
        const run = `${base(first)}${quantifier(least, most)}`;
        if (!group.capturing)
          return replace(
            atom,
            least > 1 && !min ? `(?:${run})?` : least && min ? run : `${base(first)}*`,
          );
        return least && !references
          ? replace(atom, `${opening}${run})${min ? "" : "?"}`)
          : undefined;
      }
      if (atoms.length !== 2) return undefined;

      // (a+b?)* and (b?a+)* : each b must sit between two runs of a.
      const [run, separator] = isRun(first) ? [first, second] : [second, first];
      if (!isRun(run) || !isCharacter(separator) || !apart(run, separator)) return undefined;
      const [least, most] = bounds(separator);
      if (least !== 0) return undefined;
      const [a, b] = [base(run), base(separator)];
      const optional = min ? "" : "?";
      if (group.capturing) {
        // The group keeps its last turn, so what follows must not ask for a shorter one.
        const closed =
          last ||
          (isCharacter(next) && bounds(next)[0] > 0 && apart(run, next) && apart(separator, next));
        if (references || !closed || run !== first || most !== 1) return undefined;
        return replace(atom, `(?:${a}+${b}(?=${a}))*${opening}${a}+${b}?)${optional}`);
      }
      if (most === Infinity && run === first) {
        const joined = union([run, separator]);
        return joined && replace(atom, wrap(`${a}${joined}*`, optional));
      }
      if (most !== 1) return undefined;
      return replace(
        atom,
        run === first
          ? wrap(`${a}+(?:${b}${a}+)*${b}?`, optional)
          : wrap(`${b}?${a}+(?:${b}${a}+)*`, optional),
      );
    };

    return { isCharacter, isRun, loop, replace };
  };

  /** @param {PositionedAtom} atom */
  const isPlain = ({ group }) =>
    group !== undefined &&
    !group.capturing &&
    !group.modifiers &&
    !group.atomic &&
    !group.special &&
    group.condition === undefined;
  /** @param {string} text @param {string} optional */
  const wrap = (text, optional) => (optional ? `(?:${text})${optional}` : text);

  /** @param {PositionedAtom[]} sequence @param {string} flags @param {boolean} top
   * @returns {{start: number, end: number, text: string}|undefined}
   */
  const visit = (sequence, flags, top) => {
    const { isCharacter, isRun, loop, replace } = rules(flags);
    for (const [index, atom] of sequence.entries()) {
      const next = sequence[index + 1];
      const last = top && (next === undefined || (next.phrase === "end" && !sequence[index + 2]));
      const found = loop(atom, next, last);
      if (found) return found;

      // \d+\d+ is \d{2,}
      if (isCharacter(atom) && atom.kind !== null && next) {
        const [min, max] = bounds(atom);
        if (max !== min) {
          if (isCharacter(next) && next.kind !== null && base(next) === base(atom)) {
            const [least, most] = bounds(next);
            if (most !== least)
              return {
                start: atom.index,
                end: next.end,
                text: `${base(atom)}${quantifier(min + least, max + most)}`,
              };
          }
          const inner = next.kind === null && isPlain(next) ? next.group : undefined;
          const start = inner?.atoms[0];
          if (
            inner &&
            start &&
            isCharacter(start) &&
            start.kind !== null &&
            base(start) === base(atom)
          )
            return replace(next, cut(inner.openEnd ?? next.index, inner.close));
        }
      }

      // \s+$ : a run that starts in the middle of another run cannot do better.
      if (top && index === 0 && next?.phrase === "end" && sequence.length === 2) {
        const run = atom.group?.capturing && atom.kind === null ? atom.group.atoms : [atom];
        if (run.length === 1 && isRun(run[0]))
          return {
            start: atom.index,
            end: atom.index + 1,
            text: `(?<!${base(run[0])})${cut(atom.index, atom.index + 1)}`,
          };
      }

      const { group, assertion, alternation } = atom;
      const deeper = alternation
        ? alternation.branches.map(({ atoms }) => visit(atoms, flags, top && sequence.length === 1))
        : group
          ? [
              visit(
                group.atoms,
                group.modifiers ? applyModifiers(flags, group.modifiers) : flags,
                false,
              ),
            ]
          : [assertion && visit(assertion.atoms, flags, false)];
      const change = deeper.find(Boolean);
      if (change) return change;
    }
    return undefined;
  };
  return visit(tree.atoms, tree.flags, true);
}

/** @param {Outcome} outcome @returns {Lap|undefined} The lap that proves the regex is slow */
function slowLap({ messages, end }) {
  const laps = /** @type {Lap[]} */ (messages);
  const last = laps.at(-1);
  if (end === "stuck" && last?.milliseconds === null) return last;
  return laps.findLast(({ milliseconds }) => (milliseconds ?? 0) >= SLOW_MILLISECONDS);
}

/** @param {import('../index.d.ts').RegexReading} reading */
export const runnable = ({ javascript }) =>
  javascript && {
    source: javascript.source,
    flags: javascript.flags,
    groups: javascript.captures.map(({ group }) => group),
  };

/** Apply every rewrite that keeps the matches. @param {ReturnType<typeof unwrap>} found @param {ReturnType<typeof open>} opened */
export function simplify(found, opened) {
  let fixed = found.pattern;
  let better = opened;
  // Each step removes one choice; a dozen is far more than real patterns need.
  for (let step = 0; step < 12; step++) {
    const change = simplification(better.tree, fixed);
    if (!change) break;
    const [from, to] = better.tree.place(change.start, change.end);
    fixed = fixed.slice(0, from) + change.text + fixed.slice(to);
    better = openPattern({ ...found, pattern: fixed }, { flavor: opened.reading.flavor });
  }
  return { fixed, better };
}

/** The trees to build texts from. The one that runs knows the engine's own character classes.
 * @param {ReturnType<typeof open>} opened @returns {import('./samples.js').Tree[]}
 */
export function trees({ reading: { flavor, javascript }, tree }) {
  if (flavor === "javascript" || !javascript) return [tree];
  const { source, flags } = javascript;
  return [tree, { atoms: readAll(source, flags), source, flags }];
}

/** Look for a text that makes a regex slow, then for a version that is not.
 * @param {string} input @param {ReadOptions} options @param {Runner} run @returns {Promise<SpeedReport>}
 */
export async function checkSpeed(input, options, run) {
  const words = wordingFor(options.language).speed;
  const number = (/** @type {number} */ value) => value.toLocaleString(options.language ?? "en");
  const found = unwrap(input);
  const { reading, tree } = open(input, options);
  const pattern = runnable(reading);
  if (LINEAR.includes(reading.flavor))
    return { status: "linear", messages: [words.linear(reading.flavor === "go" ? "Go" : "Rust")] };
  if (!pattern) return { status: "unknown", messages: [words.unknown] };

  const attacks = listAttacks(tree);
  const outcome = await run({ kind: "race", pattern, attacks });
  const lap = slowLap(outcome);
  if (!lap)
    return outcome.end === "done"
      ? { status: "ok", messages: [words.safe(attacks.length)] }
      : { status: "unknown", messages: [words.unknown] };

  const attack = attacks[lap.attack];
  const [start, end] = tree.place(attack.start, attack.end);
  const source = reading.source.slice(start, end);
  const text = attackText(attack, lap.count);
  const { prefix, pump, suffix } = attack;
  /** @type {SpeedReport} */
  const report = {
    status: "slow",
    text,
    build: { prefix, repeat: pump, count: lap.count, suffix },
    milliseconds: lap.milliseconds,
    part: { start, end, source },
    messages: [
      words.slow(number(text.length), lap.milliseconds, text.length > 1000),
      words.cause(source),
    ],
  };
  if (reading.flavor !== "javascript") report.messages.push(words.measured);

  const { fixed, better } = simplify(found, { reading, tree });
  const other = runnable(better.reading);
  if (fixed !== found.pattern && other && other.groups.length === pattern.groups.length) {
    const texts = sampleTexts([tree, ...trees(better)]);
    texts.push(...[1, 2, 3, 5, 8].map((count) => attackText(attack, count)));
    const compared = await run({ kind: "compare", left: pattern, right: other, texts });
    const timed = await run({ kind: "time", pattern: other, text });
    const milliseconds = timed.messages[0] ?? Infinity;
    if (
      compared.end === "done" &&
      !compared.messages.length &&
      milliseconds < (lap.milliseconds ?? 1000) / 10
    ) {
      const race = await run({ kind: "race", pattern: other, attacks: listAttacks(better.tree) });
      const { offset, pattern: before } = found;
      const pasted = input.slice(offset, offset + before.length) === before;
      report.fix = {
        source: fixed,
        ...(pasted && {
          input: input.slice(0, offset) + fixed + input.slice(offset + before.length),
        }),
        texts: texts.length,
        milliseconds,
        complete: race.end === "done" && !slowLap(race),
      };
      report.messages.push(words.fixed(number(texts.length), milliseconds));
      if (!report.fix.complete) report.messages.push(words.partly);
      return report;
    }
  }
  report.messages.push(words.noFix);
  return report;
}

/** Find texts on which two regexes do not agree, the shortest first.
 * @param {string} left @param {string} right
 * @param {{left?: ReadOptions['flavor'], right?: ReadOptions['flavor'], language?: ReadOptions['language']}} options
 * @param {Runner} run @returns {Promise<RegexComparison>}
 */
export async function compareRegexes(left, right, options, run) {
  const words = wordingFor(options.language).compare;
  const number = (/** @type {number} */ value) => value.toLocaleString(options.language ?? "en");
  const [one, other] = /** @type {const} */ (["left", "right"]).map((side) =>
    open(side === "left" ? left : right, { flavor: options[side], language: options.language }),
  );
  const [first, second] = [runnable(one.reading), runnable(other.reading)];
  if (!first || !second)
    return { status: "unknown", tried: 0, differences: [], messages: [words.unknown] };
  const texts = sampleTexts([...trees(one), ...trees(other)], 3000);
  const { messages, end } = await run({
    kind: "compare",
    left: { ...first, groups: [] },
    right: { ...second, groups: [] },
    texts,
  });
  const differences = /** @type {import('./race.js').Difference[]} */ (messages)
    .sort((a, b) => a.text.length - b.text.length)
    .map(({ text, left: found, right: against }) => ({
      text,
      left: found && { index: found[0], value: found[1] },
      right: against && { index: against[0], value: against[1] },
    }));
  return {
    status: differences.length ? "different" : end === "done" ? "same" : "unknown",
    tried: texts.length,
    differences,
    messages: [
      differences.length
        ? words.different(differences.length)
        : end === "done"
          ? words.same(number(texts.length))
          : words.unknown,
    ],
  };
}

/** Short texts the regex matches and near misses it does not, from the real engine.
 * @param {ReturnType<typeof open>} opened @param {Runner} run @param {number} [most]
 * @returns {Promise<{matched: string[], missed: string[]}|undefined>}
 */
export async function exampleTexts(opened, run, most = 2) {
  const pattern = runnable(opened.reading);
  if (!pattern) return undefined;
  const texts = sampleTexts(trees(opened), 400).filter((text) => text.length <= 72);
  const { messages, end } = await run({ kind: "find", pattern, texts });
  if (end !== "done") return undefined;
  const matched = texts.filter((text, index) => text && messages[index].length);
  const size = matched[0]?.length ?? 1;
  // A near miss says more than an empty text.
  const missed = texts.filter((text, index) => text.length >= size && !messages[index].length);
  return { matched: matched.slice(0, most), missed: missed.slice(0, most) };
}
