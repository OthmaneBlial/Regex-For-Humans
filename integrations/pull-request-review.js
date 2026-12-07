import { checkExamples } from "../bin/check-examples.js";
import { escapeControls, quoteText } from "../src/display.js";
import { reviewExamples } from "../web/review-examples.js";
import { inspectLiteral, regexLiterals } from "./javascript-regex.js";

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
  const oldPatterns = regexLiterals(previousPath, diff.before);
  const newPatterns = regexLiterals(path, after);
  return diff.groups.flatMap(({ removed, added }) => {
    let previous = oldPatterns.filter(({ line }) => removed.has(line));
    const changes = newPatterns
      .filter(({ line }) => added.has(line))
      .filter(({ literal }) => {
        const same = previous.findIndex((item) => item.literal === literal);
        if (same === -1) return true;
        previous = previous.filter((_, index) => index !== same);
        return false;
      });
    return changes.map((item) => ({
      ...item,
      path,
      previous: changes.length === 1 && previous.length === 1 ? previous[0].literal : undefined,
    }));
  });
}

function samplesFor(...readings) {
  const values = readings.flatMap((item) =>
    item?.editable ? reviewExamples(item.editable.rules, []).map(({ text }) => text) : [],
  );
  return [
    ...new Set([
      ...values,
      ...values.flatMap((sample) => [sample.toLowerCase(), sample.toUpperCase()]),
      "",
      "a",
      "A",
      "0",
    ]),
  ]
    .filter((sample) => sample.length <= 72)
    .slice(0, 24);
}

async function check(regex, samples) {
  try {
    return await checkExamples(regex.source, regex.flags, samples);
  } catch {
    return null;
  }
}

const safe = (value) =>
  escapeControls(String(value)).replace(
    /[&<>"'[\]()`*_|!@#\\]/gu,
    (ch) => `&#${ch.charCodeAt(0)};`,
  );
const code = (value) => `<code>${safe(value)}</code>`;
const exampleList = (values) => values.map((value) => code(quoteText(value))).join(" · ");

export async function renderReview(files, commit) {
  const changes = files.flatMap(changedRegexes);
  const rendered = [];
  for (const change of changes.slice(0, REPORT_LIMIT)) {
    const current = inspectLiteral(change.literal);
    if (!current) continue;
    const before = change.previous && inspectLiteral(change.previous);
    const samples = samplesFor(current, before);
    const result = await check(current.regex, samples);
    const prior = before && result && (await check(before.regex, samples));
    const heading = `${code(`${change.path}:${change.line}`)} ${code(change.literal)}`;
    const lines = [heading, "", `**Reads as:** ${safe(current.reading.summary)}`];
    if (before)
      lines.push(`**Previous:** ${code(change.previous)} ${safe(before.reading.summary)}`);
    if (result) {
      const accepted = samples.filter((_, index) => result[index] !== null).slice(0, 2);
      const rejected = samples.filter((_, index) => result[index] === null).slice(0, 2);
      if (accepted.length) lines.push(`**Matches:** ${exampleList(accepted)}`);
      if (rejected.length) lines.push(`**Rejects:** ${exampleList(rejected)}`);
      if (prior) {
        const gained = samples
          .filter((_, index) => result[index] !== null && prior[index] === null)
          .slice(0, 2);
        const lost = samples
          .filter((_, index) => result[index] === null && prior[index] !== null)
          .slice(0, 2);
        if (gained.length) lines.push(`**Now matches:** ${exampleList(gained)}`);
        if (lost.length) lines.push(`**Previously matched:** ${exampleList(lost)}`);
      }
    } else lines.push("Example tests stopped within their deadline.");
    const warning = current.findings.find(({ severity }) => severity === "warning");
    if (warning) lines.push(`**Review:** ${safe(warning.message)}`);
    rendered.push(lines.join("  \n"));
  }
  if (!rendered.length) return "";
  const heading = rendered.length === 1 ? "1 changed regex" : `${rendered.length} changed regexes`;
  const footer = [
    `Examples ran with the original JavaScript flags, starting at index zero. Commit ${code(commit.slice(0, 12))}.`,
    ...(changes.length > REPORT_LIMIT ? [`Showing up to ${REPORT_LIMIT} changed literals.`] : []),
  ].join(" ");
  return `${REVIEW_MARKER}\n### ${heading}\n\n${rendered.join("\n\n---\n\n")}\n\n${footer}\n`;
}
