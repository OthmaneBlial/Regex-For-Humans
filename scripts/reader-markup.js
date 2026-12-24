// The live reader as static HTML, filled with a real reading, so the answer is there before any script runs.
import { runJob } from "../bin/run-job.js";
import { escapeControls } from "../src/display.js";
import { PROFILES } from "../src/flavors.js";
import { open } from "../src/read.js";
import { checkSpeed, compareRegexes, exampleTexts, runnable } from "../src/speed.js";
import { probeOf } from "../src/trace.js";
import { mend } from "../src/traps.js";
import { paintKeys, patternStretches, sentenceStretches, textStretches } from "../web/paint.js";

/** @param {string} flavor */
export const labelOf = (flavor) =>
  flavor === "javascript" ? "JavaScript" : PROFILES[flavor].label;

export const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"]/gu,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch],
  );

export const paintHtml = (stretches) =>
  stretches
    .map(({ text, color, part, trap }) =>
      color
        ? `<span data-c="${color}"${part === undefined ? "" : ` data-p="${part}"`}${trap ? " data-trap" : ""}>${escapeHtml(text)}</span>`
        : escapeHtml(text),
    )
    .join("");

/** The regex and its sentence, painted: for lists of examples. */
export function readingHtml(input, options = {}) {
  const { reading } = open(input, options);
  const { source, offset, flags, form } = reading;
  const pattern = paintHtml(patternStretches(reading));
  return {
    reading,
    pattern:
      form === "literal"
        ? `/${pattern}/${flags}`
        : `${escapeHtml(input.slice(0, offset))}${pattern}${escapeHtml(input.slice(offset + source.length))}`,
    sentence: paintHtml(sentenceStretches(reading)),
  };
}

const field = (text, painted, textarea, whole = false) => {
  const lines = text.split("\n");
  const longest = Math.max(1, ...lines.map((line) => [...line].length));
  const single = lines.length === 1 && longest <= 36;
  return `<div class="field" data-lines="${single ? "1" : "many"}"${single && whole ? " data-whole" : ""} style="--n:${longest}"><pre class="paint" aria-hidden="true" dir="ltr">${painted}&#8203;</pre>${textarea}</div>`;
};
const typing =
  'spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" dir="ltr" rows="1"';

