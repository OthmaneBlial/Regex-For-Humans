import { escapeControls, quoteText } from "../src/display.js";
import { PROFILES } from "../src/flavors.js";
import { FLAVORS, open } from "../src/read.js";
import { checkSpeed, compareRegexes, exampleTexts, runnable } from "../src/speed.js";
import { probeOf } from "../src/trace.js";
import { mend } from "../src/traps.js";
import { paintKeys, patternStretches, sentenceStretches, textStretches } from "./paint.js";
import { createRunner } from "./run-job.js";

/** @typedef {import('./paint.js').Stretch} Stretch */
/** @typedef {(english: string, values?: Record<string, string|number>) => string} Say */
/** @typedef {ReturnType<typeof open>} Opened */

/** Past this length a line is wrapped instead of shrunk. */
const ONE_LINE = 36;
const LONG = 20_000;

export const labelOf = (/** @type {string} */ flavor) =>
  flavor === "javascript" ? "JavaScript" : PROFILES[flavor].label;

/** @type {Say} */
const plain = (text, values = {}) =>
  text.replace(/\{(\w+)\}/gu, (_, key) => String(values[key] ?? ""));

/** @param {string} tag @param {string} [text] @param {string} [className] */
function make(tag, text = "", className = "") {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

/** @param {Stretch[]} stretches @param {boolean} [visible] Show control characters as escapes */
function paint(stretches, visible = false) {
  const nodes = document.createDocumentFragment();
  for (const { text, color, part, trap } of stretches) {
    const shown = visible ? escapeControls(text) : text;
    if (!color) {
      nodes.append(shown);
      continue;
    }
    const node = make("span", shown);
    node.dataset.c = color;
    if (part !== undefined) node.dataset.p = String(part);
    if (trap) node.dataset.trap = "";
    nodes.append(node);
  }
  return nodes;
}

/** Bring a reader section to life: it reads the regex, colors it, tries a text and looks for traps.
 * @param {HTMLElement} root
 * @param {{say?: Say, language?: string, isRegex?: (text: string) => boolean, onRead?: (opened: Opened|null, input: string) => void}} [options]
 */
export function mountReader(root, options = {}) {
  const say = options.say ?? plain;
  /** @template {Element} T @param {string} selector @param {new () => T} type @returns {T} */
  const find = (selector, type) => {
    const node = root.querySelector(selector);
    if (!(node instanceof type)) throw new Error(`The reader has no ${selector}.`);
    return node;
  };
  const input = find(".reader-regex textarea", HTMLTextAreaElement);
  const inputPaint = find(".reader-regex .paint", HTMLElement);
  const sample = find(".reader-text textarea", HTMLTextAreaElement);
  const samplePaint = find(".reader-text .paint", HTMLElement);
  const sentence = find(".sentence", HTMLElement);
  const notes = find(".reader-notes", HTMLElement);
  const parts = find(".reader-parts", HTMLElement);
  const verdict = find(".verdict", HTMLElement);
  const tries = find(".reader-tries", HTMLElement);
  const flavor = find(".reader-flavor", HTMLSelectElement);
  const detected = find(".reader-detected", HTMLElement);
  const trace = createRunner();
  const examine = createRunner();
  let language = options.language ?? "en";
  /** @type {Opened|null} */
  let opened = null;
  let round = 0;
  let timer = 0;

  const chosen = () =>
    /** @type {import('../index.d.ts').ReadOptions} */ ({
      language,
      ...(flavor.value !== "auto" && { flavor: flavor.value }),
    });

  /** One line of any length up to a point fits the width; the page sets the size from the count. @param {HTMLElement} field @param {string} text */
  const fit = (field, text) => {
    // A very long paste stays plain text: painting it would block the page.
    field.toggleAttribute("data-plain", text.length > LONG);
    if (text.length > LONG) {
      field.dataset.lines = "many";
      field.style.setProperty("--n", String(ONE_LINE));
      return;
    }
    const lines = text.split("\n");
    const longest = Math.max(1, ...lines.map((line) => [...line].length));
    field.style.setProperty("--n", String(longest));
    const width = field.clientWidth;
    const single = lines.length === 1 && (longest <= ONE_LINE || width / longest > 13);
    field.dataset.lines = single ? "1" : "many";
  };

  /** Follow one part through the pattern, the sentence and the text. @param {string|undefined} color */
  const follow = (color) => {
    if (root.dataset.follow === (color ?? "")) return;
    root.dataset.follow = color ?? "";
    for (const node of root.querySelectorAll("[data-c]"))
      node.toggleAttribute("data-on", color !== undefined && node.getAttribute("data-c") === color);
  };
  root.addEventListener("pointermove", (event) => {
    const under = document
      .elementsFromPoint(event.clientX, event.clientY)
      .find((node) => node instanceof HTMLElement && node.dataset.c && root.contains(node));
    follow(under instanceof HTMLElement ? under.dataset.c : undefined);
  });
  root.addEventListener("pointerleave", () => follow(undefined));

  /** @param {string} text */
  const useText = (text) => {
    sample.value = text;
    tryText();
  };
  /** @param {string} text */
  const useRegex = (text) => {
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  /** @param {string} label @param {() => void} act @param {string} [className] */
  const button = (label, act, className = "chip") => {
    const node = make("button", label, className);
    node.setAttribute("type", "button");
    node.addEventListener("click", act);
    return node;
  };

  /** Where the pattern sits in what was pasted, or null when the code escapes it. */
  const place = () => {
    if (!opened) return null;
    const { source, offset } = opened.reading;
    return input.value.startsWith(source, offset) ? offset : null;
  };

  /** @param {string} source The new pattern */
  const replacePattern = (source) => {
    const at = place();
    const old = opened?.reading.source ?? "";
    useRegex(
      at === null ? source : input.value.slice(0, at) + source + input.value.slice(at + old.length),
    );
  };

  const renderPattern = () => {
    const field = find(".reader-regex .field", HTMLElement);
    fit(field, input.value);
    const at = place();
    // Anchors reach the edges of the page only when nothing stands around the pattern.
    field.toggleAttribute(
      "data-whole",
      field.dataset.lines === "1" && input.value === opened?.reading.source,
    );
    if (!opened || at === null || input.value.length > LONG) {
      inputPaint.replaceChildren(input.value.length > LONG ? "" : input.value, "\u200b");
      return;
    }
    const { source } = opened.reading;
    inputPaint.replaceChildren(
      input.value.slice(0, at),
      paint(patternStretches(opened.reading)),
      input.value.slice(at + source.length),
      "\u200b",
    );
  };

  /** @param {Opened} current */
  const renderAnswer = ({ reading }) => {
    sentence.replaceChildren(paint(sentenceStretches(reading)));
    sentence.dataset.size =
      reading.summary.length < 130 ? "l" : reading.summary.length < 260 ? "m" : "s";
    delete sentence.dataset.state;
    const keys = paintKeys(reading);
    parts.replaceChildren(
      ...reading.fragments.map(({ source, meaning, depth }, part) => {
        const row = make("li");
        row.style.setProperty("--depth", String(Math.min(depth, 6)));
        const code = make("code");
        code.dir = "ltr";
        code.append(paint([{ text: source, color: keys[part], part }], true));
        row.append(code, make("span", meaning));
        return row;
      }),
    );
    detected.textContent =
      reading.detected === "chosen"
        ? ""
        : reading.detected === "default" && reading.candidates.length > 1
          ? say("Works in {engines}", { engines: reading.candidates.map(labelOf).join(", ") })
          : say("Detected: {engine}", { engine: labelOf(reading.flavor) });
    const auto = flavor.options[0];
    if (auto) auto.textContent = say("Detect automatically");

    /** @type {Map<string, HTMLElement>} */
    const shown = new Map();
    for (const { code, message, start } of reading.notes) {
      if (shown.has(message)) continue;
      const row = make("li", "", start === undefined ? "" : "trap");
      row.dataset.note = code;
      row.append(make("p", message));
      shown.set(message, row);
    }
    notes.replaceChildren(...shown.values());
    const mended = mend(reading);
    if (mended) {
      const row = [...shown.values()].findLast((node) => node.className === "trap");
      row?.append(button(say("Fix the regex"), () => replacePattern(mended), "action"));
    }
  };

  /** Texts it takes, texts it refuses, what the mistake lets in, and a text that makes it hang. @param {Opened} current @param {number} turn */
  const lookFurther = async (current, turn) => {
    const { reading } = current;
    const examples = await exampleTexts(current, examine, 3);
    if (turn !== round) return;
    tries.replaceChildren();
    if (examples)
      for (const [label, texts] of /** @type {const} */ ([
        ["Takes", examples.matched],
        ["Refuses", examples.missed],
      ])) {
        if (!texts.length) continue;
        const row = make("p");
        row.append(make("span", say(label)));
        for (const text of texts) {
          const chip = button("", () => useText(text));
          const code = make("code", escapeControls(text.replaceAll(" ", "\u00a0")));
          code.dir = "ltr";
          chip.append(code);
          row.append(chip);
        }
        tries.append(row);
      }
    const mended = mend(reading);
    if (mended) {
      const sides = { left: reading.flavor, right: reading.flavor, language };
      const { differences } = await compareRegexes(
        reading.source,
        mended,
        /** @type {any} */ (sides),
        examine,
      );
      if (turn !== round) return;
      const wrong = differences.find(({ left, right, text }) => left && !right && text);
      if (wrong) {
        const row = notes.querySelector(".trap");
        const proof = button("", () => useText(wrong.text));
        const code = make("code", escapeControls(wrong.text));
        code.dir = "ltr";
        proof.append(code);
        const line = make("p", `${say("It lets this in")} `, "proof");
        line.append(proof);
        row?.querySelector("p")?.after(line);
      }
    }
    const speed = await checkSpeed(input.value, chosen(), examine);
    if (turn !== round) return;
    const row = make("li", "", speed.status === "slow" ? "trap slow" : "quiet");
    row.dataset.note = `speed-${speed.status}`;
    if (speed.status === "slow" && speed.build) {
      const { prefix, repeat, count, suffix } = speed.build;
      const recipe = make("code", "", "attack");
      recipe.dir = "ltr";
      recipe.textContent = [
        prefix && JSON.stringify(prefix),
        `${JSON.stringify(repeat)} × ${count.toLocaleString(language)}`,
        suffix && JSON.stringify(suffix),
      ]
        .filter(Boolean)
        .join(" + ");
      const [first, ...rest] = speed.messages;
      row.append(make("p", first), recipe, ...rest.map((message) => make("p", message)));
      const { fix } = speed;
      if (fix) {
        const code = make("code", fix.input ?? fix.source, "faster");
        code.dir = "ltr";
        const use = () => (fix.input ? useRegex(fix.input) : replacePattern(fix.source));
        row.append(code, button(say("Use the faster regex"), use, "action"));
      }
    } else row.append(make("p", speed.messages[0]));
    notes.append(row);
  };

  const readInput = () => {
    window.clearTimeout(timer);
    const turn = ++round;
    const text = input.value;
    root.dataset.empty = String(!text.trim());
    if (text.trim() && (options.isRegex?.(text) ?? true)) {
      try {
        opened = open(text, chosen());
        renderAnswer(opened);
      } catch (error) {
        opened = null;
        sentence.textContent = error instanceof Error ? error.message : String(error);
        sentence.dataset.state = "error";
        sentence.dataset.size = "m";
      }
    } else {
      opened = null;
      sentence.textContent = "";
      delete sentence.dataset.state;
    }
    input.setAttribute("aria-invalid", String(sentence.dataset.state === "error"));
    if (!opened) {
      parts.replaceChildren();
      notes.replaceChildren();
      tries.replaceChildren();
      detected.textContent = "";
    }
    const accepted = opened?.reading.candidates ?? [];
    for (const option of flavor.options)
      if (FLAVORS.some((name) => name === option.value))
        option.textContent =
          labelOf(option.value) +
          (opened && !accepted.includes(/** @type {any} */ (option.value)) ? " ✕" : "");
    renderPattern();
    tryText();
    options.onRead?.(opened, text);
    const current = opened;
    // A slow regex can keep a core busy, so wait until the typing stops.
    if (current)
      timer = window.setTimeout(() => {
        lookFurther(current, turn).catch(() => {});
      }, 350);
  };

  async function tryText() {
    const text = sample.value;
    const current = opened;
    fit(find(".reader-text .field", HTMLElement), text);
    samplePaint.replaceChildren(text.length > LONG ? "" : text, "\u200b");
    delete verdict.dataset.state;
    if (!current || !text) {
      verdict.textContent = "";
      return;
    }
    const pattern = runnable(current.reading);
    if (!pattern) {
      verdict.textContent = current.reading.notes.at(-1)?.message ?? "";
      return;
    }
    const probe = probeOf(current.tree);
    const { messages, end } = await trace({
      kind: "trace",
      pattern,
      text,
      probe,
      flags: current.tree.flags,
    });
    if (current !== opened || text !== sample.value) return;
    if (end !== "done") {
      if (end === "stuck") {
        verdict.dataset.state = "slow";
        verdict.textContent = say("Still running after one second on this text. It was stopped.");
      }
      return;
    }
    /** @type {import('../src/race.js').Trace} */
    const found = messages[0];
    if (text.length <= LONG)
      samplePaint.replaceChildren(paint(textStretches(text, found, current.reading)), "\u200b");
    const [first] = found.matches;
    verdict.dataset.state = first ? "yes" : "no";
    if (!first) {
      const part =
        found.stop &&
        current.reading.fragments.findLast(({ start }) => start <= Number(found.stop?.part));
      const at = found.stop?.at ?? 0;
      const point = text.codePointAt(at);
      const met = point === undefined ? "" : escapeControls(String.fromCodePoint(point));
      const rest = found.stop?.rest;
      const needs = rest ? quoteText(met ? [...rest][0] : rest) : (part?.meaning ?? "");
      verdict.textContent = !part
        ? say("No match")
        : met
          ? say("No match. At character {at} it needs {part}, and finds “{met}”.", {
              at: at + 1,
              part: needs,
              met,
            })
          : say("No match. The text stops where it needs {part}.", { part: needs });
    } else if (found.matches.length > 1)
      verdict.textContent = say("{count} matches", {
        count: `${found.matches.length}${found.matches.length === 100 ? "+" : ""}`,
      });
    else if (first[1] - first[0] === text.length)
      verdict.textContent = say("The whole text matches");
    else
      verdict.textContent =
        first[1] > first[0]
          ? say("Matches inside the text, at character {at}", { at: first[0] + 1 })
          : say("Matches an empty place, at character {at}", { at: first[0] + 1 });
  }

  for (const name of FLAVORS) {
    if ([...flavor.options].some(({ value }) => value === name)) continue;
    const option = make("option", labelOf(name));
    if (option instanceof HTMLOptionElement) option.value = name;
    flavor.append(option);
  }
  input.addEventListener("input", readInput);
  flavor.addEventListener("change", readInput);
  sample.addEventListener("input", tryText);
  // On the next frame: the new letter size changes the very height being observed.
  new ResizeObserver(() =>
    requestAnimationFrame(() => {
      fit(find(".reader-regex .field", HTMLElement), input.value);
      fit(find(".reader-text .field", HTMLElement), sample.value);
    }),
  ).observe(root);
  for (const control of [input, sample, flavor]) control.disabled = false;
  readInput();

  return {
    /** @param {string} regex @param {string} [text] @param {string} [engine] */
    show(regex, text, engine = "auto") {
      input.value = regex;
      if (text !== undefined) sample.value = text;
      flavor.value = engine;
      readInput();
    },
    /** @param {string} next */
    speak(next) {
      language = next;
      readInput();
    },
    get opened() {
      return opened;
    },
    input,
    sample,
  };
}
