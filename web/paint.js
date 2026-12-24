// One color for each part of a regex, shared by the pattern, its words and the text it took.
// "a" is an anchor (a wall), "s" a bracket, and 1 to 8 follow one another for the parts that take text.

/** @typedef {import('../index.d.ts').RegexReading} RegexReading */
/** @typedef {{text: string, color?: string, part?: number, trap?: boolean}} Stretch */

/** The color of each fragment. Parts read by the same words share one.
 * @param {Pick<RegexReading, 'fragments'|'phrases'>} reading @returns {string[]}
 */
export function paintKeys({ fragments, phrases }) {
  /** @type {Map<object, string>} */
  const used = new Map();
  let next = 0;
  return fragments.map(({ start, kind }) => {
    if (kind !== "text") return kind === "place" ? "a" : "s";
    const phrase = phrases.find(({ parts }) =>
      parts.some(([from, to]) => start >= from && start < to),
    );
    const known = phrase && used.get(phrase);
    if (known) return known;
    const color = String((next++ % 8) + 1);
    if (phrase) used.set(phrase, color);
    return color;
  });
}

/** @param {RegexReading} reading @param {number} at */
const fragmentAt = ({ fragments }, at) =>
  fragments.findLastIndex(({ start, end }) => start <= at && at < end);

/** The pattern, cut into its parts. @param {import('../index.d.ts').RegexExplanation & {notes?: {start?: number, end?: number}[]}} reading @returns {Stretch[]} */
export function patternStretches({ source, fragments, notes = [], phrases }) {
  const keys = paintKeys({ fragments, phrases });
  /** @type {Stretch[]} */
  const stretches = [];
  let at = 0;
  for (const [part, { start, end }] of fragments.entries()) {
    if (start < at) continue;
    if (start > at) stretches.push({ text: source.slice(at, start) });
    const trap = notes.some(
      (note) => note.start !== undefined && note.start < end && Number(note.end) > start,
    );
    stretches.push({
      text: source.slice(start, end),
      color: keys[part],
      part,
      ...(trap && { trap }),
    });
    at = end;
  }
  if (at < source.length) stretches.push({ text: source.slice(at) });
  return stretches;
}

/** The sentence, with the words of each part. @param {RegexReading} reading @returns {Stretch[]} */
export function sentenceStretches(reading) {
  const { summary, phrases } = reading;
  const keys = paintKeys(reading);
  /** @type {Stretch[]} */
  const stretches = [];
  let at = 0;
  for (const { start, end, parts } of phrases) {
    const part = fragmentAt(reading, parts[0][0]);
    if (start < at || part < 0) continue;
    if (start > at) stretches.push({ text: summary.slice(at, start) });
    // A number range reads several parts at once: it takes the color of the first one with text.
    const [from, to] = parts[0];
    const colored = reading.fragments.findIndex(
      (fragment) => fragment.start >= from && fragment.end <= to && fragment.kind === "text",
    );
    const shown = colored < 0 ? part : colored;
    stretches.push({ text: summary.slice(start, end), color: keys[shown], part: shown });
    at = end;
  }
  if (at < summary.length) stretches.push({ text: summary.slice(at) });
  return stretches;
}

/** The text someone tried, with what each part took. Characters of a match that nobody claims get "m".
 * @param {string} text @param {import('../src/race.js').Trace} trace @param {RegexReading} reading
 * @returns {Stretch[]}
 */
export function textStretches(text, { matches, spans }, reading) {
  const keys = paintKeys(reading);
  /** @type {number[]} */
  const owner = Array(text.length).fill(-1);
  for (const [start, end] of matches) owner.fill(-2, start, end);
  for (const [at, start, end] of spans) owner.fill(fragmentAt(reading, at), start, end);
  // Two matches in a row stay apart, even when the same part starts and ends them.
  const edges = new Set(matches.map(([start]) => start));
  /** @type {Stretch[]} */
  const stretches = [];
  for (let index = 0; index < text.length; index++) {
    const part = owner[index];
    const last = stretches.at(-1);
    if (last && index > 0 && owner[index - 1] === part && !edges.has(index))
      last.text += text[index];
    else
      stretches.push({
        text: text[index],
        ...(part >= 0 ? { color: keys[part], part } : part === -2 ? { color: "m" } : {}),
      });
  }
  return stretches;
}