/** @param {{input: string, sample: string, flavor?: string, id?: string, label?: string, sampleLabel?: string, end?: string}} options */
export async function readerMarkup({
  input,
  sample,
  flavor,
  id = "regex",
  label = "Your regex",
  sampleLabel = "Try a text",
  end = '<button type="button" class="button quiet copy-link" disabled>Copy link</button><a class="button quiet open-workshop" href="~/workshop/">Open in the workshop</a>',
}) {
  const opened = open(input, flavor ? { flavor } : {});
  const { reading, tree } = opened;
  const { source, offset, summary } = reading;
  const { messages } = await runJob({
    kind: "trace",
    pattern: runnable(reading),
    text: sample,
    probe: probeOf(tree),
    flags: tree.flags,
  });
  const [found] = messages;
  const painted = `${escapeHtml(input.slice(0, offset))}${paintHtml(patternStretches(reading))}${escapeHtml(input.slice(offset + source.length))}`;
  const keys = paintKeys(reading);
  const mended = mend(reading);
  const sides = { left: reading.flavor, right: reading.flavor };
  const wrong =
    mended &&
    (await compareRegexes(source, mended, sides, runJob)).differences.find(
      ({ left, right, text }) => left && !right && text,
    );
  const examples = await exampleTexts(opened, runJob, 3);
  const speed = await checkSpeed(input, flavor ? { flavor } : {}, runJob);
  const chip = (text) =>
    `<button class="chip" type="button"><code dir="ltr">${escapeHtml(escapeControls(text.replaceAll(" ", "\u00a0")))}</code></button>`;
  const notes = [...new Map(reading.notes.map((note) => [note.message, note])).values()].map(
    ({ code, message, start }, index, all) => {
      const trap = start !== undefined;
      const last = trap && !all.slice(index + 1).some((note) => note.start !== undefined);
      return `<li data-note="${code}"${trap ? ' class="trap"' : ""}><p>${escapeHtml(message)}</p>${
        trap && index === 0 && wrong
          ? `<p class="proof">It lets this in ${chip(wrong.text)}</p>`
          : ""
      }${last && mended ? '<button class="action" type="button">Fix the regex</button>' : ""}</li>`;
    },
  );
  if (speed.status === "slow" && speed.build) {
    const { prefix, repeat, count, suffix } = speed.build;
    const recipe = [
      prefix && JSON.stringify(prefix),
      `${JSON.stringify(repeat)} × ${count.toLocaleString("en")}`,
      suffix && JSON.stringify(suffix),
    ];
    const [first, ...rest] = speed.messages;
    notes.push(
      `<li class="trap slow" data-note="speed-slow"><p>${escapeHtml(first)}</p><code class="attack" dir="ltr">${escapeHtml(recipe.filter(Boolean).join(" + "))}</code>${rest.map((message) => `<p>${escapeHtml(message)}</p>`).join("")}${speed.fix ? `<code class="faster" dir="ltr">${escapeHtml(speed.fix.input ?? speed.fix.source)}</code>` : ""}</li>`,
    );
  } else
    notes.push(
      `<li class="quiet" data-note="speed-${speed.status}"><p>${escapeHtml(speed.messages[0])}</p></li>`,
    );
  const full = found.matches[0]?.[0] === 0 && found.matches[0]?.[1] === sample.length;
  const size = summary.length < 130 ? "l" : summary.length < 260 ? "m" : "s";
  const row = (name, texts) =>
    texts.length ? `<p><span>${name}</span>${texts.map(chip).join("")}</p>` : "";
  return `<section class="reader" data-follow="" aria-label="Regex reader">
      <div class="reader-regex">
        <label class="reader-label" for="${id}">${escapeHtml(label)}</label>
        ${field(input, painted, `<textarea id="${id}" ${typing} disabled>${escapeHtml(input)}</textarea>`, input === source)}
      </div>
      <div class="reader-bar">
        <label>Written for <select class="reader-flavor" disabled><option value="auto">Detect automatically</option>${flavor ? `<option value="${flavor}" selected>${labelOf(flavor)}</option>` : ""}</select></label>
        <span class="reader-detected"></span>
        <span class="end">${end}</span>
      </div>
      <div class="reader-answer">
        <p class="sentence" data-size="${size}" role="status">${paintHtml(sentenceStretches(reading))}</p>
        <ul class="reader-notes" aria-label="What to look at">${notes.join("")}</ul>
      </div>
      <div class="reader-text">
        <label class="reader-label" for="${id}-text">${escapeHtml(sampleLabel)}</label>
        ${field(sample, paintHtml(textStretches(sample, found, reading)), `<textarea id="${id}-text" ${typing} disabled>${escapeHtml(sample)}</textarea>`)}
        <p class="verdict" role="status"${full ? ' data-state="yes"' : ""}>${full ? "The whole text matches" : ""}</p>
        <div class="reader-tries">${examples ? row("Takes", examples.matched) + row("Refuses", examples.missed) : ""}</div>
      </div>
      <details class="reader-detail" open>
        <summary>Part by part</summary>
        <ol class="reader-parts">${reading.fragments
          .map(
            ({ source: part, meaning, depth }, index) =>
              `<li${depth ? ` style="--depth:${depth}"` : ""}><code dir="ltr"><span data-c="${keys[index]}" data-p="${index}">${escapeHtml(escapeControls(part))}</span></code><span>${escapeHtml(meaning)}</span></li>`,
          )
          .join("")}</ol>
      </details>
    </section>`;
}
