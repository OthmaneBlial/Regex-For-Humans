const assetSearch = new URL(import.meta.url).search;

const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");

function updateThemeButton(theme) {
  if (!themeToggle) return;
  const next = theme === "dark" ? "light" : "dark";
  themeToggle.setAttribute("aria-label", `Switch to ${next} theme`);
  themeToggle.setAttribute("title", `Switch to ${next} theme`);
  themeToggle.setAttribute("aria-pressed", String(theme === "light"));
}

updateThemeButton(root.dataset.theme === "light" ? "light" : "dark");
themeToggle?.addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  try {
    localStorage.setItem("regex-for-humans-theme", next);
  } catch {
    // Storage can be unavailable in privacy mode.
  }
  updateThemeButton(next);
});

const header = document.querySelector(".site-header");
function syncHeaderScroll() {
  header?.classList.toggle("scrolled", window.scrollY > 8);
}
window.addEventListener("scroll", syncHeaderScroll, { passive: true });
syncHeaderScroll();

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let statusResetTimer;
let copySequence = 0;
const copyStatus = document.getElementById("copy-status");
const copyControls = [...document.querySelectorAll("[data-copy]")].map((button) => {
  const glyph = button.querySelector(".copy-glyph");
  return {
    button,
    glyph,
    label: glyph ? glyph.textContent : button.textContent,
    resetTimer: undefined,
  };
});

function showToast(text) {
  if (!copyStatus) return;
  copyStatus.textContent = text;
  copyStatus.classList.add("show");
  window.clearTimeout(statusResetTimer);
  statusResetTimer = window.setTimeout(() => {
    copyStatus.classList.remove("show");
    copyStatus.textContent = "";
  }, 1800);
}

function setCopyLabel(control, text) {
  if (control.glyph) control.glyph.textContent = text;
  else control.button.textContent = text;
}

function resetCopyButtons() {
  copySequence += 1;
  for (const control of copyControls) {
    window.clearTimeout(control.resetTimer);
    setCopyLabel(control, control.label);
  }
}

for (const control of copyControls) {
  const { button, glyph, label } = control;
  button.addEventListener("click", async () => {
    const source = document.getElementById(button.dataset.copySource ?? button.dataset.copy ?? "");
    if (!source) return;
    const raw =
      source instanceof HTMLTextAreaElement || source instanceof HTMLInputElement
        ? source.value
        : source.textContent;
    const value = (raw ?? "").trim();
    const request = ++copySequence;
    const focused = document.activeElement;
    window.clearTimeout(control.resetTimer);
    setCopyLabel(control, label);
    let requestTimer;
    try {
      await Promise.race([
        navigator.clipboard.writeText(value),
        new Promise((_, reject) => {
          requestTimer = window.setTimeout(
            () => reject(new Error("Clipboard request timed out")),
            1000,
          );
        }),
      ]);
      if (request !== copySequence) return;
      const what = glyph ? "Install command" : label.replace(/^Copy\s*/u, "").trim() || "Text";
      showToast(`${what} copied`);
      setCopyLabel(control, glyph ? "✓" : "Copied ✓");
      control.resetTimer = window.setTimeout(() => {
        setCopyLabel(control, label);
      }, 1800);
    } catch {
      if (request !== copySequence) return;
      if (source instanceof HTMLTextAreaElement || source instanceof HTMLInputElement) {
        source.hidden = false;
        source.select();
        showToast("Clipboard unavailable — text selected to copy");
      } else {
        const selection = window.getSelection();
        if (selection && document.activeElement === focused) {
          selection.selectAllChildren(source);
          showToast("Clipboard unavailable — text selected to copy");
        } else {
          showToast("Clipboard unavailable — select text to copy");
        }
      }
    } finally {
      window.clearTimeout(requestTimer);
    }
  });
  button.disabled = false;
}

// Playground & Live Export
const rulesTextarea = /** @type {HTMLTextAreaElement | null} */ (
  document.getElementById("pg-rules")
);
const rulesPaint = document.getElementById("pg-rules-paint");
const ruleCountEl = document.getElementById("pg-rule-count");
const pgError = document.getElementById("pg-error");
const modeWriteBtn = document.getElementById("mode-write");
const modeReadBtn = document.getElementById("mode-read");
const pgBody = document.getElementById("pg-body");
const playground = document.getElementById("playground");
const pgReadBox = document.getElementById("pg-read");
const regexInput = /** @type {HTMLInputElement | null} */ (
  document.getElementById("pg-regex-input")
);
const readStatus = document.getElementById("pg-read-status");
const readingLink = document.getElementById("pg-reading-link");
const copyReading = document.getElementById("pg-copy-reading");
const regexContainer = document.getElementById("pg-regex");
const regexTextEl = document.getElementById("pg-regex-text");
const regexCopy = document.querySelector('[data-copy="pg-regex-text"]');
const regexCopyInput = document.getElementById("pg-regex-copy-input");
const regexCopyHint = document.getElementById("pg-regex-copy-hint");
const dotSuggestion = document.getElementById("pg-dot-suggestion");
const literalDot = document.getElementById("pg-literal-dot");
const flagsLabelEl = document.getElementById("pg-flags-label");
const fragmentsList = document.getElementById("pg-fragments");
const textTextarea = /** @type {HTMLTextAreaElement | null} */ (document.getElementById("pg-text"));
const textPaint = document.getElementById("pg-text-paint");
const verdictEl = document.getElementById("pg-verdict");
const traceEl = document.getElementById("pg-trace");
const samplesEl = document.getElementById("pg-samples");
const openWorkshopLink = /** @type {HTMLAnchorElement | null} */ (
  document.getElementById("pg-open")
);
const exampleButtons = [...document.querySelectorAll("[data-example]")];

