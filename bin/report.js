import { escapeControls } from "../src/display.js";
import { PROFILES } from "../src/flavors.js";
import { read } from "../src/read.js";
import { runnable } from "../src/speed.js";
import { mend } from "../src/traps.js";
import { runJob } from "./run-job.js";

/** @typedef {import('../index.d.ts').RegexReading} RegexReading */
/** @typedef {import('../index.d.ts').SpeedReport} SpeedReport */
/** @typedef {import('../index.d.ts').RegexComparison} RegexComparison */
/** @typedef {import('../src/race.js').Found} Found */
/** @typedef {{text: string, found: Found[]|null}} Tried Null when the regex did not finish */

/** @param {import('../index.d.ts').RegexFlavor} flavor */
export const labelOf = (flavor) =>
  flavor === "javascript" ? "JavaScript" : PROFILES[flavor].label;

const quote = (/** @type {string} */ text) => escapeControls(JSON.stringify(text));

/** The pattern, its sentence and its parts. @param {RegexReading} reading
 * @param {(text: string, index: number) => string} [paint] Color a part
 */
export function readingLines(
  { flavor, source, flags, summary, fragments },
  paint = (text) => text,
) {
  const shown = fragments.map(({ source: part }) => escapeControls(part));
  // Verbose patterns have spaces between their parts, so the original is the only faithful line.
  const whole = fragments.map(({ source: part }) => part).join("") === source;
  const pattern = whole ? shown.map(paint).join("") : escapeControls(source);
  const width = Math.min(20, Math.max(0, ...shown.map((part) => part.length)));
  return [
    // A bare pattern with plain slashes is not a valid literal.
    flavor === "javascript" && !/(?<!\\)\//u.test(source)
      ? `/${pattern}/${flags}`
      : `${labelOf(flavor)}: ${pattern}${flags ? ` (${flags})` : ""}`,
    escapeControls(summary),
    ...fragments.flatMap(({ meaning, depth }, index) => {
      const part = shown[index];
      const arrow = `→ ${"  ".repeat(depth)}${escapeControls(meaning)}`;
      return part.length > width
        ? [`  ${paint(part, index)}`, `  ${arrow}`]
        : [`  ${paint(part, index)}${" ".repeat(width - part.length + 2)}${arrow}`];
    }),
  ];
}

/** What to know about the pattern, and how to write it when it holds a classic mistake.
 * @param {RegexReading} reading
 */
export function noteLines(reading) {
  const mended = mend(reading);
  return [
    ...new Set(reading.notes.map(({ message }) => message)),
    ...(mended ? [`  ${escapeControls(mended)}`] : []),
  ];
}

/** @param {SpeedReport} speed */
export function speedLines({ status, build, fix, messages: [first, ...rest] }) {
  if (status !== "slow") return [first];
  const text = build
    ? [
        build.prefix && quote(build.prefix),
        `${quote(build.repeat)} × ${build.count}`,
        build.suffix && quote(build.suffix),
      ]
        .filter(Boolean)
        .join(" + ")
    : "";
  return [
    first,
    `  ${text}`,
    ...rest.map((message) => `  ${escapeControls(message)}`),
    ...(fix ? [`  ${escapeControls(fix.input ?? fix.source)}`] : []),
  ];
}

/** Run a regex on texts, in a worker that is stopped when the regex does not come back.
 * @param {string} input @param {string[]} texts @param {import('../index.d.ts').ReadOptions} options
 * @returns {Promise<{reading: RegexReading, tried: Tried[]}>}
 */
export async function tryTexts(input, texts, options) {
  const reading = read(input, options);
  if (!texts.length) return { reading, tried: [] };
  const pattern = runnable(reading);
  if (!pattern)
    throw new Error(reading.notes.at(-1)?.message ?? "This regex cannot be tested here.");
  const { messages } = await runJob({ kind: "find", pattern, texts });
  return { reading, tried: texts.map((text, index) => ({ text, found: messages[index] ?? null })) };
}

/** @param {RegexReading} reading @param {Tried} tried */
export function foundLine({ javascript }, { found }) {
  if (!found) return "did not finish: the regex is too slow on this text";
  if (!found.length) return "no match";
  return found
    .slice(0, 10)
    .map(({ index, value, captures }) => {
      const groups = captures.map((capture, position) => {
        const { index: number, name } = javascript?.captures[position] ?? { index: 0, name: null };
        return `${name ?? number}=${capture === null ? "unset" : quote(capture)}`;
      });
      return `${quote(value)} at index ${index}${groups.length ? ` (${groups.join(", ")})` : ""}`;
    })
    .concat(
      found.length > 10 ? [`${found.length}${found.length === 100 ? " or more" : ""} in all`] : [],
    )
    .join("; ");
}

/** @param {RegexComparison} comparison @param {number} [most] */
export function comparisonLines({ messages, differences }, most = 8) {
  const said = (/** @type {{value: string}|null} */ match) =>
    match ? `finds ${quote(match.value)}` : "no match";
  return [
    ...messages,
    ...differences
      .slice(0, most)
      .map(
        ({ text, left, right }) => `  ${quote(text)}: first ${said(left)}, second ${said(right)}`,
      ),
    ...(differences.length > most ? [`  … and ${differences.length - most} more`] : []),
  ];
}
