/** Work that can take forever, for a worker the caller can stop. No imports: both browser and Node load it. */

/** @typedef {{prefix: string, pump: string, suffix: string}} Attack */
/** @typedef {{attack: number, count: number, milliseconds: number|null}} Lap The time is null while the regex still runs. */
/** @typedef {{source: string, flags: string, groups?: number[]}} Pattern Groups to compare, besides the whole match */
/** @typedef {{index: number, value: string, captures: (string|null)[]}} Found */
/** @typedef {{text: string, left: [number, string, ...(string|null)[]]|null, right: [number, string, ...(string|null)[]]|null}} Difference */
/** @typedef {{kind: 'race', pattern: Pattern, attacks: Attack[]}|{kind: 'time', pattern: Pattern, text: string}|{kind: 'find', pattern: Pattern, texts: string[]}|{kind: 'compare', left: Pattern, right: Pattern, texts: string[]}} Job */

/** A regex this slow is a problem on a server. */
export const SLOW_MILLISECONDS = 100;
const SHORT_REPEATS = 44;
const LENGTHS = [300, 3000, 25_000];
const KEPT = [Infinity, 24, 8];

/** @param {Attack} attack @param {number} count */
export const attackText = ({ prefix, pump, suffix }, count) => prefix + pump.repeat(count) + suffix;

/** Run every attack at growing lengths, until one is slow. @param {Pattern} pattern @param {Attack[]} attacks @param {(lap: Lap) => void} report */
function race(pattern, attacks, report) {
  const regex = new RegExp(pattern.source, pattern.flags.replace(/[gy]/gu, ""));
  /** @param {number} attack @param {number} count @param {boolean} announce */
  const run = (attack, count, announce) => {
    const text = attackText(attacks[attack], count);
    // Said before running: if the regex never comes back, the caller knows on which text.
    if (announce) report({ attack, count, milliseconds: null });
    const start = performance.now();
    regex.exec(text);
    const milliseconds = performance.now() - start;
    if (announce || milliseconds >= SLOW_MILLISECONDS) report({ attack, count, milliseconds });
    return milliseconds;
  };
  // Short texts first: a pattern that explodes does so within a few dozen characters.
  for (const attack of attacks.keys()) {
    let last = 0;
    for (let count = 2; count <= SHORT_REPEATS; count += 2) {
      last = run(attack, count, last > 0.1);
      if (last >= 1000) return;
    }
    if (last >= SLOW_MILLISECONDS) return;
  }
  // Then long texts, keeping the slowest attacks for the longest ones.
  let left = [...attacks.keys()];
  for (const [round, length] of LENGTHS.entries()) {
    /** @type {{attack: number, time: number}[]} */
    const times = [];
    for (const attack of left.slice(0, KEPT[round])) {
      const time = run(attack, Math.ceil(length / attacks[attack].pump.length), round > 0);
      if (time >= SLOW_MILLISECONDS) return;
      times.push({ attack, time });
    }
    left = times.sort((one, other) => other.time - one.time).map(({ attack }) => attack);
  }
}

/** Texts on which two patterns do not find the same thing. @param {Extract<Job, {kind: 'compare'}>} job @param {(difference: Difference) => void} report */
function compare({ left, right, texts }, report) {
  const [one, other] = [left, right].map(({ source, flags, groups = [] }) => {
    const regex = new RegExp(source, flags.replace(/[gy]/gu, ""));
    return (/** @type {string} */ text) => {
      const match = regex.exec(text);
      return match && [match.index, match[0], ...groups.map((group) => match[group] ?? null)];
    };
  });
  const differs = (/** @type {string} */ text) =>
    JSON.stringify(one(text)) !== JSON.stringify(other(text));
  /** @param {string} text */
  const kind = (text) => `${Boolean(one(text))}${Boolean(other(text))}`;
  // "0\n" and "1\n" tell the same story, so one text stands for each shape.
  /** @param {string} text */
  const shape = (text) =>
    kind(text) + text.replace(/[0-9]/gu, "0").replace(/[a-z]/gu, "a").replace(/[A-Z]/gu, "A");
  /** @type {Set<string>} */
  const shown = new Set();
  for (const text of texts) {
    if (!differs(text)) continue;
    // Keep only what the difference needs, in the plainest characters.
    let points = [...text];
    /** @param {number} index @param {string[]} instead */
    const still = (index, ...instead) => {
      const changed = points.toSpliced(index, 1, ...instead);
      const joined = changed.join("");
      if (!differs(joined) || kind(joined) !== kind(text)) return false;
      points = changed;
      return true;
    };
    for (let index = 0; index < points.length; ) if (!still(index)) index++;
    for (const [index, point] of points.entries())
      for (const plain of ["a", "1", "-", point.toLowerCase()])
        if (plain === point || still(index, plain)) break;
    const shortest = points.join("");
    if (shown.has(shape(shortest))) continue;
    shown.add(shape(shortest));
    report(
      /** @type {Difference} */ ({
        text: shortest,
        left: one(shortest),
        right: other(shortest),
      }),
    );
    if (shown.size === 40) return;
  }
}

/** Every match in each text, up to a hundred. @param {Extract<Job, {kind: 'find'}>} job @param {(found: Found[]) => void} report */
function find({ pattern: { source, flags, groups = [] }, texts }, report) {
  for (const text of texts) {
    /** @type {Found[]} */
    const found = [];
    for (const match of text.matchAll(new RegExp(source, flags.replace("g", "") + "g"))) {
      found.push({
        index: match.index,
        value: match[0],
        captures: groups.map((group) => match[group] ?? null),
      });
      if (found.length === 100) break;
    }
    report(found);
  }
}

/** @param {Job} job @param {(message: any) => void} report */
export function work(job, report) {
  if (job.kind === "race") race(job.pattern, job.attacks, report);
  else if (job.kind === "find") find(job, report);
  else if (job.kind === "time") {
    const regex = new RegExp(job.pattern.source, job.pattern.flags.replace(/[gy]/gu, ""));
    const start = performance.now();
    regex.exec(job.text);
    report(performance.now() - start);
  } else compare(job, report);
}