const exportTabs = [...document.querySelectorAll("#export-tabs [data-target]")];
const exportOutput = document.getElementById("export-output");
const exportEngineEl = document.getElementById("export-engine");
const exportCodeEl = document.getElementById("export-code");
const exportPreEl = exportCodeEl?.closest("pre");
const exportNotesEl = document.getElementById("export-notes");

const startingExample = "price-pattern";
const priceSource = String.raw`^\d+.\d{2}$`;
const FALLBACK_SAMPLES = {
  "price-pattern": {
    positive: ["12x34", "12.34"],
    negative: ["12.3"],
    rules: "start\none or more digits\nany character\n2 digits\nend",
  },
  "hex-color": {
    positive: ["#ff6b6b", "#000000"],
    negative: ["#123", "#GGGGGG"],
    rules: 'start "#"\n6 hex digits\nend',
  },
};

const structuralEdges = new Set(["start", "end", "branch"]);
const bracketKinds = new Set(["group", "alternation", "assertion"]);
const opens = (segment) => segment.edge === "start" && bracketKinds.has(segment.kind);
const closes = (segment) => segment.edge === "end" && bracketKinds.has(segment.kind);

function colorSegments(segments) {
  let cursor = 0;
  return segments.map((segment) => {
    if (segment.kind === "anchor" || segment.kind === "boundary") return "a";
    if (bracketKinds.has(segment.kind) && structuralEdges.has(segment.edge)) return "s";
    const color = String((cursor % 8) + 1);
    cursor += 1;
    return color;
  });
}

function makeMark(text, color, segmentIndex, extraClass = "") {
  const span = document.createElement("span");
  span.className = extraClass ? `mark ${extraClass}` : "mark";
  span.dataset.c = color;
  if (segmentIndex !== null && segmentIndex !== undefined) {
    span.dataset.seg = String(segmentIndex);
  }
  span.textContent = text;
  return span;
}

function syncScroll(textarea, paint) {
  if (!textarea || !paint) return;
  paint.scrollTop = textarea.scrollTop;
  paint.scrollLeft = textarea.scrollLeft;
}

function syncScrollFocus(element) {
  if (!element) return;
  if (element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth) {
    element.tabIndex = 0;
  } else {
    element.removeAttribute("tabindex");
  }
}

rulesTextarea?.addEventListener("scroll", () => syncScroll(rulesTextarea, rulesPaint));
textTextarea?.addEventListener("scroll", () => syncScroll(textTextarea, textPaint));

if (verdictEl) verdictEl.textContent = "Loading…";

