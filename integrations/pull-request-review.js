import { labelOf, speedLines } from "../bin/report.js";
import { runJob } from "../bin/run-job.js";
import { escapeControls, quoteText } from "../src/display.js";
import { open } from "../src/read.js";
import { sampleTexts } from "../src/samples.js";
import { checkSpeed, compareRegexes, runnable, trees } from "../src/speed.js";
import { regexesIn } from "./source-regexes.js";

const REPORT_LIMIT = 12;
export const REVIEW_MARKER = "<!-- regex-for-humans:review -->";

function reversePatch(patch, after) {
  const lines = after.split("\n");
  const before = [];
  const groups = [];
  let cursor = 0;
  let group;
  let oldEnd;
  let newEnd;
  const complete = () => !group || (cursor === newEnd && before.length === oldEnd);
  for (const row of patch.replace(/\n$/u, "").split("\n")) {
    const hunk = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/u.exec(row);
    if (hunk) {
      if (!complete()) return null;
      const [, oldLine, oldLength = "1", newLine, newLength = "1"] = hunk;
      const oldCount = Number(oldLength);
      const newCount = Number(newLength);
      const oldStart = Number(oldLine) - Number(oldCount > 0);
      const newStart = Number(newLine) - Number(newCount > 0);
      if (newStart < cursor || newStart > lines.length) return null;
      for (let index = cursor; index < newStart; index += 1) before.push(lines[index]);
      if (oldStart !== before.length) return null;
      cursor = newStart;
      oldEnd = oldStart + oldCount;
      newEnd = newStart + newCount;
      group = { removed: new Set(), added: new Set() };
      groups.push(group);
      continue;
    }
    if (row === "\\ No newline at end of file") continue;
    if (!group || !["+", "-", " "].includes(row[0])) return null;
    const text = row.slice(1);
    if (row[0] !== "-") {
      if (lines[cursor++] !== text) return null;
      if (row[0] === "+") group.added.add(cursor);
    }
    if (row[0] !== "+") {
      before.push(text);
      if (row[0] === "-") group.removed.add(before.length);
    }
  }
  if (!complete()) return null;
  return { before: before.concat(lines.slice(cursor)).join("\n"), groups };
}

export function changedRegexes(file) {
  const { path, previousPath = path, patch, after } = file;
  const diff = reversePatch(patch, after);
  if (!diff) return [];
  const oldPatterns = regexesIn(previousPath, diff.before);
  const newPatterns = regexesIn(path, after);
  return diff.groups.flatMap(({ removed, added }) => {
    let previous = oldPatterns.filter(({ line }) => removed.has(line));
    const changes = newPatterns
      .filter(({ line }) => added.has(line))
      .filter(({ code }) => {
        const same = previous.findIndex((item) => item.code === code);
        if (same === -1) return true;
        previous = previous.filter((_, index) => index !== same);
        return false;
      });
    return changes.map((item) => ({
      ...item,
      path,
      previous: changes.length === 1 && previous.length === 1 ? previous[0] : undefined,
    }));
  });
}

/** Two short texts the regex matches and two it does not, from the real engine. */
async function examples(opened) {
  const pattern = runnable(opened.reading);
  if (!pattern) return undefined;
  const texts = sampleTexts(trees(opened), 400).filter((text) => text.length <= 72);
  const { messages, end } = await runJob({ kind: "find", pattern, texts });
  if (end !== "done") return undefined;
  const matched = texts.filter((text, index) => text && messages[index].length);
  const size = matched[0]?.length ?? 1;
  // A near miss says more than an empty text.
  const missed = texts.filter((text, index) => text.length >= size && !messages[index].length);
  return { matched: matched.slice(0, 2), missed: missed.slice(0, 2) };
}

const safe = (value) =>
  escapeControls(String(value)).replace(
    /[&<>"'[\]()`*_|!@#\\]/gu,
    (ch) => `&#${ch.charCodeAt(0)};`,
  );
const code = (value) => `<code>${safe(value)}</code>`;
const exampleList = (values) => values.map((value) => code(quoteText(value))).join(" · ");

/** @returns {ReturnType<typeof open>|undefined} */
function openCode({ code: source, flavor }) {
  try {
    return open(source, { flavor });
  } catch {
    return undefined; // The engine refuses it, or the reader does not know this syntax.
  }
}

export async function renderReview(files, commit) {
  const changes = files.flatMap(changedRegexes);
  const rendered = [];
  for (const change of changes.slice(0, REPORT_LIMIT)) {
    const { flavor } = change;
    const current = openCode(change);
    if (!current) continue;
    const before = change.previous && openCode(change.previous);
    const lines = [
      `${code(`${change.path}:${change.line}`)} ${code(change.code)}`,
      "",
      `**Reads as:** ${safe(current.reading.summary)}`,
    ];
    if (before) {
      lines.push(`**Before:** ${code(change.previous.code)} ${safe(before.reading.summary)}`);
      const compared = await compareRegexes(
        change.previous.code,
        change.code,
        { left: change.previous.flavor, right: flavor },
        runJob,
      );
      const found = (match) => (match ? code(quoteText(match.value)) : "nothing");
      for (const { text, left, right } of compared.differences.slice(0, 3))
        lines.push(
          `**On ${code(quoteText(text))}:** found ${found(left)} before, finds ${found(right)} now`,
        );
      if (!compared.differences.length) lines.push(safe(compared.messages[0]));
    }
    const shown = await examples(current);
    if (shown?.matched.length) lines.push(`**Matches:** ${exampleList(shown.matched)}`);
    if (shown?.missed.length) lines.push(`**Does not match:** ${exampleList(shown.missed)}`);
    for (const { code: about, message } of current.reading.notes)
      if (about !== "translated" && about !== "untestable")
        lines.push(`**${safe(labelOf(flavor))}:** ${safe(message)}`);
    const speed = await checkSpeed(change.code, { flavor }, runJob);
    if (speed.status === "slow") {
      const [first, text, ...rest] = speedLines(speed).map((line) => line.trim());
      const fix = speed.fix && rest.pop();
      lines.push(`**${safe(first)}** ${code(text)}`, safe(rest.join(" ")));
      if (fix) lines.push(`**Faster:** ${code(fix)}`);
    }
    rendered.push(lines.join("  \n"));
  }
  if (!rendered.length) return "";
  const heading = rendered.length === 1 ? "1 changed regex" : `${rendered.length} changed regexes`;
  const footer = [
    `Examples ran in Node.js. Regexes from other engines ran as an equivalent JavaScript pattern. Commit ${code(commit.slice(0, 12))}.`,
    ...(changes.length > REPORT_LIMIT ? [`Showing up to ${REPORT_LIMIT} changed regexes.`] : []),
  ].join(" ");
  return `${REVIEW_MARKER}\n### ${heading}\n\n${rendered.join("\n\n---\n\n")}\n\n${footer}\n`;
}