try {
  // Load everything at once: a chain of awaits left the first screen empty for seconds.
  const load = (path) => import(`./workshop/${path}${assetSearch}`);
  const loadRecipes = async () => {
    const recipeUrl = new URL("./workshop/test/fixtures/product-scenarios.json", import.meta.url);
    recipeUrl.search = assetSearch;
    try {
      const response = await fetch(recipeUrl);
      const parsed = response.ok ? await response.json() : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return []; // Keep built-in fallback samples if recipe JSON fails to load.
    }
  };
  const [
    { compile, explain, regexToRules, exportRegex },
    { parseRegexClipboard, PYTHON_IMPORT_NOTE, REGEX_LITERAL_INPUT_LIMIT },
    { copyPatternInForm },
    { createFixtureLink, readingFragment, readReadingLink, shareLinkLimit },
    { readExportTarget, saveExportTarget },
    { initializePatternReport },
    recipes,
  ] = await Promise.all([
    load("index.js"),
    load("src/regex-literal.js"),
    load("web/copy-pattern.js"),
    load("web/fixtures.js"),
    load("web/export-preference.js"),
    load("web/pattern-report.js"),
    loadRecipes(),
  ]);
  const showPatternReport = initializePatternReport();

  const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]));

  let mode = "write";
  let currentRules = rulesTextarea?.value ?? FALLBACK_SAMPLES[startingExample].rules;
  let currentFlags = "u";
  let currentCompiled = null;
  let originalPattern = null;
  let clipboardForm = "";
  let translationWarning;
  let alignedReading = true;
  let currentColors = [];
  let currentProbe = null;
  let cancelMatch;
  let currentExampleId = null;
  const savedExportTarget = readExportTarget();
  let activeExportTarget = exportTabs.some((tab) => tab.dataset.target === savedExportTarget)
    ? savedExportTarget
    : "python";
  let activeSegments = new Set();

  /** Build a capture probe using `d` flag indices so each regex atom reports its matched span. */
  function buildProbe(compiled) {
    const segs = compiled.segments;
    if (segs.map((segment) => segment.source).join("") !== compiled.source) return null;
    const parts = [];
    const cuts = [0];
    const atoms = new Map();
    const captures = new Map();
    let count = 0;
    let depth = 0;
    for (const [index, segment] of segs.entries()) {
      if (segment.kind === "backreference" && typeof segment.reference !== "string") return null;
      if (opens(segment)) {
        if (segment.kind === "group" && segment.capturing) captures.set(index, ++count);
        depth += 1;
        parts.push(segment.source);
      } else if (closes(segment)) {
        depth -= 1;
        parts.push(segment.source);
      } else if (
        segment.edge === "branch" ||
        segment.kind === "anchor" ||
        segment.kind === "boundary" ||
        !segment.source
      ) {
        parts.push(segment.source);
      } else {
        atoms.set(index, ++count);
        parts.push(`(${segment.source})`);
      }
      if (depth === 0) cuts.push(parts.length);
    }
    try {
      const flags = compiled.flags.replace("g", "");
      const probeFlags = flags.includes("d") ? flags : `${flags}d`;
      new RegExp(parts.join(""), probeFlags);
      return {
        parts,
        cuts,
        atoms,
        captures,
        flags: probeFlags,
        anchored: segs[0]?.source.startsWith("^"),
      };
    } catch {
      return null;
    }
  }

  function applyHighlight() {
    for (const el of document.querySelectorAll("#playground .is-active[data-seg]")) {
      el.classList.remove("is-active");
    }
    if (!activeSegments.size) return;
    for (const segIndex of activeSegments) {
      for (const el of document.querySelectorAll(`#playground [data-seg="${segIndex}"]`)) {
        el.classList.add("is-active");
      }
    }
  }

  function setActiveSegments(indices) {
    activeSegments = new Set(indices);
    applyHighlight();
  }

  function renderRulesPaint(text, compiled, error) {
    if (!rulesPaint) return;
    const lines = text.split("\n");
    const fragment = document.createDocumentFragment();
    const errorLine = error && typeof error.line === "number" ? error.line : null;

    lines.forEach((lineText, idx) => {
      const lineNum = idx + 1;
      if (idx > 0) fragment.append("\n");
      if (errorLine === lineNum) {
        const span = document.createElement("span");
        span.className = "error-line";
        span.textContent = lineText;
        fragment.append(span);
        return;
      }
      if (/^\s*#/u.test(lineText)) {
        const span = document.createElement("span");
        span.className = "comment";
        span.textContent = lineText;
        fragment.append(span);
        return;
      }
      if (!compiled) {
        fragment.append(lineText);
        return;
      }
      const lineSegments = compiled.segments
        .map((segment, segIndex) => ({ segment, segIndex }))
        .filter(
          ({ segment }) =>
            segment.line === lineNum &&
            segment.text &&
            !(segment.kind === "alternation" && segment.edge === "branch"),
        )
        .sort((a, b) => a.segment.column - b.segment.column);

      let cursor = 0;
      for (const { segment, segIndex } of lineSegments) {
        const start = Math.max(cursor, segment.column - 1);
        const end = Math.min(lineText.length, start + segment.text.length);
        if (start > cursor) fragment.append(lineText.slice(cursor, start));
        if (end > start) {
          fragment.append(
            makeMark(lineText.slice(start, end), currentColors[segIndex] ?? "1", segIndex),
          );
          cursor = end;
        }
      }
      if (cursor < lineText.length) fragment.append(lineText.slice(cursor));
    });
    if (text.endsWith("\n")) fragment.append("\n");
    rulesPaint.replaceChildren(fragment);
    syncScroll(rulesTextarea, rulesPaint);
  }

  function renderRegexAndFragments(compiled) {
    if (!regexTextEl || !fragmentsList || !regexContainer) return;
    regexContainer.classList.remove("is-error");
    const slashEls = regexContainer.querySelectorAll(".slash");
    const displayedFlags = originalPattern?.flags ?? compiled.flags;
    if (slashEls[1]) slashEls[1].textContent = `/${displayedFlags}`;
    if (flagsLabelEl) {
      const code = flagsLabelEl.querySelector("code");
      if (code) code.textContent = displayedFlags || "none";
    }

    const regexFrag = document.createDocumentFragment();
    const listFrag = document.createDocumentFragment();

    compiled.segments.forEach((segment, segIndex) => {
      const color = currentColors[segIndex] ?? "1";
      if (segment.source) {
        const mark = makeMark(segment.source, color, segIndex);
        mark.addEventListener("pointerenter", () => setActiveSegments([segIndex]));
        mark.addEventListener("pointerleave", () => setActiveSegments([]));
        regexFrag.append(mark);
      }

      if (!segment.source && !segment.explanation) return;
      const li = document.createElement("li");
      li.dataset.seg = String(segIndex);
      li.style.setProperty("--depth", String(Math.min(segment.depth ?? 0, 6)));
      li.dataset.c = color;

      const code = document.createElement("code");
      code.className = "frag-code";
      code.dataset.c = color;
      code.textContent = segment.source || segment.text;

      const desc = document.createElement("span");
      desc.className = "frag-text";
      desc.textContent = segment.explanation || segment.text;

      const took = document.createElement("span");
      took.className = "frag-took";

      li.append(code, desc, took);
      li.addEventListener("pointerenter", () => setActiveSegments([segIndex]));
      li.addEventListener("pointerleave", () => setActiveSegments([]));
      listFrag.append(li);
    });

    const displayedSource = originalPattern?.source ?? compiled.source;
    const fragmentSource = compiled.segments.map(({ source }) => source).join("");
    regexTextEl.replaceChildren(displayedSource === fragmentSource ? regexFrag : displayedSource);
    fragmentsList.replaceChildren(listFrag);
    syncScrollFocus(regexContainer);
    syncScrollFocus(fragmentsList);
  }

  function renderTextPaint(text, spans, otherMatches) {
    if (!textPaint) return;
    if (!spans.length && !otherMatches.length) {
      textPaint.textContent = text.endsWith("\n") ? `${text}\n` : text;
      syncScroll(textTextarea, textPaint);
      return;
    }
    const items = [
      ...spans.map((s) => ({ ...s, other: false })),
      ...otherMatches.map((s) => ({
        start: s[0],
        end: s[1],
        color: "s",
        segIndex: null,
        other: true,
      })),
    ].sort((a, b) => a.start - b.start || a.end - b.end);

    const frag = document.createDocumentFragment();
    let cursor = 0;
    for (const item of items) {
      if (item.start < cursor || item.end <= item.start) continue;
      if (item.start > cursor) frag.append(text.slice(cursor, item.start));
      frag.append(
        makeMark(
          text.slice(item.start, item.end),
          item.color,
          item.segIndex,
          item.other ? "match-other" : "",
        ),
      );
      cursor = item.end;
    }
    if (cursor < text.length) frag.append(text.slice(cursor));
    if (text.endsWith("\n")) frag.append("\n");
    textPaint.replaceChildren(frag);
    syncScroll(textTextarea, textPaint);
  }

  function runMatch() {
    cancelMatch?.();
    if (!textTextarea || !verdictEl || !traceEl) return;
    for (const el of document.querySelectorAll("#playground .is-stop")) {
      el.classList.remove("is-stop");
    }
    for (const el of document.querySelectorAll("#pg-fragments .frag-took")) {
      el.textContent = "";
      el.className = "frag-took";
    }

    const sample = textTextarea.value;
    if (!currentCompiled && !originalPattern) {
      verdictEl.textContent = "Fix rule error";
      verdictEl.dataset.match = "invalid";
      traceEl.textContent = "";
      renderTextPaint(sample, [], []);
      return;
    }
    if (sample.length > 2000) {
      textTextarea.setAttribute("aria-invalid", "true");
      verdictEl.textContent = "Too long";
      verdictEl.dataset.match = "invalid";
      traceEl.textContent = "Keep test text under 2,000 characters in the preview.";
      renderTextPaint(sample, [], []);
      return;
    }
    textTextarea.setAttribute("aria-invalid", "false");

    verdictEl.textContent = "Testing…";
    verdictEl.dataset.match = "pending";
    traceEl.textContent = "";
    renderTextPaint(sample, [], []);
    try {
      const url = new URL("./playground-worker.js", import.meta.url);
      url.search = assetSearch;
      const worker = new Worker(url);
      const finish = () => {
        worker.onmessage = null;
        worker.onerror = null;
        worker.terminate();
        window.clearTimeout(timer);
        cancelMatch = undefined;
      };
      const timer = window.setTimeout(() => {
        finish();
        reportMatchError("Testing stopped after 1.2 seconds.");
      }, 1200);
      // A newer test invalidates queued replies as well as terminating execution.
      cancelMatch = finish;
      worker.onerror = (error) => {
        error.preventDefault();
        finish();
        reportMatchError("The test could not run.");
      };
      worker.onmessage = ({ data }) => {
        finish();
        renderMatch(sample, data);
      };
      const { source, flags } = originalPattern ?? currentCompiled;
      const probe = currentProbe && {
        parts: currentProbe.parts,
        cuts: currentProbe.cuts,
        flags: currentProbe.flags,
        anchored: currentProbe.anchored,
      };
      worker.postMessage({ source, flags, sample, probe });
    } catch {
      cancelMatch?.();
      reportMatchError("The test could not run.");
    }
  }

  function reportMatchError(message) {
    verdictEl.textContent = "Test stopped";
    verdictEl.dataset.match = "invalid";
    traceEl.textContent = message;
  }

  function renderMatch(sample, { firstMatch, otherMatches, done, found }) {
    const matched = Boolean(firstMatch);
    verdictEl.textContent = matched ? "✓ Match" : "× No match";
    verdictEl.dataset.match = String(matched);
    updateWorkshopLink();

    if (!currentProbe) {
      traceEl.textContent =
        matched && firstMatch ? `Matched “${firstMatch[0]}” at index ${firstMatch[1]}.` : "";
      const spans =
        matched && firstMatch && firstMatch[0].length > 0
          ? [
              {
                start: firstMatch[1],
                end: firstMatch[1] + firstMatch[0].length,
                color: "1",
                segIndex: null,
              },
            ]
          : [];
      renderTextPaint(sample, spans, otherMatches);
      return;
    }

    if (!found) {
      traceEl.textContent = matched ? "" : "No part of the text matched from the start.";
      renderTextPaint(sample, [], []);
      return;
    }

    const spans = [];
    for (const [segIndex, groupIdx] of currentProbe.atoms) {
      if (segIndex >= done) continue;
      const span = found[1]?.[groupIdx];
      const li = fragmentsList?.querySelector(`li[data-seg="${segIndex}"]`);
      const tookEl = li?.querySelector(".frag-took");
      if (span) {
        const piece = sample.slice(span[0], span[1]);
        if (tookEl) {
          tookEl.textContent = piece || "(empty)";
          tookEl.className = "frag-took took";
        }
        if (span[1] > span[0]) {
          spans.push({
            start: span[0],
            end: span[1],
            color: currentColors[segIndex] ?? "1",
            segIndex,
          });
        }
      }
    }

    if (done === currentCompiled.segments.length) {
      if (matched && firstMatch) {
        const groupEntries = firstMatch[2]
          ? Object.entries(firstMatch[2]).filter(([, v]) => v !== undefined)
          : [];
        traceEl.textContent = groupEntries.length
          ? `Captured ${groupEntries.map(([k, v]) => `${k} = “${v}”`).join(", ")}.`
          : firstMatch[0]
            ? `Matched “${firstMatch[0]}” cleanly across ${spans.length} ${spans.length === 1 ? "part" : "parts"}.`
            : "Matched empty string.";
      } else {
        traceEl.textContent = "";
      }
      renderTextPaint(sample, spans, otherMatches);
      applyHighlight();
      return;
    }

    // Stopped partway on an anchored pattern
    const stopIndex = currentCompiled.segments.findIndex((_, idx) => idx >= done);
    if (stopIndex >= 0) {
      const stopSeg = currentCompiled.segments[stopIndex];
      const li = fragmentsList?.querySelector(`li[data-seg="${stopIndex}"]`);
      li?.classList.add("is-stop");
      const tookEl = li?.querySelector(".frag-took");
      if (tookEl) {
        tookEl.textContent = "stops here";
        tookEl.className = "frag-took stop";
      }
      for (const el of regexTextEl?.querySelectorAll(`[data-seg="${stopIndex}"]`) ?? []) {
        el.classList.add("is-stop");
      }
      const before = found[0] ? `matched “${found[0]}”` : "matched nothing";
      const name = stopSeg.text.startsWith('"')
        ? stopSeg.text
        : `“${stopSeg.text.replace(/\s*\{$/u, "")}”`;
      traceEl.textContent =
        stopSeg.source === "$"
          ? `Stopped at “end”: earlier rules ${before}, but the text continues past it.`
          : `Stopped at ${name}: earlier rules ${before}, then this rule could not match.`;
    }
    renderTextPaint(sample, spans, otherMatches);
    applyHighlight();
  }

  function renderExport() {
    if (!exportCodeEl || !exportEngineEl || !exportNotesEl) return;
    if (!currentCompiled) {
      exportPreEl?.classList.add("is-error");
      exportCodeEl.textContent = originalPattern
        ? "Export is available for patterns with editable rules."
        : "Fix the rule error in the playground to export code.";
      exportNotesEl.replaceChildren();
      return;
    }
    try {
      const exported = exportRegex(currentRules, {
        target: activeExportTarget,
        flags: currentFlags,
      });
      exportPreEl?.classList.remove("is-error");
      exportEngineEl.textContent = exported.engine;
      exportCodeEl.textContent = exported.code;
      const requirements = translationWarning
        ? [translationWarning, ...exported.requirements]
        : exported.requirements;
      const items = requirements.map((req) => {
        const li = document.createElement("li");
        li.textContent = req;
        return li;
      });
      exportNotesEl.replaceChildren(...items);
      syncScrollFocus(exportPreEl);
    } catch (error) {
      exportPreEl?.classList.add("is-error");
      exportEngineEl.textContent = activeExportTarget.toUpperCase();
      exportCodeEl.textContent = error instanceof Error ? error.message : String(error);
      const hint = error && typeof error === "object" && "hint" in error ? error.hint : "";
      if (hint) {
        const li = document.createElement("li");
        li.textContent = String(hint);
        exportNotesEl.replaceChildren(li);
      } else {
        exportNotesEl.replaceChildren();
      }
    }
  }

  function updateWorkshopLink() {
    if (openWorkshopLink && originalPattern && !currentCompiled) {
      openWorkshopLink.href = "./workshop/";
      return;
    }
    if (!openWorkshopLink) return;
    if (currentExampleId) {
      openWorkshopLink.href = `./workshop/?example=${currentExampleId}`;
      return;
    }
    try {
      const testText = textTextarea?.value ?? "";
      const verdict = verdictEl?.dataset.match;
      const cases =
        !translationWarning &&
        testText.length > 0 &&
        testText.length <= 2048 &&
        (verdict === "true" || verdict === "false")
          ? [{ text: testText, expected: verdict === "true" }]
          : [];
      const fixture = JSON.stringify({
        format: "regex-for-humans-tests",
        version: 1,
        rules: currentRules,
        flags: currentCompiled?.flags ?? currentFlags,
        mode: "search",
        cases,
      });
      openWorkshopLink.href = createFixtureLink(
        fixture,
        new URL("./workshop/", window.location.href).href,
      );
    } catch {
      openWorkshopLink.href = "./workshop/";
    }
  }

  function readingSegments(reading) {
    return reading.fragments.map(({ source, meaning, depth }) => ({
      source,
      depth,
      explanation: meaning,
      kind: source === "^" || source === "$" ? "anchor" : "atom",
    }));
  }

  function updateRegexCopy() {
    if (dotSuggestion) {
      dotSuggestion.hidden =
        currentCompiled?.source !== priceSource || !/^any character$/mu.test(currentRules);
    }
    if (!regexCopy || !regexCopyInput || !regexCopyHint) return;
    regexCopyInput.hidden = true;
    regexCopyHint.hidden = true;
    delete regexCopy.dataset.copySource;
    regexCopy.disabled = !currentCompiled && !originalPattern;

    let value;
    if (originalPattern && regexInput) {
      value = regexInput.value.trim();
    } else if (currentCompiled && clipboardForm) {
      value = copyPatternInForm(currentCompiled, currentRules, clipboardForm);
      if (value === undefined) {
        regexCopy.disabled = true;
        regexCopyHint.hidden = false;
      }
    }

    if (value !== undefined) {
      regexCopyInput.value = value;
      regexCopy.dataset.copySource = regexCopyInput.id;
    }
  }

  function compileAndRender(rules, flags = "u", exampleId = null, reading = null) {
    originalPattern = reading?.original ?? null;
    alignedReading = true;
    translationWarning = reading?.warning;
    currentRules = rules;
    currentFlags = flags;
    currentExampleId = exampleId;
    const count = rules.split("\n").filter((line) => line.trim() && !/^\s*#/u.test(line)).length;
    if (ruleCountEl) ruleCountEl.textContent = `${count} ${count === 1 ? "rule" : "rules"}`;

    try {
      const compiled = compile(rules, { flags });
      currentCompiled = compiled;
      const explanation = reading?.explanation;
      const nativeSegments = explanation ? readingSegments(explanation) : null;
      alignedReading =
        !nativeSegments ||
        (nativeSegments.length === compiled.segments.length &&
          nativeSegments.every(({ source }, index) => source === compiled.segments[index].source));
      const segments =
        nativeSegments && alignedReading
          ? compiled.segments.map((segment, index) => ({
              ...segment,
              explanation: nativeSegments[index].explanation,
              depth: nativeSegments[index].depth,
            }))
          : (nativeSegments ?? compiled.segments);
      currentColors = colorSegments(segments);
      currentProbe = translationWarning || !alignedReading ? null : buildProbe(compiled);

      if (pgError) {
        pgError.hidden = true;
        pgError.replaceChildren();
      }
      rulesTextarea?.setAttribute("aria-invalid", "false");
      renderRulesPaint(rules, alignedReading ? compiled : null, null);
      renderRegexAndFragments({ ...compiled, segments });
      runMatch();
      renderExport();
      updateWorkshopLink();
    } catch (error) {
      currentCompiled = null;
      currentColors = [];
      currentProbe = null;
      rulesTextarea?.setAttribute("aria-invalid", "true");
      regexContainer?.classList.add("is-error");
      renderRulesPaint(rules, null, error);
      if (pgError) {
        const strong = document.createElement("strong");
        const lineInfo =
          error && typeof error === "object" && "line" in error && error.line
            ? `Line ${error.line}: `
            : "";
        strong.textContent = `${lineInfo}${error instanceof Error ? error.message : String(error)}`;
        pgError.replaceChildren(strong);
        if (error && typeof error === "object" && "hint" in error && error.hint) {
          const hint = document.createElement("span");
          hint.className = "hint";
          hint.textContent = String(error.hint);
          pgError.append(hint);
        }
        pgError.hidden = false;
      }
      fragmentsList?.replaceChildren();
      runMatch();
      renderExport();
      updateWorkshopLink();
    }
    updateRegexCopy();
  }

  function syncCaretHighlight() {
    if (!rulesTextarea || !currentCompiled || !alignedReading) return;
    const pos = rulesTextarea.selectionStart ?? 0;
    const before = rulesTextarea.value.slice(0, pos);
    const lineNum = before.split("\n").length;
    const col = pos - before.lastIndexOf("\n");
    const onLine = [];
    let exact = null;
    currentCompiled.segments.forEach((seg, idx) => {
      if (seg.line !== lineNum) return;
      onLine.push(idx);
      if (seg.text && col >= seg.column && col <= seg.column + seg.text.length) {
        exact = idx;
      }
    });
    setActiveSegments(exact !== null ? [exact] : onLine);
  }

  for (const eventName of ["click", "keyup", "select"]) {
    rulesTextarea?.addEventListener(eventName, syncCaretHighlight);
  }
  rulesTextarea?.addEventListener("blur", () => setActiveSegments([]));

  rulesTextarea?.addEventListener("input", () => {
    for (const btn of exampleButtons) btn.setAttribute("aria-pressed", "false");
    resetCopyButtons();
    compileAndRender(rulesTextarea.value, currentFlags, null);
  });

  textTextarea?.addEventListener("input", () => {
    runMatch();
    updateWorkshopLink();
    if (mode === "read") updateReadingLink();
  });

  function renderSampleChips(positive, negative) {
    if (!samplesEl) return;
    const nodes = [];
    for (const [cases, matches] of [
      [positive, true],
      [negative, false],
    ]) {
      for (const value of cases.slice(0, 2)) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = matches ? "sample" : "sample sample-no";
        const code = document.createElement("code");
        code.textContent = value || "(empty)";
        button.setAttribute(
          "aria-label",
          `Try ${code.textContent} (${matches ? "expected match" : "expected no match"})`,
        );
        button.append(code);
        button.addEventListener("click", () => {
          if (!textTextarea) return;
          textTextarea.value = value;
          textTextarea.dispatchEvent(new Event("input"));
        });
        nodes.push(button);
      }
    }
    samplesEl.replaceChildren(...nodes);
  }

  function loadExample(id) {
    const recipe = recipeMap.get(id) ?? FALLBACK_SAMPLES[id];
    if (!recipe) return;
    const { rules, flags = "u", positive, negative } = recipe;
    if (mode === "read") setMode("write");
    clipboardForm = "";
    for (const btn of exampleButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.example === id));
    }
    if (rulesTextarea) rulesTextarea.value = rules;
    if (textTextarea) textTextarea.value = positive[0] ?? "";
    renderSampleChips(positive, negative);
    resetCopyButtons();
    compileAndRender(rules, flags, id === startingExample ? null : id);
  }

  for (const btn of exampleButtons) {
    const id = btn.dataset.example;
    if (!id || (!recipeMap.has(id) && !Object.hasOwn(FALLBACK_SAMPLES, id))) continue;
    btn.disabled = false;
    btn.addEventListener("click", () => {
      loadExample(id);
    });
  }

  function showReadOnly(regex, explanation) {
    originalPattern = regex;
    translationWarning = undefined;
    currentCompiled = null;
    currentProbe = null;
    alignedReading = false;
    const segments = readingSegments(explanation);
    currentColors = colorSegments(segments);
    renderRegexAndFragments({ ...explanation, segments });
    runMatch();
    renderExport();
    if (openWorkshopLink) openWorkshopLink.href = "./workshop/";
  }

  function translateRegexInput() {
    if (!regexInput || !readStatus || !rulesTextarea) return;
    showPatternReport();
    clipboardForm = "";
    try {
      const { regex, form } = parseRegexClipboard(regexInput.value);
      clipboardForm = form;
      const explanation = explain(regex);
      const dialect =
        form === "python-named"
          ? ` ${PYTHON_IMPORT_NOTE}`
          : form === "python-raw"
            ? " Read as JavaScript."
            : "";
      regexInput.setAttribute("aria-invalid", "false");
      for (const btn of exampleButtons) btn.setAttribute("aria-pressed", "false");
      samplesEl?.replaceChildren();
      try {
        const { rules, flags, warning } = regexToRules(regex);
        rulesTextarea.value = rules;
        rulesTextarea.closest(".pg-rules-pane")?.removeAttribute("hidden");
        compileAndRender(rules, flags, null, { original: regex, explanation, warning });
        readStatus.textContent = `${explanation.summary}${dialect}${warning ? ` ${warning}` : ""}`;
      } catch {
        rulesTextarea.closest(".pg-rules-pane")?.setAttribute("hidden", "");
        showReadOnly(regex, explanation);
        readStatus.textContent = `${explanation.summary}${dialect} This pattern is available to read and test.`;
        showPatternReport(regexInput.value);
      }
    } catch (error) {
      cancelMatch?.();
      originalPattern = null;
      currentProbe = null;
      currentCompiled = null;
      fragmentsList?.replaceChildren();
      regexTextEl?.replaceChildren();
      runMatch();
      regexInput.setAttribute("aria-invalid", "true");
      readStatus.textContent = error instanceof Error ? error.message : String(error);
      showPatternReport(regexInput.value);
    }
    updateRegexCopy();
  }

  function updateReadingLink() {
    if (!readingLink || !copyReading) return;
    readingLink.hidden = true;
    readingLink.value = "";
    copyReading.disabled = true;
    const text = textTextarea?.value ?? "";
    if (!originalPattern || !regexInput || text.length > 2048) return;
    const url = new URL(window.location.pathname, window.location.origin);
    url.hash = readingFragment(regexInput.value, text);
    if (url.href.length > shareLinkLimit) return;
    readingLink.value = url.href;
    copyReading.disabled = false;
  }

  regexInput?.addEventListener("input", () => {
    playground?.classList.remove("is-unfolding");
    resetCopyButtons();
    translateRegexInput();
    updateReadingLink();
  });

  function setMode(nextMode, focus = true) {
    resetCopyButtons();
    mode = nextMode;
    const isRead = mode === "read";
    if (!isRead) playground?.classList.remove("is-unfolding");
    if (playground) playground.dataset.direction = mode;
    selectTab(modeWriteBtn, !isRead);
    selectTab(modeReadBtn, isRead);
    pgBody?.setAttribute("aria-labelledby", isRead ? "mode-read" : "mode-write");
    if (pgReadBox) pgReadBox.hidden = !isRead;
    if (rulesTextarea) rulesTextarea.readOnly = isRead;
    if (isRead && regexInput) {
      if (!regexInput.value.trim() && currentCompiled) {
        regexInput.value = `/${currentCompiled.source}/${currentCompiled.flags}`;
      }
      if (regexInput.value.trim()) translateRegexInput();
      updateReadingLink();
      if (focus) regexInput.focus({ preventScroll: true });
    } else if (rulesTextarea && (!currentCompiled || originalPattern)) {
      if (!currentCompiled) clipboardForm = "";
      rulesTextarea.closest(".pg-rules-pane")?.removeAttribute("hidden");
      compileAndRender(rulesTextarea.value, currentFlags, null);
    }
  }

  modeWriteBtn?.addEventListener("click", () => setMode("write"));
  modeReadBtn?.addEventListener("click", () => setMode("read"));
  literalDot?.addEventListener("click", () => {
    if (!rulesTextarea || dotSuggestion?.hidden) return;
    setMode("write", false);
    rulesTextarea.value = rulesTextarea.value.replace(/^any character$/mu, '"."');
    rulesTextarea.dispatchEvent(new Event("input"));
    renderSampleChips(["12.34"], ["12x34"]);
    rulesTextarea.focus({ preventScroll: true });
  });
  bindTabKeys([modeReadBtn, modeWriteBtn]);
  document.addEventListener("paste", (event) => {
    if (
      event.defaultPrevented ||
      !regexInput ||
      (event.target instanceof Element &&
        event.target.closest("input, textarea, [contenteditable]"))
    )
      return;
    const text = event.clipboardData?.getData("text/plain");
    if (!text || text.length > REGEX_LITERAL_INPUT_LIMIT) return;
    event.preventDefault();
    regexInput.value = text;
    setMode("read");
  });

  for (const tab of exportTabs) {
    tab.id = `export-tab-${tab.dataset.target}`;
    tab.setAttribute("aria-controls", "export-output");
    selectTab(tab, tab.dataset.target === activeExportTarget);
    if (tab.dataset.target === activeExportTarget)
      exportOutput?.setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => {
      activeExportTarget = tab.dataset.target ?? "javascript";
      saveExportTarget(activeExportTarget);
      for (const t of exportTabs) selectTab(t, t === tab);
      exportOutput?.setAttribute("aria-labelledby", tab.id);
      resetCopyButtons();
      renderExport();
    });
  }
  bindTabKeys(exportTabs);
  for (const tab of exportTabs) tab.removeAttribute("disabled");

  window.addEventListener("resize", () => {
    syncScrollFocus(regexContainer);
    syncScrollFocus(fragmentsList);
    syncScrollFocus(exportPreEl);
  });

  if (rulesTextarea) rulesTextarea.disabled = false;
  if (textTextarea) textTextarea.disabled = false;
  loadExample(startingExample);
  if (window.location.hash.startsWith("#read=") && regexInput && textTextarea) {
    try {
      const { pattern, text } = readReadingLink(window.location.hash);
      regexInput.value = pattern;
      textTextarea.value = text;
      setMode("read", false);
    } catch {
      showToast("This reading link could not be opened.");
    }
  } else {
    setMode("read", !window.location.hash && window.matchMedia("(min-width: 760px)").matches);
    const starter = recipeMap.get(startingExample) ?? FALLBACK_SAMPLES[startingExample];
    renderSampleChips(starter.positive, []);
    document
      .querySelector(`[data-example="${startingExample}"]`)
      ?.setAttribute("aria-pressed", "true");
    if (!reducedMotion) {
      playground?.classList.add("is-unfolding");
      window.setTimeout(() => playground?.classList.remove("is-unfolding"), 1400);
    }
  }
} catch {
  if (verdictEl) {
    verdictEl.textContent = "Demo unavailable";
    verdictEl.dataset.match = "invalid";
  }
  if (traceEl) {
    traceEl.textContent =
      "The live compiler could not load. You can still copy the patterns or open the workshop.";
  }
}

function selectTab(tab, selected) {
  if (!tab) return;
  tab.tabIndex = selected ? 0 : -1;
  tab.setAttribute("aria-selected", String(selected));
}

function bindTabKeys(elements) {
  const tabs = elements.filter((element) => element instanceof HTMLButtonElement);
  tabs.forEach((tab, index) => {
    tab.addEventListener("keydown", (event) => {
      const positions = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      const target = tabs[positions[event.key]];
      if (!target) return;
      event.preventDefault();
      target.click();
      target.focus();
    });
  });
}
