import {
  analyze,
  CompileError,
  compile,
  editGroup,
  explain,
  exportRegex,
  regexToRules,
  toSVG,
} from "../index.js";
import { escapeControls, quoteText } from "../src/display.js";
import { LIMITS, splitLines } from "../src/parser.js";
import { parseRegexClipboard, REGEX_LITERAL_INPUT_LIMIT } from "../src/regex-literal.js";
import { runnable } from "../src/speed.js";
import { initializeCompare } from "./compare-tool.js";
import { copyPatternInForm } from "./copy-pattern.js";
import { parseExpectation, readExpectation } from "./expectations.js";
import { explanationNotes } from "./explanation-notes.js";
import { readExportTarget, saveExportTarget } from "./export-preference.js";
import { initializeExtraction } from "./extraction.js";
import { explainMismatch, failureRequirements } from "./failure-reasons.js";
import {
  createFixtureLink,
  draftStorageKey,
  fixtureLimit,
  fixtureStorageKey,
  parseDraft,
  parseFixture,
  readFixtureLink,
  readingFragment,
  readReadingLink,
  shareLinkLimit,
} from "./fixtures.js";
import { initializeLanguage, message, setAttribute, setText } from "./i18n.js";
import { insertRule } from "./insert-rule.js";
import { categories, filterRecipes, levels, recipeForPrompt } from "./library.js";
import { mountReader } from "./live-reader.js";
import { createMarkdownReport, readingComment, readingMarkdown } from "./markdown-report.js";
import { repairMatch, wholeInputAnchorExample, wholeInputRules } from "./match-diagnosis.js";
import { initializePatternReport } from "./pattern-report.js";
import { initializeReplaceTool } from "./replace-tool.js";
import { reviewExamples } from "./review-examples.js";
import { colorKeys } from "./rosetta.js";
import { ruleCompletions } from "./rule-completions.js";
import { askForStar } from "./star.js";
import { fontOf, initializeSyntaxEditor } from "./syntax.js";
import { TestRunError, TestRunner } from "./test-runner.js";
import { textChanges } from "./text-change.js";
import { inferEntry } from "./workspace-entry.js";

/** @typedef {import("./worker-protocol.d.ts").TestCase} TestCase */
/** @typedef {import('./library.js').ProductScenario} ProductScenario */
/** @typedef {"success" | "neutral" | "error"} CompileState */
/** @typedef {{line: number, column: number, sourceStart: number, sourceEnd: number}} RuleFocus */

/**
 * @template {HTMLElement} E
 * @param {string} id
 * @param {new () => E} type
 * @returns {E}
 */
function requiredElement(id, type) {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`Required workshop element #${id} is missing.`);
  return element;
}

const ui = {
  language: requiredElement("interface-language", HTMLSelectElement),
  theme: requiredElement("interface-theme", HTMLSelectElement),
  examples: requiredElement("example-list", HTMLElement),
  recipeNote: requiredElement("recipe-note", HTMLParagraphElement),
  recipeFilters: requiredElement("recipe-filters", HTMLFormElement),
  recipeSearch: requiredElement("recipe-search", HTMLInputElement),
  recipeCategory: requiredElement("recipe-category", HTMLSelectElement),
  recipeLevel: requiredElement("recipe-level", HTMLSelectElement),
  recipeResults: requiredElement("recipe-results", HTMLSpanElement),
  recipeClear: requiredElement("recipe-clear", HTMLButtonElement),
  rules: requiredElement("rules-input", HTMLTextAreaElement),
  ruleCount: requiredElement("rule-count", HTMLSpanElement),
  completeRule: requiredElement("complete-rule", HTMLButtonElement),
  completions: requiredElement("rule-completions", HTMLElement),
  completionChoice: requiredElement("completion-choice", HTMLSelectElement),
  completionPreview: requiredElement("completion-preview", HTMLElement),
  completionPreviewField: requiredElement("completion-preview-field", HTMLParagraphElement),
  completionStatus: requiredElement("completion-status", HTMLParagraphElement),
  completionApply: requiredElement("completion-apply", HTMLButtonElement),
  completionClose: requiredElement("completion-close", HTMLButtonElement),
  builderForm: requiredElement("builder-form", HTMLFormElement),
  builderKind: requiredElement("builder-kind", HTMLSelectElement),
  builderInsert: requiredElement("builder-insert", HTMLButtonElement),
  builderFeedback: requiredElement("builder-feedback", HTMLParagraphElement),
  ignoreCase: requiredElement("ignore-case", HTMLInputElement),
  dotAll: requiredElement("dot-all", HTMLInputElement),
  global: requiredElement("global-flag", HTMLInputElement),
  multiline: requiredElement("multiline-flag", HTMLInputElement),
  sticky: requiredElement("sticky-flag", HTMLInputElement),
  matchIndices: requiredElement("indices-flag", HTMLInputElement),
  unicodeMode: requiredElement("unicode-mode", HTMLSelectElement),
  reverseFeedback: requiredElement("reverse-feedback", HTMLParagraphElement),
  reverseError: requiredElement("reverse-error", HTMLButtonElement),
  output: requiredElement("regex-output", HTMLElement),
  patternChange: requiredElement("pattern-change", HTMLElement),
  patternChangeBefore: requiredElement("pattern-change-before", HTMLElement),
  patternChangeAfter: requiredElement("pattern-change-after", HTMLElement),
  compileState: requiredElement("compile-state", HTMLSpanElement),
  flagsSummary: requiredElement("flags-summary", HTMLSpanElement),
  copy: requiredElement("copy-button", HTMLButtonElement),
  copyHint: requiredElement("copy-pattern-hint", HTMLParagraphElement),
  copyFallback: requiredElement("copy-pattern-manual", HTMLTextAreaElement),
  exportPanel: requiredElement("language-export", HTMLDetailsElement),
  exportTarget: requiredElement("export-target", HTMLSelectElement),
  exportStatus: requiredElement("export-status", HTMLParagraphElement),
  exportCode: requiredElement("export-code", HTMLElement),
  exportViewport: requiredElement("export-code-region", HTMLElement),
  exportRequirements: requiredElement("export-requirements", HTMLUListElement),
  exportCaptures: requiredElement("export-captures", HTMLUListElement),
  exportError: requiredElement("export-error", HTMLButtonElement),
  exportDownload: requiredElement("export-download", HTMLButtonElement),
  exportJSON: requiredElement("export-json", HTMLButtonElement),
  diagnostic: requiredElement("diagnostic", HTMLDivElement),
  trace: requiredElement("trace-list", HTMLDivElement),
  explanationMode: requiredElement("explanation-mode", HTMLSelectElement),
  explanationHelp: requiredElement("explanation-help", HTMLParagraphElement),
  review: requiredElement("pattern-review", HTMLDetailsElement),
  reviewCount: requiredElement("review-count", HTMLParagraphElement),
  reviewStatus: requiredElement("review-status", HTMLParagraphElement),
  reviewFindings: requiredElement("review-findings", HTMLDivElement),
  reviewLimits: requiredElement("review-limitations", HTMLUListElement),
  patternReading: requiredElement("pattern-reading", HTMLParagraphElement),
  reviewReading: requiredElement("review-reading", HTMLParagraphElement),
  reviewCopyActions: requiredElement("review-copy-actions", HTMLDivElement),
  reviewCopyStatus: requiredElement("review-copy-status", HTMLParagraphElement),
  reverseCopyStatus: requiredElement("reverse-copy-status", HTMLParagraphElement),
  reviewExamplesButton: requiredElement("review-examples-button", HTMLButtonElement),
  reviewExamplesStatus: requiredElement("review-examples-status", HTMLParagraphElement),
  reviewExamples: requiredElement("review-examples", HTMLDivElement),
  ruleFocus: requiredElement("rule-focus", HTMLParagraphElement),
  diagram: requiredElement("structure-diagram", HTMLDetailsElement),
  diagramViewport: requiredElement("diagram-viewport", HTMLElement),
  diagramMessage: requiredElement("diagram-message", HTMLParagraphElement),
  diagramScale: requiredElement("diagram-scale", HTMLSelectElement),
  diagramExport: requiredElement("diagram-export", HTMLButtonElement),
  groupEditor: requiredElement("group-editor", HTMLDetailsElement),
  groupForm: requiredElement("group-edit-form", HTMLFormElement),
  groupSelect: requiredElement("group-select", HTMLSelectElement),
  groupType: requiredElement("group-type", HTMLSelectElement),
  groupName: requiredElement("group-name", HTMLInputElement),
  groupApply: requiredElement("group-apply", HTMLButtonElement),
  groupPreviewButton: requiredElement("group-preview-button", HTMLButtonElement),
  groupPreview: requiredElement("group-preview", HTMLElement),
  groupPreviewClose: requiredElement("group-preview-close", HTMLButtonElement),
  groupBeforeRules: requiredElement("group-before-rules", HTMLElement),
  groupAfterRules: requiredElement("group-after-rules", HTMLElement),
  groupBeforeRegex: requiredElement("group-before-regex", HTMLElement),
  groupAfterRegex: requiredElement("group-after-regex", HTMLElement),
  groupLocate: requiredElement("group-locate", HTMLButtonElement),
  groupInfo: requiredElement("group-info", HTMLParagraphElement),
  groupReferences: requiredElement("group-references", HTMLUListElement),
  groupFeedback: requiredElement("group-feedback", HTMLParagraphElement),
  matchMode: requiredElement("match-mode", HTMLSelectElement),
  addExample: requiredElement("add-example", HTMLButtonElement),
  testSummary: requiredElement("test-summary", HTMLDivElement),
  matchChangeSummary: requiredElement("match-change-summary", HTMLDivElement),
  testList: requiredElement("test-list", HTMLDivElement),
  fixtureFile: requiredElement("fixture-file", HTMLInputElement),
  fixtureImport: requiredElement("fixture-import", HTMLButtonElement),
  fixtureExport: requiredElement("fixture-export", HTMLButtonElement),
  fixtureMarkdown: requiredElement("fixture-markdown", HTMLButtonElement),
  fixtureSave: requiredElement("fixture-save", HTMLButtonElement),
  fixtureRestore: requiredElement("fixture-restore", HTMLButtonElement),
  fixtureShare: requiredElement("fixture-share", HTMLButtonElement),
  fixtureLoadLink: requiredElement("fixture-load-link", HTMLButtonElement),
  fixtureLink: requiredElement("fixture-link", HTMLTextAreaElement),
  fixtureLinkOutput: requiredElement("fixture-link-output", HTMLDivElement),
  fixtureStatus: requiredElement("fixture-status", HTMLParagraphElement),
  draftSave: requiredElement("draft-save", HTMLInputElement),
  draftStatus: requiredElement("draft-status", HTMLParagraphElement),
};

initializeLanguage(document, ui.language);
const updateSyntax = initializeSyntaxEditor(
  ui.rules,
  requiredElement("rules-syntax", HTMLDivElement),
);
setText(ui.output, message("Select a recipe or write a rule"));

const workspace = requiredElement("workspace-entry", HTMLFormElement);
const workspaceInput = requiredElement("workspace-input", HTMLTextAreaElement);
const workspaceKind = requiredElement("workspace-kind", HTMLSelectElement);
const workspaceOpen = requiredElement("workspace-open", HTMLButtonElement);
const workspaceStatus = requiredElement("workspace-entry-status", HTMLParagraphElement);
const sampleInput = requiredElement("sample-input", HTMLTextAreaElement);
const copyLink = requiredElement("copy-link", HTMLButtonElement);

const flagInputs = {
  d: ui.matchIndices,
  g: ui.global,
  i: ui.ignoreCase,
  m: ui.multiline,
  s: ui.dotAll,
  y: ui.sticky,
};

/** @type {ProductScenario[]} */
let scenarios = [];
/** @type {string|null} */
let selectedScenarioId = null;
/** @type {TestCase[]} */
let testCases = [];
/** @type {{source: string, flags: string, mode: import('./worker-protocol.d.ts').MatchMode, samples: Map<number, {text: string, actual: boolean}>} | undefined} */
let previousTestRun;
let nextTestId = 1;
let fixtureRevision = 0;
let shareSequence = 0;
let draftTimer = 0;
/** @type {string|null} */
let savedDraftText = null;
/** @type {Map<number, string>} */
const expectationDrafts = new Map();
/** @type {Map<number, string>} */
const expectationErrors = new Map();
const MAX_EXAMPLE_TEXT_LENGTH = 2048;
const exactCaseText = new Set();
/** @type {number | null} */
let reverseErrorPosition = null;
const showPatternReport = initializePatternReport();
/** @type {import("../index.d.ts").RegexExplanation | null} */
let compiledReading = null;
/** @type {ReturnType<typeof compile> | null} */
let compiled = null;
/** The regex at the top when it has no rules: tests, replacement and extraction still use it. @type {ReturnType<typeof compile> | null} */
let direct = null;
let lastValidPattern = "";
/** Rosetta color key per compiled segment, in segment order. @type {string[]} */
let segmentColors = [];
/** @type {string | null} */
let renderedRules = null;
let replacingRules = false;
/** @type {ReturnType<typeof exportRegex> | null} */
let exported = null;
/** @type {import('../index.d.ts').GroupSegment[]} */
let groupSegments = [];
/** @type {RuleFocus|null} */
let selectedRule = null;
/** @type {RuleFocus|null} */
let visibleRule = null;
let diagramSVG = "";
/** @type {import('../index.d.ts').AnalysisResult|null} */
let reviewResult = null;
let hasEdits =
  workspaceInput.value !== "" ||
  ui.rules.value !== "" ||
  Object.values(flagInputs).some((input) => input.checked) ||
  ui.unicodeMode.value !== "u" ||
  ui.matchMode.value !== "full";
let copyFeedbackTimer = 0;
let copySequence = 0;
/** @type {import('./fixtures.js').WorkshopDraft['clipboardForm']} */
let clipboardForm;
/** @type {string|undefined} */
let copyText;
const testRunner = new TestRunner(
  () => new Worker(new URL("./match-worker.js", import.meta.url), { type: "module" }),
);
const diagnosisRunner = new TestRunner(testRunner.factory);
const reviewRunner = new TestRunner(testRunner.factory);
const resetExtraction = initializeExtraction(
  requiredElement("extraction-form", HTMLFormElement),
  () => compiled ?? direct,
  testRunner.factory,
);
const resetReplacement = initializeReplaceTool(
  requiredElement("replace-form", HTMLFormElement),
  () => compiled ?? direct,
  testRunner.factory,
  loadPatternRules,
);

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {string} [className=""]
 * @param {string | import('./i18n.js').Message} [text]
 * @returns {HTMLElementTagNameMap[K]}
 */
function make(tag, className = "", text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) setText(node, text);
  return node;
}

/** @param {string} name @returns {HTMLDetailsElement|null} */
const toolOf = (name) => document.querySelector(`details[data-tool="${CSS.escape(name)}"]`);

/** @param {string[]} names */
function openTool(...names) {
  for (const name of names) {
    const tool = toolOf(name);
    if (tool) tool.open = true;
  }
}

/** @param {string} rules */
function replaceRules(rules) {
  const value = rules.replace(/\r\n?/gu, "\n");
  if (value === ui.rules.value) return;
  if (renderedRules === null) {
    ui.rules.value = value;
    return;
  }
  const focused = document.activeElement;
  const { selectionStart, selectionEnd, selectionDirection, scrollTop, scrollLeft } = ui.rules;
  const other = focused instanceof HTMLTextAreaElement && focused !== ui.rules ? focused : null;
  const [start, end] = other ? [other.selectionStart, other.selectionEnd] : [0, 0];
  // Native history can replay the last edited field even after focus moves to the rules.
  const ignoreInput = (/** @type {Event} */ event) => event.stopImmediatePropagation();
  document.addEventListener("input", ignoreInput, true);
  replacingRules = true;
  try {
    ui.rules.focus({ preventScroll: true });
    // A closed panel cannot take focus, and native editing would write into the field that has it.
    if (document.activeElement === ui.rules)
      try {
        // WebKit keeps typing open across scripted selections; a native round trip closes it.
        const closeTyping = () => {
          if (document.queryCommandEnabled("undo") && document.execCommand("undo"))
            document.execCommand("redo");
        };
        closeTyping();
        ui.rules.select();
        // Native editing retains the browser's Undo stack; assigning value clears it.
        document.execCommand("insertText", false, value);
        closeTyping();
      } catch {
        /* Fall back below when native editing is unavailable. */
      }
    // shortcut: fallback clears Undo, replace when a supported textarea history API is available.
    if (ui.rules.value !== value) ui.rules.value = value;
    ui.rules.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
    ui.rules.scrollTop = scrollTop;
    ui.rules.scrollLeft = scrollLeft;
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    // Undo and redo above can replay the edit of the other field and move its caret.
    other?.setSelectionRange(start, end);
    if (focused !== ui.rules && document.activeElement === ui.rules) ui.rules.blur();
  } finally {
    document.removeEventListener("input", ignoreInput, true);
    replacingRules = false;
  }
}

/** @param {string} label @param {CompileState} state */
function setCompileState(label, state) {
  setText(ui.compileState, message(label));
  ui.compileState.dataset.state = state;
}

/** @param {string | import('./i18n.js').Message} text @param {boolean} [invalidRules=false] */
function setDiagnostic(text, invalidRules = false) {
  ui.diagnostic.hidden = !text;
  setText(ui.diagnostic, text || "");
  ui.rules.setAttribute("aria-invalid", String(invalidRules));
}

function renderExport() {
  exported = null;
  ui.exportCode.textContent = "";
  ui.exportRequirements.replaceChildren();
  ui.exportCaptures.replaceChildren();
  ui.exportDownload.disabled = true;
  ui.exportJSON.disabled = true;
  ui.exportError.hidden = true;
  delete ui.exportStatus.dataset.state;
  if (!compiled || !ui.exportPanel.open) {
    setText(
      ui.exportStatus,
      message(
        compiled
          ? "Open this panel to generate source code for the selected language."
          : "Compile valid rules to export source code.",
      ),
    );
    return;
  }
  try {
    exported = exportRegex(ui.rules.value, {
      target: /** @type {import('../index.d.ts').ExportTarget} */ (ui.exportTarget.value),
      flags: compiled.flags,
    });
    ui.exportCode.textContent = exported.code;
    setText(
      ui.exportStatus,
      message("{engine}. Source code generated; this browser does not run the exported code.", {
        engine: exported.engine,
      }),
    );
    for (const requirement of exported.requirements)
      ui.exportRequirements.append(make("li", "", requirement));
    for (const capture of exported.captures) {
      const name = capture.name === null ? message("unnamed") : quoteText(capture.name);
      const target = capture.targetName === null ? `#${capture.index}` : capture.targetName;
      ui.exportCaptures.append(
        make(
          "li",
          "",
          message("#{index} {name} → {target}", { index: capture.index, name, target }),
        ),
      );
    }
    ui.exportDownload.disabled = false;
    ui.exportJSON.disabled = false;
  } catch (error) {
    ui.exportStatus.dataset.state = "error";
    setText(
      ui.exportStatus,
      error instanceof CompileError
        ? message("{code} — line {line}, column {column}: {error}{hint}", {
            code: error.code,
            line: error.line,
            column: error.column,
            error: error.message,
            hint: error.hint ? `\n${error.hint}` : "",
          })
        : message("Export failed: {error}", {
            error: error instanceof Error ? error.message : String(error),
          }),
    );
    if (error instanceof CompileError) {
      ui.exportError.hidden = false;
      ui.exportError.onclick = () => selectLine(error.line, error.column, error.endColumn);
    }
  }
}

/** @param {Blob} blob @param {string} filename */
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = make("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** @param {string} text @param {string} filename @param {string} type */
function downloadText(text, filename, type) {
  downloadBlob(new Blob([text], { type }), filename);
}

/** @param {number} number @param {number} [column] @param {number} [endColumn] */
function selectLine(number, column, endColumn) {
  // Include the first excess code unit so source-limit errors can still select it.
  const lines = splitLines(ui.rules.value.slice(0, LIMITS.sourceLength + 1));
  const start = lines.slice(0, number - 1).reduce((sum, line) => sum + line.length + 1, 0);
  const end = start + (lines[number - 1]?.length ?? 0);
  const position = column === undefined ? start : Math.min(start + column - 1, end);
  const selectionEnd =
    column === undefined ? end : Math.min(start + (endColumn ?? column + 1) - 1, end);
  selectText(ui.rules, position, selectionEnd);
}

/** @param {HTMLTextAreaElement} field @param {number} start @param {number} end */
function selectText(field, start, end) {
  field.focus({ preventScroll: true });
  field.setSelectionRange(start, end);
  // Measure native wrapping so long literals before the selection count too.
  const style = getComputedStyle(field);
  const measure = make("textarea");
  measure.setAttribute("aria-hidden", "true");
  measure.tabIndex = -1;
  Object.assign(measure.style, {
    position: "fixed",
    visibility: "hidden",
    height: "0",
    minHeight: "0",
    overflow: "hidden",
    border: "0",
    width: `${field.clientWidth}px`,
    padding: style.padding,
    ...fontOf(style),
    tabSize: style.tabSize,
  });
  measure.value = `${field.value.slice(0, start)}\u200b`;
  document.body.append(measure);
  const lineHeight = Number.parseFloat(style.lineHeight);
  const top = measure.scrollHeight - Number.parseFloat(style.paddingBottom) - lineHeight;
  measure.remove();
  field.scrollTop = top - (field.clientHeight - lineHeight) / 2;
  const viewportTop =
    field.getBoundingClientRect().top +
    Number.parseFloat(style.borderTopWidth) +
    top -
    field.scrollTop;
  // Stop pending focus scrolling, and reveal the selected row when outside the viewport.
  window.scrollBy({
    top:
      viewportTop < 0 || viewportTop + lineHeight > window.innerHeight
        ? viewportTop - (window.innerHeight - lineHeight) / 2
        : 0,
    behavior: "instant",
  });
}

/** @param {ReturnType<typeof compile>["segments"] | null} segments */
function renderTrace(segments) {
  const mode = ui.explanationMode.value;
  const help =
    mode === "beginner"
      ? "Read the meaning first; short notes explain regex terms. The compiler's rules and meanings stay in English."
      : mode === "expert"
        ? "Ranges refer to the generated regex, in UTF-16 units. Flags: {flags}. Engine export lists compatibility requirements; this is structure, not an execution trace."
        : "Each rule maps to its generated fragment and compiler explanation.";
  setText(ui.explanationHelp, message(help, { flags: compiled?.flags ?? "—" }));
  ui.trace.dataset.mode = mode;
  ui.trace.replaceChildren();
  if (!segments?.length) {
    ui.trace.append(
      make(
        "p",
        "empty-trace",
        message("Each rule will appear here with its generated fragment and meaning."),
      ),
    );
    return;
  }
  for (const [index, segment] of segments.entries()) {
    const button = make("button", "trace-item");
    button.type = "button";
    if (segments === compiled?.segments) button.dataset.c = segmentColors[index] ?? "s";
    setAttribute(
      button,
      "aria-label",
      message("Rule on line {line}: {explanation} Select source line.", {
        line: segment.line,
        explanation: segment.explanation,
      }),
    );
    // A plain group or a lone alternative reuses its parent's parentheses and adds no regex.
    button.append(make("code", "trace-fragment", segment.source || "—"));
    const detail = make("span");
    detail.append(
      make(
        "span",
        "trace-text",
        `${segment.line}:${segment.column} ${escapeControls(segment.text)}`,
      ),
    );
    detail.append(make("span", "trace-meaning", segment.explanation));
    const descriptions = explanationNotes(segment, mode).map((note, noteIndex) => {
      const text = make("span", "trace-note", message(note.key, note.values));
      text.id = `explanation-note-${index}-${noteIndex}`;
      detail.append(text);
      return text.id;
    });
    if (descriptions.length) button.setAttribute("aria-describedby", descriptions.join(" "));
    button.append(detail);
    connectRuleButton(button, segment);
    ui.trace.append(button);
  }
}

/** A reading can be refused for patterns over its limits. @param {ReturnType<typeof compile>} pattern */
function readCompiled(pattern) {
  try {
    return explain(new RegExp(pattern.source, pattern.flags));
  } catch (error) {
    // This browser may also lack a newer flag or scoped syntax that the compiler can write.
    if (error instanceof CompileError || error instanceof SyntaxError) return null;
    throw error;
  }
}

/** @param {HTMLButtonElement} button @param {RuleFocus} rule */
function connectRuleButton(button, rule) {
  Object.assign(button.dataset, {
    line: String(rule.line),
    column: String(rule.column),
    sourceStart: String(rule.sourceStart),
    sourceEnd: String(rule.sourceEnd),
  });
  button.addEventListener("pointerenter", () => showRule(rule));
  button.addEventListener("pointerleave", () => showRule(selectedRule));
  button.addEventListener("focus", () => showRule(rule));
  button.addEventListener("blur", () => showRule(selectedRule));
  button.addEventListener("click", () => {
    selectedRule = rule;
    selectLine(rule.line);
    showRule(rule);
  });
}

function renderReview() {
  ui.reviewFindings.replaceChildren();
  ui.reviewLimits.replaceChildren();
  ui.reviewReading.textContent = "";
  ui.reviewCopyActions.hidden = true;
  ui.reviewCopyStatus.textContent = "";
  compiledReading = null;
  if (!compiled) {
    setText(ui.reviewCount, message("Needs valid rules"));
    setText(ui.reviewStatus, message("Compile valid rules to review the pattern."));
    return;
  }
  if (!ui.review.open && !reviewResult) {
    setText(ui.reviewCount, message("Open to review"));
    setText(ui.reviewStatus, message("Open this panel for a structural review."));
    return;
  }
  try {
    reviewResult ??= analyze(ui.rules.value, { flags: compiled.flags });
    compiledReading = readCompiled(compiled);
    if (compiledReading) {
      ui.reviewReading.textContent = compiledReading.summary;
      ui.reviewCopyActions.hidden = false;
    }
    const count = reviewResult.warnings.length;
    setText(
      ui.reviewCount,
      message(
        count ? (count === 1 ? "{count} review note" : "{count} review notes") : "No findings",
        { count },
      ),
    );
    setText(
      ui.reviewStatus,
      message(
        count
          ? "These are heuristic review notes, not measured runtime results. Select one to inspect its source rule."
          : "No heuristic findings detected. This does not prove performance safety.",
      ),
    );
    for (const finding of reviewResult.warnings) {
      const button = make("button", "review-item");
      button.type = "button";
      button.dataset.code = finding.code;
      button.dataset.severity = finding.severity;
      setAttribute(
        button,
        "aria-label",
        message("{severity} on line {line}: {error} Select source line.", {
          severity: message(finding.severity === "warning" ? "Review" : "Information"),
          line: finding.line,
          error: finding.message,
        }),
      );
      button.append(
        make(
          "span",
          "review-label",
          message("{severity} · LINE {line}", {
            severity: message(finding.severity === "warning" ? "REVIEW" : "INFORMATION"),
            line: finding.line,
          }),
        ),
        make("span", "review-message", finding.message),
        make("span", "review-hint", finding.hint),
      );
      connectRuleButton(button, finding);
      ui.reviewFindings.append(button);
    }
    for (const limitation of reviewResult.limitations)
      ui.reviewLimits.append(make("li", "", limitation));
    showRule(visibleRule);
  } catch (error) {
    reviewResult = null;
    ui.reviewFindings.replaceChildren();
    setText(ui.reviewCount, message("Review unavailable"));
    setText(
      ui.reviewStatus,
      message("Pattern review failed: {error} No performance conclusion is available.", {
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}

async function checkReviewExamples() {
  if (!compiled) return;
  const revision = fixtureRevision;
  const { source, flags } = compiled;
  const cases = reviewExamples(ui.rules.value, testCases);
  ui.reviewExamplesButton.disabled = true;
  ui.reviewExamples.replaceChildren();
  setText(ui.reviewExamplesStatus, message("Checking generated examples…"));
  try {
    const evaluated = await reviewRunner.run({ source, flags, mode: selectedMatchMode(), cases });
    if (revision !== fixtureRevision) return;
    const results = new Map(evaluated.map(({ id, actual }) => [id, actual]));
    for (const [actual, title] of [
      [true, "Accepted by this pattern"],
      [false, "Rejected by this pattern"],
    ]) {
      const section = make("section");
      section.append(make("h3", "", message(/** @type {string} */ (title))));
      const found = cases.filter(({ id }) => results.get(id) === actual).slice(0, 3);
      if (found.length) {
        const list = make("ul");
        for (const { text } of found) {
          const item = make("li");
          const code = make("code", "", quoteText(text));
          code.dir = "ltr";
          item.append(code);
          list.append(item);
        }
        section.append(list);
      } else {
        section.append(make("p", "", message("None found in this batch.")));
      }
      ui.reviewExamples.append(section);
    }
    setText(ui.reviewExamplesStatus, message("Checked with the JavaScript engine."));
  } catch (error) {
    if (revision !== fixtureRevision) return;
    setText(
      ui.reviewExamplesStatus,
      message(
        error instanceof TestRunError && error.code === "TIMEOUT"
          ? "This check took too long and was stopped."
          : "These examples could not be checked.",
      ),
    );
  } finally {
    if (revision === fixtureRevision) ui.reviewExamplesButton.disabled = false;
  }
}

/** @param {Element} element @returns {RuleFocus} */
function ruleFromElement(element) {
  return {
    line: Number(element.getAttribute("data-line")),
    column: Number(element.getAttribute("data-column")),
    sourceStart: Number(element.getAttribute("data-source-start")),
    sourceEnd: Number(element.getAttribute("data-source-end")),
  };
}

function highlightSourceRow() {
  if (!visibleRule) {
    delete ui.rules.dataset.highlight;
    return;
  }
  const lines = splitLines(ui.rules.value);
  const start = lines
    .slice(0, visibleRule.line - 1)
    .reduce((sum, line) => sum + line.length + 1, 0);
  const end = start + (lines[visibleRule.line - 1]?.length ?? 0);
  const style = getComputedStyle(ui.rules);
  const measure = make("textarea");
  measure.setAttribute("aria-hidden", "true");
  Object.assign(measure.style, {
    position: "fixed",
    visibility: "hidden",
    height: "0",
    minHeight: "0",
    overflow: "hidden",
    border: "0",
    width: `${ui.rules.clientWidth}px`,
    padding: style.padding,
    ...fontOf(style),
    tabSize: style.tabSize,
  });
  document.body.append(measure);
  const lineHeight = Number.parseFloat(style.lineHeight);
  const bottomPadding = Number.parseFloat(style.paddingBottom);
  measure.value = `${ui.rules.value.slice(0, start)}\u200b`;
  const top = measure.scrollHeight - bottomPadding - lineHeight - ui.rules.scrollTop;
  measure.value = `${ui.rules.value.slice(0, end)}\u200b`;
  const bottom = measure.scrollHeight - bottomPadding - ui.rules.scrollTop;
  measure.remove();
  ui.rules.dataset.highlight = String(visibleRule.line);
  ui.rules.parentElement?.style.setProperty("--rule-highlight-top", `${top}px`);
  ui.rules.parentElement?.style.setProperty("--rule-highlight-bottom", `${bottom}px`);
}

/** Append compiled source [from, to) as Rosetta-colored fragment spans. @param {number} from @param {number} to */
function appendColoredSource(from, to) {
  if (!compiled || to <= from) return;
  let cursor = from;
  for (const [index, segment] of compiled.segments.entries()) {
    const start = Math.max(segment.sourceStart, from);
    const end = Math.min(segment.sourceEnd, to);
    if (end <= start || start < cursor) continue;
    if (start > cursor)
      ui.output.append(document.createTextNode(compiled.source.slice(cursor, start)));
    const part = make("span", "regex-part", compiled.source.slice(start, end));
    part.dataset.c = segmentColors[index] ?? "s";
    ui.output.append(part);
    cursor = end;
  }
  if (cursor < to) ui.output.append(document.createTextNode(compiled.source.slice(cursor, to)));
}

/** @param {RuleFocus|null} rule */
function showRule(rule) {
  visibleRule = rule;
  ui.ruleFocus.hidden = !rule;
  if (!compiled) return;
  ui.output.replaceChildren(document.createTextNode("/"));
  if (rule) {
    appendColoredSource(0, rule.sourceStart);
    ui.output.append(
      make("mark", "regex-focus", compiled.source.slice(rule.sourceStart, rule.sourceEnd)),
    );
    appendColoredSource(rule.sourceEnd, compiled.source.length);
    const line = splitLines(ui.rules.value)[rule.line - 1] ?? "";
    setText(
      ui.ruleFocus,
      message("Line {line}: {text}", { line: rule.line, text: escapeControls(line).slice(0, 180) }),
    );
  } else appendColoredSource(0, compiled.source.length);
  ui.output.append(document.createTextNode(`/${compiled.flags}`));
  for (const item of ui.trace.querySelectorAll("[data-source-start]")) {
    const meta = ruleFromElement(item);
    item.classList.toggle(
      "is-related",
      !!rule && meta.sourceStart >= rule.sourceStart && meta.sourceEnd <= rule.sourceEnd,
    );
  }
  for (const item of ui.reviewFindings.querySelectorAll("[data-source-start]")) {
    const meta = ruleFromElement(item);
    item.classList.toggle(
      "is-related",
      !!rule &&
        ((meta.sourceStart >= rule.sourceStart && meta.sourceEnd <= rule.sourceEnd) ||
          (meta.sourceStart <= rule.sourceStart && meta.sourceEnd >= rule.sourceEnd)),
    );
  }
  const nodes = [...ui.diagramViewport.querySelectorAll("g.diagram-rule")];
  const related = rule
    ? nodes
        .filter((node) => {
          const meta = ruleFromElement(node);
          return meta.sourceStart <= rule.sourceStart && meta.sourceEnd >= rule.sourceEnd;
        })
        .sort((a, b) => {
          const first = ruleFromElement(a),
            second = ruleFromElement(b);
          return first.sourceEnd - first.sourceStart - (second.sourceEnd - second.sourceStart);
        })[0]
    : null;
  const key = related?.getAttribute("data-diagram-key");
  for (const node of ui.diagramViewport.querySelectorAll("[data-diagram-key]")) {
    node.classList.toggle("is-related", !!key && node.getAttribute("data-diagram-key") === key);
  }
  highlightSourceRow();
}

function renderDiagram() {
  ui.diagramExport.disabled = !compiled;
  ui.diagramScale.disabled = !compiled;
  if (!compiled) {
    ui.diagramViewport.replaceChildren();
    setText(ui.diagramMessage, message("Compile valid rules to explore their structure."));
    return;
  }
  if (!ui.diagram.open || diagramSVG) return;
  try {
    diagramSVG = toSVG(ui.rules.value, { flags: compiled.flags });
    const parsed = new DOMParser().parseFromString(diagramSVG, "image/svg+xml");
    const root = parsed.documentElement;
    if (
      root.localName !== "svg" ||
      root.namespaceURI !== "http://www.w3.org/2000/svg" ||
      parsed.querySelector("parsererror")
    )
      throw new Error("The structural SVG could not be read.");
    const svg = document.importNode(root, true);
    svg.setAttribute("role", "group");
    setAttribute(svg, "aria-label", message("Interactive regex structure"));
    for (const node of svg.querySelectorAll("g.diagram-rule")) {
      const rule = ruleFromElement(node);
      node.setAttribute("role", "button");
      node.setAttribute("tabindex", "0");
      setAttribute(
        node,
        "aria-label",
        message("Line {line}: {text} Select source line.", {
          line: rule.line,
          text: node.querySelector("title")?.textContent ?? "",
        }),
      );
    }
    ui.diagramViewport.replaceChildren(svg);
    setText(
      ui.diagramMessage,
      message(
        "Follow the green rails. Choices run top to bottom; dashed checks consume no text. This is structure, not a runtime backtracking trace.",
      ),
    );
    showRule(selectedRule);
  } catch (error) {
    diagramSVG = "";
    ui.diagramExport.disabled = true;
    ui.diagramMessage.textContent = error instanceof Error ? error.message : String(error);
  }
}

function followSourceCursor() {
  if (!compiled) return;
  const before = splitLines(ui.rules.value.slice(0, ui.rules.selectionStart));
  const line = before.length,
    column = (before.at(-1)?.length ?? 0) + 1;
  /** @type {RuleFocus[]} */
  const candidates = [...compiled.segments];
  /** @param {import('../index.d.ts').CharacterClassMember[]} members */
  function addMembers(members) {
    for (const member of members) {
      candidates.push({ ...member, ...member.location });
      if (member.kind === "set") {
        candidates.push({ ...member, ...member.endLocation });
        addMembers(member.members);
      }
    }
  }
  for (const segment of compiled.segments) {
    if (segment.kind === "atom" && segment.atomType === "characterClass") {
      if (segment.endLocation) candidates.push({ ...segment, ...segment.endLocation });
      addMembers(segment.members);
    }
  }
  const onLine = candidates
    .filter((segment) => segment.line === line)
    .sort((a, b) => b.column - a.column);
  selectedRule = onLine.find((segment) => segment.column <= column) ?? onLine.at(-1) ?? null;
  const scope =
    selectedRule &&
    ui.diagramViewport.querySelector(
      `g.diagram-rule[data-line="${selectedRule.line}"][data-column="${selectedRule.column}"]`,
    );
  if (scope) selectedRule = ruleFromElement(scope);
  showRule(selectedRule);
}

/** @param {string} flags */
function flagsDescription(flags) {
  /** @type {Record<string, string>} */
  const labels = {
    d: "Capture indices",
    g: "Global",
    i: "Ignore case",
    m: "Line anchors",
    s: "Dot all",
    u: "Unicode",
    v: "Unicode sets",
    y: "Sticky",
  };
  return () => [...flags].map((flag) => `${flag} ${message(labels[flag])()}`).join(" · ");
}

function selectedGroup() {
  return groupSegments.find((group) => `${group.line}:${group.column}` === ui.groupSelect.value);
}

function fillGroupFields() {
  clearGroupPreview();
  const group = selectedGroup();
  if (!group) return;
  ui.groupType.value = !group.capturing ? "none" : group.name === null ? "numbered" : "named";
  ui.groupName.value = group.name ?? "";
  ui.groupName.disabled = ui.groupType.value !== "named";
  ui.groupName.setAttribute("aria-invalid", "false");
  ui.groupFeedback.textContent = "";
  const references =
    compiled?.segments.filter(
      (segment) => segment.kind === "backreference" && segment.captureIndex === group.captureIndex,
    ) ?? [];
  setText(
    ui.groupInfo,
    message(
      group.capturing
        ? references.length === 1
          ? "Capture #{index} · {count} reference."
          : "Capture #{index} · {count} references."
        : "Noncapturing group · no capture number or references.",
      { index: group.captureIndex ?? 0, count: references.length },
    ),
  );
  ui.groupReferences.replaceChildren();
  for (const reference of references) {
    const button = make(
      "button",
      "button quiet",
      message("Reference on line {line}", { line: reference.line }),
    );
    button.type = "button";
    button.addEventListener("click", () => selectLine(reference.line));
    const item = make("li");
    item.append(button);
    ui.groupReferences.append(item);
  }
}

function renderGroupEditor() {
  clearGroupPreview();
  const previous = selectedGroup();
  const selected = ui.groupSelect.value;
  groupSegments =
    compiled?.segments.flatMap((segment) =>
      segment.kind === "group" && segment.edge === "start" ? [segment] : [],
    ) ?? [];
  ui.groupEditor.hidden = groupSegments.length === 0;
  for (const field of [
    ui.groupSelect,
    ui.groupType,
    ui.groupApply,
    ui.groupPreviewButton,
    ui.groupLocate,
  ])
    field.disabled = groupSegments.length === 0;
  ui.groupSelect.replaceChildren();
  for (const group of groupSegments) {
    const option = make(
      "option",
      "",
      message(
        group.capturing
          ? "Capture #{index}{name} · line {line}"
          : "Noncapturing group · line {line}",
        {
          index: group.captureIndex ?? 0,
          name: group.name === null ? "" : ` · ${quoteText(group.name)}`,
          line: group.line,
        },
      ),
    );
    option.value = `${group.line}:${group.column}`;
    ui.groupSelect.append(option);
  }
  if (groupSegments.some((group) => `${group.line}:${group.column}` === selected))
    ui.groupSelect.value = selected;
  const current = selectedGroup();
  if (!current) {
    ui.groupName.disabled = true;
    ui.groupReferences.replaceChildren();
    ui.groupFeedback.textContent = "";
    return;
  }
  const pendingType = ui.groupType.value;
  const pendingName = ui.groupName.value;
  const unchanged =
    previous?.line === current.line &&
    previous.column === current.column &&
    previous.capturing === current.capturing &&
    previous.name === current.name &&
    previous.captureIndex === current.captureIndex;
  fillGroupFields();
  if (unchanged) {
    ui.groupType.value = pendingType;
    ui.groupName.value = pendingName;
    ui.groupName.disabled = pendingType !== "named";
  }
}

/** @param {HTMLDivElement} row @param {string | import('./i18n.js').Message} text */
function setTestResult(row, text) {
  const result = row.querySelector(".test-result");
  if (result) setText(result, text);
  const preview = row.querySelector(".match-preview");
  if (preview instanceof HTMLSpanElement) {
    preview.hidden = true;
    preview.replaceChildren();
  }
  const explorer = row.querySelector(".capture-explorer");
  if (explorer instanceof HTMLDetailsElement) {
    explorer.hidden = true;
    explorer.replaceChildren();
  }
}

/** @param {HTMLDivElement} row @param {import("./worker-protocol.d.ts").TestResult} result @param {import("../index.d.ts").GroupSegment[]} captures @param {string} input */
function renderCaptureExplorer(row, result, captures, input) {
  const explorer = row.querySelector(".capture-explorer");
  if (
    !(explorer instanceof HTMLDetailsElement) ||
    !result.matches?.length ||
    (!captures.length && selectedMatchMode() === "full")
  )
    return;
  const count = result.matches.length;
  explorer.append(
    make(
      "summary",
      "",
      message(
        `{matches} ${count === 1 ? "match" : "matches"} · {captures} ${captures.length === 1 ? "capture" : "captures"} per match`,
        { matches: count, captures: captures.length },
      ),
    ),
  );
  explorer.append(
    make(
      "p",
      "capture-note",
      message(
        "Positions are zero-based UTF-16 spans; the end is excluded. Repeated groups show their final capture.",
      ),
    ),
  );
  if (result.limitReached)
    explorer.append(
      make(
        "p",
        "capture-note",
        message("The 100-match display limit was reached. Matching stops at this limit."),
      ),
    );
  if (captures.length && !result.indicesAvailable)
    explorer.append(
      make(
        "p",
        "capture-note",
        message("This engine reports capture values without positions. No positions are inferred."),
      ),
    );
  for (const [index, match] of result.matches.entries()) {
    const item = make("details", "capture-match");
    item.append(
      make(
        "summary",
        "",
        message("Match {index}: {value} at {position}", {
          index: index + 1,
          value: quoteText(match.value),
          position: match.range.start,
        }),
      ),
    );
    item.addEventListener("toggle", () => {
      if (!item.open || item.querySelector("table")) return;
      const table = make("table", "capture-table");
      table.append(
        make("caption", "", message("Captures for match {index}", { index: index + 1 })),
      );
      const head = make("thead");
      const heading = make("tr");
      for (const label of ["Group", "Value", "Span"]) {
        const cell = make("th", "", message(label));
        cell.scope = "col";
        heading.append(cell);
      }
      head.append(heading);
      const body = make("tbody");
      for (const [captureIndex, capture] of [
        { value: match.value, range: match.range },
        ...match.captures,
      ].entries()) {
        const tr = make("tr");
        const label = make("th");
        label.scope = "row";
        const segment = captures[captureIndex - 1];
        if (segment) {
          const button = make(
            "button",
            "capture-rule",
            `#${captureIndex}${segment.name === null ? "" : ` · ${segment.name}`}`,
          );
          button.type = "button";
          setAttribute(
            button,
            "aria-label",
            message("Go to capture #{index}{name} rule", {
              index: captureIndex,
              name: segment.name === null ? "" : ` ${segment.name}`,
            }),
          );
          button.addEventListener("click", () => selectLine(segment.line));
          label.append(button);
        } else setText(label, message("#0 · Full match"));
        const value =
          capture.value === null
            ? message("Not captured")
            : capture.value === ""
              ? message("{value} (empty)", { value: quoteText(capture.value) })
              : quoteText(capture.value);
        const span = make("td");
        span.append(
          make(
            "span",
            "capture-span",
            capture.range
              ? `${capture.range.start}–${capture.range.end}`
              : capture.value === null
                ? "—"
                : message("Unavailable"),
          ),
        );
        if (capture.range) {
          const range = capture.range;
          const highlight = make("button", "capture-rule capture-highlight", message("Highlight"));
          highlight.type = "button";
          setAttribute(
            highlight,
            "aria-label",
            message("Highlight capture #{capture} in match {match}", {
              capture: captureIndex,
              match: index + 1,
            }),
          );
          highlight.addEventListener("click", () =>
            renderMatchPreview(
              row,
              input,
              range,
              message("Capture #{index} in input: ", { index: captureIndex }),
            ),
          );
          span.append(highlight);
        }
        tr.append(label, make("td", "capture-value", value), span);
        body.append(tr);
      }
      table.append(head, body);
      item.append(table);
    });
    explorer.append(item);
  }
  explorer.hidden = false;
}

/** @param {HTMLDivElement} row @param {string} input @param {{start: number, end: number} | null | undefined} range @param {string | import('./i18n.js').Message} [label] */
function renderMatchPreview(row, input, range, label) {
  const preview = row.querySelector(".match-preview");
  if (!(preview instanceof HTMLSpanElement)) return;
  preview.hidden = true;
  preview.replaceChildren();
  if (!range || (!label && range.start === 0 && range.end === input.length)) return;

  const characters = Array.from(input);
  const start = Array.from(input.slice(0, range.start)).length;
  const matched = Array.from(input.slice(range.start, range.end));
  const end = start + matched.length;
  const context = 18;
  const leftStart = Math.max(0, start - context);
  const rightEnd = Math.min(characters.length, end + context);

  preview.append(make("span", "match-preview-label", label ?? message("Match in input: ")));
  if (leftStart > 0) preview.append(make("span", "match-context", "…"));
  preview.append(
    make("span", "match-context", escapeControls(characters.slice(leftStart, start).join(""))),
  );
  if (matched.length === 0) {
    preview.append(make("span", "match-caret", "|"));
  } else {
    const highlight = make("mark", "match-highlight");
    const visibleMatch =
      matched.length > 96 ? [...matched.slice(0, 48), "…", ...matched.slice(-48)] : matched;
    highlight.textContent = escapeControls(visibleMatch.join(""));
    preview.append(highlight);
  }
  preview.append(
    make("span", "match-context", escapeControls(characters.slice(end, rightEnd).join(""))),
  );
  if (rightEnd < characters.length) preview.append(make("span", "match-context", "…"));
  preview.hidden = false;
}

/** @returns {import("./worker-protocol.d.ts").MatchMode} */
function selectedMatchMode() {
  if (ui.matchMode.value === "full") return "full";
  if (ui.matchMode.value === "search") return "search";
  throw new Error(`Unknown match mode: ${ui.matchMode.value}`);
}

const repairLabels = {
  "ignore-case": "Ignore letter case",
  "line-anchors": "Match at the edges of a line",
  "trim-end": "Remove trailing whitespace from the example",
  "whole-input": "Require the entire input",
  "anchor-choice": "Apply the anchors to every alternative",
  "class-hyphen": "Include a hyphen in the character class",
  "literal-dot": "Match a literal dot",
  "lazy-dot": "Try the shortest match first",
};

/** @param {HTMLDivElement} row @param {TestCase} sample @param {number} captureCount
 * @param {"mismatch" | "repeat"} [kind]
 */
function offerDiagnosis(row, sample, captureCount, kind = "mismatch") {
  const panel = row.querySelector(".match-diagnosis");
  if (!(panel instanceof HTMLElement) || !compiled) return;
  const { source, flags } = compiled;
  const mode = selectedMatchMode();
  const revision = fixtureRevision;
  const repeat = kind === "repeat";
  const trigger = make(
    "button",
    "button quiet",
    message(repeat ? "Run test() twice" : "Check this mismatch"),
  );
  trigger.type = "button";
  const status = make("p", "");
  status.setAttribute("role", "status");
  trigger.addEventListener("click", async () => {
    trigger.disabled = true;
    setText(status, message(repeat ? "Checking both calls…" : "Checking this mismatch…"));
    try {
      /** @type {import("./worker-protocol.d.ts").TestPayload} */
      const request = repeat
        ? {
            source,
            flags,
            mode: "search",
            cases: [{ id: sample.id, text: sample.text, expected: sample.expected }],
          }
        : { source, flags, mode, cases: [sample], captureCount };
      const [result] = await diagnosisRunner.run({
        ...request,
        diagnose: repeat ? "repeat" : true,
      });
      if (revision !== fixtureRevision) return;
      const { progress, wordBoundaryAt, fix, repeat: calls } = result?.diagnosis ?? {};
      if (calls) {
        setText(
          status,
          message(
            "The first test() returned {first}. The second call started at lastIndex {index} and returned {second}.",
            { first: String(calls.first), index: calls.secondStart, second: String(calls.second) },
          ),
        );
        return;
      }
      if (wordBoundaryAt !== undefined) {
        const reason = row.querySelector(".failure-reason");
        if (reason instanceof HTMLElement) reason.hidden = true;
        setText(
          status,
          message(
            "Removing the first \\b allows a match at {index}. A JavaScript word boundary separates a word character from a non-word character or the edge of the input.",
            { index: wordBoundaryAt },
          ),
        );
        renderMatchPreview(
          row,
          sample.text,
          { start: wordBoundaryAt, end: wordBoundaryAt },
          message("Stopped here: "),
        );
      } else if (progress) {
        const { offset, start, end } = progress;
        const point = sample.text.codePointAt(offset);
        const prefix = sample.text.slice(Math.max(0, offset - 64), offset);
        setText(
          status,
          message(
            "Got as far as {prefix}. The next check, {fragment}, could not continue at {found}.",
            {
              prefix: (offset > 64 ? "…" : "") + quoteText(prefix),
              fragment: `"${escapeControls(source.slice(start, end))}"`,
              found:
                point === undefined
                  ? message("the end of the input")
                  : quoteText(String.fromCodePoint(point)),
            },
          ),
        );
        renderMatchPreview(
          row,
          sample.text,
          { start: offset, end: offset },
          message("Stopped here: "),
        );
      } else {
        setText(status, message("No more precise explanation for this example."));
      }
      if (!fix) return;
      const change = repairMatch(source, flags, sample.text, fix);
      let rules = ui.rules.value;
      if (fix.kind !== "ignore-case" && fix.kind !== "trim-end") {
        try {
          rules = regexToRules(new RegExp(change.source, change.flags)).rules;
        } catch (error) {
          if (error instanceof CompileError) return;
          throw error;
        }
      }
      const candidate = compile(rules, { flags: change.flags });
      const [checked] = await diagnosisRunner.run({
        ...request,
        source: candidate.source,
        flags: candidate.flags,
        cases: [{ ...sample, text: change.text }],
        captureCount: candidate.segments.filter(
          (segment) => segment.kind === "group" && segment.edge === "start" && segment.capturing,
        ).length,
      });
      if (revision !== fixtureRevision || !checked?.pass) return;
      if (!progress && wordBoundaryAt === undefined) setText(status, "");
      panel.append(
        make(
          "p",
          "",
          message("Verified for this example: {change}", {
            change: message(repairLabels[fix.kind]),
          }),
        ),
      );
      const apply = make("button", "button quiet", message("Apply this change"));
      apply.type = "button";
      apply.addEventListener("click", () => {
        if (revision !== fixtureRevision) return;
        if (fix.kind === "trim-end") {
          sample.text = change.text;
          const index = testCases.indexOf(sample);
          renderTests();
          ui.testList.querySelectorAll("textarea")[index]?.focus();
          updateTestResults();
          return;
        }
        replaceRules(rules);
        for (const [flag, input] of Object.entries(flagInputs))
          input.checked = candidate.flags.includes(flag);
        hasEdits = true;
        compileRules(true);
        ui.rules.focus({ preventScroll: true });
      });
      panel.append(apply);
    } catch (error) {
      if (revision !== fixtureRevision) return;
      setText(
        status,
        message(
          error instanceof TestRunError && error.code === "TIMEOUT"
            ? "This check took too long and was stopped."
            : repeat
              ? "The two calls could not be checked."
              : "This mismatch could not be checked.",
        ),
      );
      trigger.disabled = false;
    }
  });
  panel.append(trigger, status);
}

/** @param {HTMLDivElement} row @param {number} captureCount */
function offerWholeInputAnchors(row, captureCount) {
  const panel = row.querySelector(".match-diagnosis");
  if (!(panel instanceof HTMLElement) || !compiled) return;
  const flags = compiled.flags;
  const rules = wholeInputRules(ui.rules.value, compiled);
  const revision = fixtureRevision;
  const summary = make(
    "p",
    "",
    message(
      "The copied regex matches part of this example. Entire string mode rejects that match.",
    ),
  );
  const check = make("button", "button quiet", message("Check input anchors"));
  check.type = "button";
  const status = make("p", "");
  status.setAttribute("role", "status");
  check.addEventListener("click", async () => {
    check.disabled = true;
    setText(status, message("Checking input anchors…"));
    try {
      const candidate = compile(rules, { flags });
      const results = await diagnosisRunner.run({
        source: candidate.source,
        flags: candidate.flags,
        mode: "search",
        cases: testCases,
        captureCount,
      });
      if (revision !== fixtureRevision) return;
      if (results.some(({ pass }) => !pass)) {
        setText(status, message("At least one example would change with input anchors."));
        return;
      }
      setText(
        status,
        message("Verified for all {count} examples in Search anywhere mode.", {
          count: results.length,
        }),
      );
      const apply = make("button", "button quiet", message("Add input anchors"));
      apply.type = "button";
      apply.addEventListener("click", () => {
        if (revision !== fixtureRevision) return;
        replaceRules(rules);
        hasEdits = true;
        compileRules(true);
        ui.rules.focus({ preventScroll: true });
      });
      panel.append(apply);
    } catch (error) {
      if (revision !== fixtureRevision) return;
      setText(
        status,
        message(
          error instanceof TestRunError && error.code === "TIMEOUT"
            ? "This check took too long and was stopped."
            : "Input anchors could not be checked for these rules.",
        ),
      );
      check.disabled = false;
    }
  });
  panel.append(summary, check, status);
}

async function updateTestResults() {
  fixtureRevision++;
  const current = compiled ?? direct;
  diagnosisRunner.cancel();
  reviewRunner.cancel();
  ui.reviewExamples.replaceChildren();
  ui.reviewExamplesStatus.textContent = "";
  ui.reviewExamplesButton.disabled = !compiled;
  ui.matchChangeSummary.replaceChildren();
  scheduleDraft();
  if (!ui.fixtureLinkOutput.hidden) {
    ui.fixtureLinkOutput.hidden = true;
    ui.fixtureLink.value = "";
    setText(ui.fixtureStatus, message("Workspace changed. Copy a new share link."));
    delete ui.fixtureStatus.dataset.state;
  }
  const rows = [...ui.testList.querySelectorAll(".test-row")].filter(
    (row) => row instanceof HTMLDivElement,
  );
  for (const row of rows) {
    row.querySelector(".match-change")?.replaceChildren();
    row.querySelector(".expectation-checks")?.replaceChildren();
    row.querySelector(".match-diagnosis")?.replaceChildren();
    const reason = row.querySelector(".failure-reason");
    if (reason instanceof HTMLElement) {
      reason.replaceChildren();
      reason.hidden = true;
    }
  }
  if (expectationErrors.size) {
    testRunner.cancel();
    rows.forEach((row, index) => {
      row.dataset.result = expectationErrors.has(testCases[index].id) ? "invalid" : "pending";
      setTestResult(row, message("Fix the expectation JSON to run the examples."));
    });
    setText(ui.testSummary, message("Fix the expectation JSON to run the examples."));
    ui.testSummary.dataset.state = "error";
    return;
  }
  const tooLong = testCases.map(({ text }) => text.length > MAX_EXAMPLE_TEXT_LENGTH);
  rows.forEach((row, index) => {
    const input = row.querySelector("textarea");
    input?.setAttribute("aria-invalid", String(tooLong[index]));
  });
  if (tooLong.includes(true)) {
    testRunner.cancel();
    rows.forEach((row, index) => {
      row.dataset.result = tooLong[index] ? "invalid" : "pending";
      setTestResult(
        row,
        message(
          tooLong[index]
            ? "Example too long. Limit: 2,048 UTF-16 code units."
            : "Shorten the oversized examples to run this example.",
        ),
      );
    });
    setText(ui.testSummary, message("Shorten examples to 2,048 UTF-16 code units or fewer."));
    ui.testSummary.dataset.state = "error";
    return;
  }
  if (!current || testCases.length === 0) {
    const invalidRules = ui.rules.getAttribute("aria-invalid") === "true";
    testRunner.cancel();
    rows.forEach((row) => {
      row.dataset.result = "pending";
      setTestResult(
        row,
        message(
          current
            ? "Add an example to check the pattern"
            : invalidRules
              ? "Fix the rules to run this example"
              : "Write rules to run this example",
        ),
      );
    });
    setText(
      ui.testSummary,
      message(
        current
          ? "Add a positive or negative example to check the pattern."
          : invalidRules
            ? "Fix the rules to run the examples."
            : "Write rules to run the examples.",
      ),
    );
    ui.testSummary.dataset.state = !current && invalidRules ? "error" : "neutral";
    return;
  }

  rows.forEach((row) => {
    row.dataset.result = "pending";
    setTestResult(row, message("Checking…"));
  });
  setText(ui.testSummary, message("Checking examples…"));
  ui.testSummary.dataset.state = "neutral";
  try {
    const { source, flags } = current;
    const mode = selectedMatchMode();
    const captures = current.segments.flatMap((segment) =>
      segment.kind === "group" && segment.edge === "start" && segment.capturing ? [segment] : [],
    );
    const required = compiled
      ? failureRequirements(ui.rules.value, flags)
      : { minimum: 0, literals: [] };
    const results = await testRunner.run({
      source,
      flags,
      mode,
      cases: testCases.map(({ id, text, expected, expect }) => ({
        id,
        text,
        expected,
        ...(expect ? { expect } : {}),
      })),
      captureCount: captures.length,
    });
    const byId = new Map(results.map((result) => [result.id, result]));
    const anchorExampleId = mode === "full" ? wholeInputAnchorExample(results) : undefined;
    const before =
      previousTestRun?.mode === mode &&
      (previousTestRun.source !== source || previousTestRun.flags !== flags)
        ? previousTestRun.samples
        : undefined;
    /** @type {Map<number, {text: string, actual: boolean}>} */
    const samples = new Map();
    let passed = 0;
    let changed = 0;
    rows.forEach((row, index) => {
      const sample = testCases[index];
      const evaluation = byId.get(sample.id);
      if (!evaluation) throw new Error(`No result was returned for example ${index + 1}.`);
      if (evaluation.pass) passed += 1;
      row.dataset.result = evaluation.pass ? "pass" : "fail";
      const range = evaluation.matchRange;
      setTestResult(
        row,
        message(
          range
            ? evaluation.actual
              ? "{symbol} Matched {value} at {position}"
              : "{symbol} Found {value} at {position}, not the entire string"
            : "{symbol} No match",
          {
            symbol: evaluation.pass ? "✓" : "!",
            value: range ? quoteText(testCases[index].text.slice(range.start, range.end)) : "",
            position: range?.start ?? 0,
          },
        ),
      );
      samples.set(sample.id, { text: sample.text, actual: evaluation.actual });
      const previous = before?.get(sample.id);
      const change = row.querySelector(".match-change");
      if (change && previous?.text === sample.text && previous.actual !== evaluation.actual) {
        setText(change, message(evaluation.actual ? "Now matches" : "No longer matches"));
        changed++;
      }
      renderMatchPreview(row, testCases[index].text, evaluation.matchRange);
      renderCaptureExplorer(row, evaluation, captures, testCases[index].text);
      const reason = explainMismatch(
        required,
        testCases[index].text,
        testCases[index].expected,
        evaluation,
      );
      const explanation = row.querySelector(".failure-reason");
      if (reason && explanation instanceof HTMLElement) {
        const values = { ...reason.values };
        if (typeof values.literal === "string") values.literal = quoteText(values.literal);
        setText(explanation, message(reason.key, values));
        explanation.hidden = false;
      }
      if (!evaluation.pass) offerDiagnosis(row, testCases[index], captures.length);
      else if (evaluation.id === anchorExampleId) offerWholeInputAnchors(row, captures.length);
      else if (evaluation.actual && /[gy]/u.test(flags))
        offerDiagnosis(row, testCases[index], captures.length, "repeat");
      const checks = row.querySelector(".expectation-checks");
      if (checks) {
        for (const [key, label] of [
          ["spans", "Exact spans"],
          ["captures", "Capture values"],
          ["replacement", "Replacement result"],
        ]) {
          const pass =
            evaluation.checks?.[
              /** @type {keyof import('./worker-protocol.d.ts').ExpectationChecks} */ (key)
            ];
          if (pass !== undefined)
            checks.append(
              make(
                "p",
                "",
                message(pass ? "✓ {check} agrees" : "! {check} differs", { check: message(label) }),
              ),
            );
        }
        if (evaluation.matchesTruncated)
          checks.append(
            make("p", "", message("More than 100 matches: exact match expectations cannot pass.")),
          );
        if (evaluation.replacement !== undefined) {
          checks.append(
            make(
              "p",
              "",
              message("Actual replacement ({count} UTF-16 units):", {
                count: evaluation.replacement.length,
              }),
            ),
          );
          const visible = evaluation.replacement.slice(0, 2048);
          checks.append(
            make(
              "code",
              "replacement-result",
              quoteText(visible) + (visible.length < evaluation.replacement.length ? "…" : ""),
            ),
          );
        }
      }
    });
    const focusedRowIndex = rows.findIndex((row) => row.contains(document.activeElement));
    const focusedResult = focusedRowIndex < 0 ? null : byId.get(testCases[focusedRowIndex].id);
    const focusedFeedback = focusedResult
      ? message(
          focusedResult.pass
            ? ". Example {index} matches the expected result."
            : ". Example {index} does not match the expected result.",
          { index: focusedRowIndex + 1 },
        )
      : "";
    setText(
      ui.testSummary,
      message("{passed} of {total} examples behave as expected{feedback}", {
        passed,
        total: testCases.length,
        feedback: focusedFeedback,
      }),
    );
    ui.testSummary.dataset.state = passed === testCases.length ? "success" : "error";
    if (changed)
      setText(
        ui.matchChangeSummary,
        message(
          changed === 1 ? "Match changed for 1 example." : "Match changed for {count} examples.",
          {
            count: changed,
          },
        ),
      );
    previousTestRun = { source, flags, mode, samples };
  } catch (error) {
    if (error instanceof TestRunError && error.code === "CANCELLED") return;
    rows.forEach((row) => {
      row.dataset.result = "pending";
      setTestResult(row, message("Testing stopped"));
    });
    setText(ui.testSummary, message(error instanceof Error ? error.message : String(error)));
    ui.testSummary.dataset.state = "error";
  }
}

function renderTests() {
  fixtureRevision++;
  const views = new Map(
    [...ui.testList.querySelectorAll(".test-row")].map((row) => {
      const input = row.querySelector("textarea");
      return [
        row.querySelector(".test-result")?.id,
        input
          ? {
              height: input.style.height,
              start: input.selectionStart,
              end: input.selectionEnd,
              direction: input.selectionDirection,
              top: input.scrollTop,
              left: input.scrollLeft,
              explorerOpen: row.querySelector(".capture-explorer")?.hasAttribute("open") ?? false,
              expectationOpen:
                row.querySelector(".expectation-editor")?.hasAttribute("open") ?? false,
            }
          : null,
      ];
    }),
  );
  ui.testList.replaceChildren();
  ui.addExample.disabled = testCases.length >= 100;
  for (const [index, sample] of testCases.entries()) {
    const number = index + 1;
    const row = make("div", "test-row");
    const input = make("textarea");
    input.spellcheck = false;
    input.autocomplete = "off";
    input.autocapitalize = "off";
    input.setAttribute("autocorrect", "off");
    input.value = sample.text;
    if (!exactCaseText.has(sample.id)) sample.text = input.value;
    input.rows = sample.text.split("\n", 3).length;
    const view = views.get(`example-result-${sample.id}`);
    input.style.height = view?.height ?? "";
    if (view) input.setSelectionRange(view.start, view.end, view.direction);
    setAttribute(input, "placeholder", message("Empty string"));
    setAttribute(input, "aria-label", message("Example {index} string", { index: number }));
    input.setAttribute(
      "aria-describedby",
      `example-limits example-result-${sample.id} example-change-${sample.id} example-reason-${sample.id}`,
    );
    input.addEventListener("input", () => {
      exactCaseText.delete(sample.id);
      sample.text = input.value;
      input.rows = sample.text.split("\n", 3).length;
      updateTestResults();
    });

    const expected = make("select");
    setAttribute(
      expected,
      "aria-label",
      message("Expected match result for example {index}", { index: number }),
    );
    expected.setAttribute(
      "aria-describedby",
      `example-result-${sample.id} example-change-${sample.id} example-reason-${sample.id}`,
    );
    for (const [value, label] of [
      ["true", "Should match"],
      ["false", "Should not match"],
    ]) {
      const option = make("option", "", message(label));
      option.value = value;
      expected.append(option);
    }
    expected.value = String(sample.expected);
    expected.addEventListener("change", () => {
      sample.expected = expected.value === "true";
      updateTestResults();
    });

    const result = make("span", "test-result");
    result.id = `example-result-${sample.id}`;
    const change = make("span", "match-change");
    change.id = `example-change-${sample.id}`;
    const preview = make("span", "match-preview");
    preview.hidden = true;
    preview.setAttribute("aria-hidden", "true");
    const feedback = make("div", "test-feedback");
    const reason = make("p", "failure-reason");
    reason.id = `example-reason-${sample.id}`;
    reason.hidden = true;
    feedback.append(result, change, preview, reason, make("div", "match-diagnosis"));
    const remove = make("button", "remove-example", "×");
    remove.type = "button";
    setAttribute(remove, "aria-label", message("Remove example {index}", { index: number }));
    remove.addEventListener("click", () => {
      hasEdits = true;
      expectationDrafts.delete(sample.id);
      expectationErrors.delete(sample.id);
      exactCaseText.delete(sample.id);
      testCases = testCases.filter((item) => item.id !== sample.id);
      renderTests();
      updateTestResults();
      const next =
        ui.testList.querySelectorAll("textarea")[Math.min(index, testCases.length - 1)] ??
        ui.addExample;
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    });
    const explorer = make("details", "capture-explorer");
    explorer.hidden = true;
    explorer.open = view?.explorerOpen ?? false;
    const advanced = make("details", "expectation-editor");
    advanced.open =
      view?.expectationOpen ?? (sample.expect !== undefined || !!expectationDrafts.get(sample.id));
    advanced.append(make("summary", "", message("Exact expectations")));
    const expectationId = `example-expectation-${sample.id}`;
    const label = make("label", "", message("Expected details (JSON)"));
    label.htmlFor = expectationId;
    const details = make("input", "expectation-input");
    details.id = expectationId;
    details.type = "text";
    details.spellcheck = false;
    details.autocomplete = "off";
    details.dir = "ltr";
    details.value =
      expectationDrafts.get(sample.id) ?? (sample.expect ? JSON.stringify(sample.expect) : "");
    const help = make(
      "p",
      "capture-note",
      message(
        "Optional JSON: spans are [start,end] pairs; captures are arrays in group-number order for each match. Use null for absence and an empty string for participation. Limit: 8,192 UTF-16 units.",
      ),
    );
    help.id = `${expectationId}-help`;
    const schema = make(
      "code",
      "replacement-result",
      '{"spans":[[0,1]],"captures":[["A","",null]],"replacement":{"template":"$1!","result":"A!"}}',
    );
    const replacementHelp = make(
      "p",
      "capture-note",
      message(
        "Replacement uses the original flags and JavaScript string replacement tokens. Search lists all matches even without g; replacement without g changes only the first match.",
      ),
    );
    const error = make("p", "expectation-error");
    error.id = `${expectationId}-error`;
    error.textContent = expectationErrors.get(sample.id) ?? "";
    details.setAttribute("aria-invalid", String(expectationErrors.has(sample.id)));
    details.setAttribute("aria-describedby", `${help.id} ${error.id}`);
    setAttribute(
      details,
      "aria-label",
      message("Expected details for example {index}", { index: number }),
    );
    details.addEventListener("input", () => {
      applyExpectationDraft(sample, details.value);
      error.textContent = expectationErrors.get(sample.id) ?? "";
      details.setAttribute("aria-invalid", String(expectationErrors.has(sample.id)));
      updateTestResults();
    });
    advanced.append(
      label,
      details,
      help,
      schema,
      replacementHelp,
      error,
      make("div", "expectation-checks"),
    );
    if (input.value !== sample.text)
      advanced.append(
        make(
          "p",
          "capture-note",
          message(
            "Imported line endings are preserved for testing and export. Editing the example field converts them to LF.",
          ),
        ),
      );
    row.append(input, expected, feedback, remove, advanced, explorer);
    ui.testList.append(row);
    if (view) {
      input.scrollTop = view.top;
      input.scrollLeft = view.left;
    }
  }
}

function currentFlags() {
  return (
    Object.entries(flagInputs)
      .filter(([, input]) => input.checked)
      .map(([flag]) => flag)
      .join("") + ui.unicodeMode.value
  );
}

function currentFixtureText() {
  if (expectationErrors.size) throw new Error("Fix the expectation JSON to run the examples.");
  const fixture = {
    format: "regex-for-humans-tests",
    version: 1,
    rules: ui.rules.value,
    flags: currentFlags().split("").sort().join(""),
    mode: selectedMatchMode(),
    cases: testCases.map(({ text, expected, expect }) => ({
      text,
      expected,
      ...(expect ? { expect } : {}),
    })),
  };
  const text = `${JSON.stringify(fixture, null, 2)}\n`;
  parseFixture(text);
  return text;
}

/** @param {TestCase} sample @param {string} text */
function applyExpectationDraft(sample, text) {
  expectationDrafts.set(sample.id, text);
  try {
    const expect = parseExpectation(text);
    if (expect === undefined) delete sample.expect;
    else sample.expect = expect;
    expectationErrors.delete(sample.id);
  } catch (cause) {
    expectationErrors.set(sample.id, cause instanceof Error ? cause.message : String(cause));
  }
}

/** @param {import('./fixtures.js').TestFixture|import('./fixtures.js').WorkshopDraft} fixture */
function applyFixture(fixture) {
  hasEdits = true;
  replaceRules(fixture.rules);
  for (const [flag, input] of Object.entries(flagInputs))
    input.checked = fixture.flags.includes(flag);
  ui.unicodeMode.value = fixture.flags.includes("v") ? "v" : "u";
  ui.matchMode.value = fixture.mode;
  expectationDrafts.clear();
  expectationErrors.clear();
  exactCaseText.clear();
  testCases = fixture.cases.map((item) => {
    /** @type {TestCase} */
    const sample = { id: nextTestId++, text: item.text, expected: item.expected };
    if ("expectation" in item) applyExpectationDraft(sample, item.expectation);
    else if (item.expect) sample.expect = item.expect;
    return sample;
  });
  if (fixture.format === "regex-for-humans-draft") {
    showPatternReport();
  }
  for (const sample of testCases) exactCaseText.add(sample.id);
  setScenarioSelection(null);
  renderTests();
  compileRules(
    false,
    fixture.format === "regex-for-humans-draft" ? fixture.clipboardForm : undefined,
  );
}

function pauseDraft() {
  window.clearTimeout(draftTimer);
  draftTimer = 0;
  ui.draftSave.checked = false;
  setText(
    ui.draftStatus,
    message("Draft changed in another tab. Saving paused; current work is unchanged."),
  );
  ui.draftStatus.dataset.state = "error";
}

function draftFieldExceedsLimit() {
  return ui.rules.value.length >= fixtureLimit || workspaceInput.value.length >= fixtureLimit;
}

/** @param {string} error */
function reportDraftError(error) {
  setText(
    ui.draftStatus,
    message("Draft not saved: {error}. Current work and the last saved draft are unchanged.", {
      error: message(error),
    }),
  );
  ui.draftStatus.dataset.state = "error";
}

function saveDraft() {
  window.clearTimeout(draftTimer);
  draftTimer = 0;
  if (!ui.draftSave.checked) return;
  if (draftFieldExceedsLimit()) {
    reportDraftError("Draft exceeds the 4 MiB limit.");
    return;
  }
  try {
    if (localStorage.getItem(draftStorageKey) !== savedDraftText) {
      pauseDraft();
      return;
    }
    const text = JSON.stringify({
      format: "regex-for-humans-draft",
      version: 1,
      rules: ui.rules.value,
      flags: currentFlags().split("").sort().join(""),
      mode: selectedMatchMode(),
      reverseRegex: workspaceInput.value.slice(0, REGEX_LITERAL_INPUT_LIMIT),
      clipboardForm,
      example: new URLSearchParams(window.location.search).get("example"),
      cases: testCases.map((sample) => ({
        text: sample.text,
        expected: sample.expected,
        expectation:
          expectationDrafts.get(sample.id) ?? (sample.expect ? JSON.stringify(sample.expect) : ""),
      })),
    });
    parseDraft(text);
    if (text !== savedDraftText) localStorage.setItem(draftStorageKey, text);
    savedDraftText = text;
    setText(ui.draftStatus, message("Draft saved in this browser."));
    delete ui.draftStatus.dataset.state;
  } catch (error) {
    reportDraftError(error instanceof Error ? error.message : String(error));
  }
}

function scheduleDraft() {
  if (!ui.draftSave.checked) return;
  window.clearTimeout(draftTimer);
  if (draftFieldExceedsLimit()) {
    draftTimer = 0;
    reportDraftError("Draft exceeds the 4 MiB limit.");
    return;
  }
  draftTimer = window.setTimeout(saveDraft, 300);
  if (ui.draftStatus.dataset.state !== "pending") {
    setText(ui.draftStatus, message("Draft has unsaved changes."));
    ui.draftStatus.dataset.state = "pending";
  }
}

function initializeDraft(preserveSavedDraft = false) {
  ui.draftSave.checked = false;
  ui.draftSave.disabled = false;
  try {
    savedDraftText = localStorage.getItem(draftStorageKey);
    if (savedDraftText === null || preserveSavedDraft) return;
    const draft = parseDraft(savedDraftText);
    const requested = new URLSearchParams(window.location.search).get("example");
    const restore = !hasEdits && (!requested || requested === draft.example);
    if (restore) {
      applyFixture(draft);
      if (draft.reverseRegex && draft.reverseRegex !== workspaceInput.value) {
        // Rules that were still being written stay as they were saved.
        syncedInput = `${workspaceKind.value} ${draft.reverseRegex}`;
        reader.show(draft.reverseRegex, sampleInput.value);
      }
      setText(ui.draftStatus, message("Restored saved draft. Review the rules and examples."));
      openTool("rules", "tests", "share");
    } else setText(ui.draftStatus, message("Draft saving is enabled in this browser."));
    ui.draftSave.checked = true;
    if (!restore && hasEdits) scheduleDraft();
  } catch (error) {
    setText(
      ui.draftStatus,
      message("Saved draft unavailable: {error}. Current work is unchanged.", {
        error: error instanceof Error ? message(error.message) : String(error),
      }),
    );
    ui.draftStatus.dataset.state = "error";
  }
}

function loadSharedFixture() {
  const fixture = readFixtureLink(window.location.hash);
  if (!fixture) return false;
  applyFixture(fixture);
  setText(
    ui.fixtureStatus,
    message("Loaded {count} shared examples.", { count: fixture.cases.length }),
  );
  delete ui.fixtureStatus.dataset.state;
  ui.fixtureLoadLink.hidden = true;
  openTool("rules", "tests", "share");
  return true;
}

function noticeSharedLink() {
  ui.fixtureLoadLink.hidden = !window.location.hash.startsWith("#tests=");
  if (!ui.fixtureLoadLink.hidden) {
    openTool("share");
    setText(
      ui.fixtureStatus,
      message("Load the shared link to replace the current rules and examples."),
    );
    delete ui.fixtureStatus.dataset.state;
  }
}

/** @param {unknown} error */
function fixtureError(error) {
  setText(
    ui.fixtureStatus,
    message("Fixture unavailable: {error}", {
      error: error instanceof Error ? message(error.message) : String(error),
    }),
  );
  ui.fixtureStatus.dataset.state = "error";
}

/** @type {{source: string, flags: string, start: number, end: number, choices: ReturnType<typeof ruleCompletions>} | null} */
let completion = null;
let composingRules = false;

function closeCompletions(restoreFocus = false) {
  ui.completions.hidden = true;
  ui.completeRule.setAttribute("aria-expanded", "false");
  ui.completionChoice.replaceChildren();
  ui.completionPreview.replaceChildren();
  ui.completionPreviewField.hidden = true;
  completion = null;
  if (restoreFocus) ui.rules.focus();
}

function showCompletionPreview() {
  const choice = completion?.choices[ui.completionChoice.selectedIndex];
  ui.completionPreviewField.hidden = !choice;
  ui.completionPreview.textContent = choice?.preview ?? choice?.text ?? "";
  const label = ui.completionPreviewField.querySelector("span");
  if (label) setText(label, message(choice?.preview ? "Proposed rules:" : "Suggested rule:"));
}

function showCompletions() {
  closeCompletions();
  const source = ui.rules.value;
  const flags = currentFlags();
  const start = ui.rules.selectionStart;
  const end = ui.rules.selectionEnd;
  const choices = composingRules || start !== end ? [] : ruleCompletions(source, start, { flags });
  completion = { source, flags, start, end, choices };
  for (const [index, choice] of choices.entries()) {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = choice.text;
    ui.completionChoice.append(option);
  }
  ui.completionChoice.selectedIndex = choices.length ? 0 : -1;
  showCompletionPreview();
  ui.completionChoice.hidden = !choices.length;
  ui.completionApply.disabled = !choices.length;
  setText(
    ui.completionStatus,
    message(
      choices.length
        ? choices.length === 1
          ? "1 validated suggestion."
          : "{count} validated suggestions."
        : "No validated suggestions. Use one cursor in a supported rule or quoted reference, outside comments, and fix other rule errors first.",
      { count: choices.length },
    ),
  );
  ui.completions.hidden = false;
  ui.completeRule.setAttribute("aria-expanded", "true");
  (choices.length ? ui.completionChoice : ui.completionClose).focus();
}

function applyCompletion() {
  const choice = completion?.choices[ui.completionChoice.selectedIndex];
  if (
    !completion ||
    !choice ||
    completion.source !== ui.rules.value ||
    completion.flags !== currentFlags() ||
    completion.start !== ui.rules.selectionStart ||
    completion.end !== ui.rules.selectionEnd
  ) {
    closeCompletions(true);
    return;
  }
  replaceRules(choice.rules);
  ui.rules.setSelectionRange(choice.caret, choice.caret);
  hasEdits = true;
  fixtureRevision++;
  setScenarioSelection(null);
  compileRules(true);
  ui.rules.focus();
  followSourceCursor();
}

function hidePatternChange() {
  ui.patternChange.hidden = true;
  ui.patternChangeBefore.replaceChildren();
  ui.patternChangeAfter.replaceChildren();
}

function copyButtonLabel() {
  if (clipboardForm === "constructor") return message("Copy RegExp constructor");
  if (clipboardForm === "python") return message("Copy Python string");
  return message("Copy regex");
}

/** @param {boolean} [compareEdit] @param {typeof clipboardForm} [importedForm] */
function compileRules(compareEdit = false, importedForm) {
  if (!compareEdit) {
    clipboardForm = importedForm;
    lastValidPattern = "";
    hidePatternChange();
  }
  resetExtraction();
  resetReplacement();
  closeCompletions();
  ui.builderFeedback.textContent = "";
  diagramSVG = "";
  reviewResult = null;
  selectedRule = null;
  visibleRule = null;
  ui.ruleFocus.hidden = true;
  delete ui.rules.dataset.highlight;
  ui.diagramViewport.replaceChildren();
  if (ui.reverseFeedback.dataset.state === "success") {
    ui.reverseFeedback.hidden = true;
    ui.reverseFeedback.textContent = "";
  }
  window.clearTimeout(copyFeedbackTimer);
  setText(ui.copy, copyButtonLabel());
  ui.copyHint.hidden = true;
  ui.copyFallback.hidden = true;
  ui.copyFallback.value = "";
  copyText = undefined;
  const rules = ui.rules.value;
  renderedRules = rules;
  if (!readingInput) direct = null;
  /** @type {CompileError|null} */
  let ruleError = null;
  if (rules.length > LIMITS.sourceLength) setText(ui.ruleCount, message("Over limit"));
  else {
    const ruleCount = splitLines(rules).filter(
      (line) => line.trim() && !line.trim().startsWith("#"),
    ).length;
    setText(
      ui.ruleCount,
      message(ruleCount === 1 ? "{count} rule" : "{count} rules", { count: ruleCount }),
    );
  }
  try {
    compiled = compile(rules, { flags: currentFlags() });
    const pattern = `/${compiled.source}/${compiled.flags}`;
    if (lastValidPattern && lastValidPattern !== pattern) {
      renderTextChange(ui.patternChangeBefore, ui.patternChangeAfter, lastValidPattern, pattern);
      ui.patternChange.hidden = false;
    }
    lastValidPattern = pattern;
    segmentColors = colorKeys(compiled.segments);
    ui.output.replaceChildren(document.createTextNode("/"));
    appendColoredSource(0, compiled.source.length);
    ui.output.append(document.createTextNode(`/${compiled.flags}`));
    setText(ui.flagsSummary, flagsDescription(compiled.flags));
    copyText = copyPatternInForm(compiled, rules, clipboardForm ?? "");
    ui.copy.disabled = copyText === undefined;
    ui.copyHint.hidden = copyText !== undefined;
    setCompileState("Compiled", "success");
    setDiagnostic("");
    ui.patternReading.textContent = readCompiled(compiled)?.summary ?? "";
    renderTrace(compiled.segments);
    showCompiled(pattern);
  } catch (error) {
    ui.patternReading.textContent = "";
    if (error instanceof CompileError && error.code !== "EMPTY_SOURCE") ruleError = error;
    compiled = null;
    hidePatternChange();
    ui.copy.disabled = true;
    if (error instanceof CompileError && error.code === "EMPTY_SOURCE") {
      setText(ui.output, message("Select a recipe or write a rule"));
      setText(ui.flagsSummary, message("Unicode mode always on"));
      setCompileState("Ready", "neutral");
      setDiagnostic("");
    } else {
      setText(ui.output, message("No pattern generated"));
      if (!readingInput)
        setText(
          workspaceStatus,
          message("The rules have an error. This is the last regex that worked."),
        );
      setText(ui.flagsSummary, message("Fix the instruction shown below"));
      setCompileState("Needs a fix", "error");
      setDiagnostic(
        error instanceof CompileError
          ? message("Line {line}, column {column}: {error}{hint}", {
              line: error.line,
              column: error.column,
              error: error.message,
              hint: error.hint ? `\n${error.hint}` : "",
            })
          : message("Unexpected compiler error: {error}", {
              error: error instanceof Error ? error.message : String(error),
            }),
        true,
      );
      if (error instanceof CompileError) {
        const jump = make("button", "button quiet", message("Go to error"));
        jump.type = "button";
        jump.addEventListener("click", () => selectLine(error.line, error.column, error.endColumn));
        ui.diagnostic.append(jump);
        const recipe = recipeForPrompt(scenarios, rules);
        if (recipe) {
          const use = make(
            "button",
            "button quiet",
            message("Load recipe and examples: {recipe}", { recipe: message(recipe.title) }),
          );
          use.type = "button";
          use.addEventListener("click", () => {
            useScenario(recipe);
            ui.rules.focus();
          });
          ui.diagnostic.append(use);
        }
      }
    }
    renderTrace(null);
  }
  ui.fixtureMarkdown.disabled = !compiled;
  updateSyntax(rules, ruleError);
  renderGroupEditor();
  renderReview();
  renderDiagram();
  renderExport();
  updateTestResults();
}

/** @param {string|null} id */
function setScenarioSelection(id) {
  selectedScenarioId = id;
  setText(ui.recipeNote, message(scenarios.find((scenario) => scenario.id === id)?.note ?? ""));
  ui.recipeNote.hidden = !ui.recipeNote.textContent;
  for (const button of ui.examples.querySelectorAll("button")) {
    button.setAttribute("aria-current", String(button.dataset.scenario === id));
  }
}

/** @param {ProductScenario} scenario */
function useScenario(scenario) {
  expectationDrafts.clear();
  expectationErrors.clear();
  exactCaseText.clear();
  setScenarioSelection(scenario.id);
  replaceRules(scenario.rules);
  ui.rules.setSelectionRange(0, 0);
  ui.rules.scrollTop = 0;
  for (const [flag, input] of Object.entries(flagInputs))
    input.checked = scenario.flags.includes(flag);
  ui.unicodeMode.value = scenario.flags.includes("v") ? "v" : "u";
  ui.matchMode.value = scenario.matchMode;
  testCases = [
    ...scenario.positive.map((text, index) => ({
      id: nextTestId++,
      text,
      expected: true,
      expect: readExpectation(scenario.expectations?.[index]),
    })),
    ...scenario.negative.map((text) => ({ id: nextTestId++, text, expected: false })),
  ];
  // Exact expectations describe the original sample, including its line endings.
  for (const sample of testCases)
    if (sample.expect && sample.text.length <= MAX_EXAMPLE_TEXT_LENGTH)
      exactCaseText.add(sample.id);
  sampleInput.value = scenario.positive[0] ?? "";
  const url = new URL(window.location.href);
  url.searchParams.set("example", scenario.id);
  if (url.hash.startsWith("#tests=")) url.hash = "";
  window.history.replaceState(null, "", url);
  ui.fixtureLoadLink.hidden = true;
  renderTests();
  compileRules();
  ui.trace.scrollTop = 0;
  ui.output.parentElement?.scrollTo({ left: 0, behavior: "instant" });
}

function renderScenarioButtons() {
  ui.examples.replaceChildren();
  const visible = filterRecipes(
    scenarios,
    ui.recipeSearch.value,
    ui.recipeCategory.value,
    ui.recipeLevel.value,
    ui.language.value,
  );
  setText(
    ui.recipeResults,
    message("{count} of {total} recipes", { count: visible.length, total: scenarios.length }),
  );
  ui.recipeClear.disabled =
    !ui.recipeSearch.value && !ui.recipeCategory.value && !ui.recipeLevel.value;
  visible.forEach((scenario) => {
    const button = make("button", "example-button");
    button.type = "button";
    button.dataset.scenario = scenario.id;
    button.setAttribute("aria-current", String(scenario.id === selectedScenarioId));
    setAttribute(
      button,
      "aria-description",
      message(levels.find(([id]) => id === scenario.level)?.[1] ?? ""),
    );
    button.append(
      make("span", "example-number", String(scenarios.indexOf(scenario) + 1).padStart(2, "0")),
    );
    const title = make("span", "example-title", message(scenario.title));
    const level = make(
      "span",
      "example-level",
      message(levels.find(([id]) => id === scenario.level)?.[1] ?? ""),
    );
    level.setAttribute("aria-hidden", "true");
    title.append(level);
    button.append(title);
    button.addEventListener("click", () => useScenario(scenario));
    ui.examples.append(button);
  });
  if (!visible.length)
    ui.examples.append(make("p", "recipe-empty", message("No recipes match. Try fewer filters.")));
}

ui.recipeFilters.addEventListener("submit", (event) => event.preventDefault());
ui.recipeSearch.addEventListener("input", renderScenarioButtons);
ui.recipeCategory.addEventListener("change", renderScenarioButtons);
ui.recipeLevel.addEventListener("change", renderScenarioButtons);
ui.language.addEventListener("change", () => {
  if (scenarios.length) renderScenarioButtons();
});
ui.recipeClear.addEventListener("click", () => {
  ui.recipeSearch.value = "";
  ui.recipeCategory.value = "";
  ui.recipeLevel.value = "";
  renderScenarioButtons();
  ui.recipeSearch.focus();
});

const workspaceLabels = {
  regex: "Edit as rules",
  rules: "Turn these rules into a regex",
  recipe: "Look for a recipe",
};
/** What the main field holds. @returns {keyof typeof workspaceLabels} */
function entryKind() {
  const chosen = workspaceKind.value;
  if (chosen === "rules" || chosen === "recipe") return chosen;
  return chosen === "auto" ? inferEntry(workspaceInput.value.trim(), currentFlags()) : "regex";
}
for (const [value, label] of [
  ["rules", "English rules"],
  ["recipe", "Recipe search"],
]) {
  const option = make("option", "", message(label));
  option.value = value;
  workspaceKind.append(option);
}

/** The capturing groups of a pattern that has no rules. @param {string} source */
function captureSegments(source) {
  const groups = [];
  let inClass = false;
  for (let index = 0; index < source.length; index++) {
    if (source[index] === "\\") index++;
    else if (source[index] === "[") inClass = true;
    else if (source[index] === "]") inClass = false;
    else if (source[index] === "(" && !inClass) {
      const name = /^\(\?<([^=!>][^>]*)>/u.exec(source.slice(index))?.[1];
      if (name || source[index + 1] !== "?")
        groups.push({ kind: "group", edge: "start", capturing: true, name, id: groups.length });
    }
  }
  return groups;
}

let readingInput = false;
let syncTimer = 0;
/** What the tools hold already, so the same regex is not translated twice. */
let syncedInput = "";
/** Give the regex of the main field to the tools, as rules when it has some. */
function syncTools() {
  window.clearTimeout(syncTimer);
  const text = workspaceInput.value;
  const { opened } = reader;
  const key = `${workspaceKind.value} ${text}`;
  if (!opened || key === syncedInput) return;
  syncedInput = key;
  hasEdits = true;
  showPatternReport();
  ui.reverseError.hidden = true;
  reverseErrorPosition = null;
  /** @type {number|undefined} */
  let literalOffset;
  readingInput = true;
  try {
    const { flavor } = opened.reading;
    /** @type {ReturnType<typeof parseRegexClipboard>|null} */
    let pasted = null;
    try {
      pasted = parseRegexClipboard(text);
    } catch {
      // Other languages have their own reader.
    }
    const native = pasted && (flavor === "javascript" || pasted.form.startsWith("python-"));
    if (native && pasted?.form === "literal") literalOffset = pasted.offset;
    const pattern = runnable(opened.reading);
    if (!native && !pattern) throw new Error(opened.reading.notes.at(-1)?.message);
    const regex =
      native && pasted ? pasted.regex : new RegExp(pattern?.source ?? "", pattern?.flags);
    direct = /** @type {any} */ ({
      source: regex.source,
      flags: regex.flags,
      segments: captureSegments(regex.source),
    });
    const translated = regexToRules(regex);
    const form = pasted?.form ?? "";
    const clipboard =
      form === "constructor" ? form : form.startsWith("python-") ? "python" : undefined;
    loadPatternRules(translated.rules, translated.flags, clipboard);
    ui.trace.scrollTop = 0;
    ui.output.parentElement?.scrollTo({ left: 0, behavior: "instant" });
    ui.reverseFeedback.dataset.state = "success";
    setText(
      ui.reverseFeedback,
      message(translated.warning ?? "Translated. Review the rules and test your examples."),
    );
    ui.reverseFeedback.hidden = !translated.warning && form !== "python-named";
  } catch (error) {
    loadPatternRules("", currentFlags());
    const hint = error instanceof CompileError && error.hint ? ` ${error.hint}` : "";
    const reason =
      error instanceof CompileError
        ? message("Column {column}: {error}{hint}", {
            column: error.column,
            error: error.message,
            hint,
          })
        : String(error instanceof Error ? error.message : error);
    ui.reverseFeedback.dataset.state = "error";
    setText(
      ui.reverseFeedback,
      message(
        direct
          ? "This regex cannot be written as rules. {reason} Tests, replacement and extraction still work."
          : "{reason}",
        { reason },
      ),
    );
    ui.reverseFeedback.hidden = false;
    showPatternReport(text);
    if (
      literalOffset !== undefined &&
      error instanceof CompileError &&
      error.code === "UNSUPPORTED_REGEX"
    ) {
      reverseErrorPosition = literalOffset + error.column;
      ui.reverseError.hidden = false;
    }
  } finally {
    readingInput = false;
  }
}

/** The rules made a new regex: show it at the top. @param {string} pattern */
function showCompiled(pattern) {
  setText(workspaceStatus, "");
  if (readingInput) return;
  ui.reverseFeedback.hidden = true;
  ui.reverseFeedback.textContent = "";
  ui.reverseError.hidden = true;
  reverseErrorPosition = null;
  showPatternReport();
  syncedInput = `auto ${pattern}`;
  reader.show(pattern);
}

/** @param {ReturnType<typeof mountReader>["opened"]} opened @param {string} text */
function onRead(opened, text) {
  const kind = text.trim() ? entryKind() : "regex";
  const long = text.length > REGEX_LITERAL_INPUT_LIMIT;
  setText(workspaceOpen, message(workspaceLabels[kind]));
  workspaceOpen.disabled = !text.trim() || long || (kind === "regex" && !opened);
  copyLink.disabled = !opened;
  setText(
    workspaceStatus,
    long
      ? message("This input is too long to open.")
      : text.trim() && kind !== "regex"
        ? message(
            kind === "rules" ? "These are English rules." : "This may be the name of a recipe.",
          )
        : "",
  );
  if (syncedInput !== `${workspaceKind.value} ${text}`) {
    ui.reverseFeedback.hidden = true;
    ui.reverseError.hidden = true;
  }
  scheduleDraft();
  window.clearTimeout(syncTimer);
  if (!long) syncTimer = window.setTimeout(() => syncTools(), 250);
}
/** @type {(text: string, values?: Record<string, string|number>) => string} */
const say = (text, values) => message(text, values)();
const readerRoot = requiredElement("reader", HTMLElement);
const reader = mountReader(readerRoot, {
  say,
  language: ui.language.value,
  isRegex: () => entryKind() === "regex",
  onRead,
});
ui.language.addEventListener("change", () => reader.speak(ui.language.value));
workspaceInput.addEventListener("input", () => askForStar(readerRoot, say), { once: true });
// The first click on the example selects it, so that a paste replaces it.
workspaceInput.addEventListener("focus", () => !hasEdits && workspaceInput.select(), {
  once: true,
});
sampleInput.addEventListener("input", (event) => event.stopPropagation());
workspaceInput.addEventListener("keydown", (event) => {
  if (
    event.key === "Enter" &&
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    !event.isComposing
  ) {
    event.preventDefault();
    workspace.requestSubmit();
  }
});
workspace.addEventListener("submit", (event) => {
  event.preventDefault();
  const kind = entryKind();
  const text = workspaceInput.value;
  if (text.length > REGEX_LITERAL_INPUT_LIMIT) return;
  if (kind === "regex") {
    syncTools();
    // Without rules there is nothing to open; the reason is under the button.
    if (!ui.reverseFeedback.hidden && ui.reverseFeedback.dataset.state === "error") return;
    openTool("rules");
    ui.trace.scrollTop = 0;
    ui.output.parentElement?.scrollTo({ left: 0, behavior: "instant" });
    selectText(ui.rules, 0, 0);
  } else if (kind === "rules") {
    replaceRules(text);
    setScenarioSelection(null);
    compileRules();
    openTool("rules");
    ui.rules.focus();
  } else {
    const recipe = recipeForPrompt(scenarios, text);
    if (recipe) {
      useScenario(recipe);
      openTool("rules", "tests");
      ui.rules.focus();
    } else {
      openTool("recipes");
      ui.recipeSearch.value = text.trim().slice(0, 128);
      ui.recipeCategory.value = "";
      ui.recipeLevel.value = "";
      renderScenarioButtons();
      ui.recipeSearch.focus();
    }
  }
});
copyLink.addEventListener("click", async () => {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = readingFragment(
    workspaceInput.value,
    sampleInput.value.slice(0, 2048),
    reader.opened?.reading.detected === "chosen" ? workspaceKind.value : "auto",
  );
  try {
    if (url.hash.length > shareLinkLimit) throw new RangeError();
    await writeClipboard(url.href);
    setText(copyLink, message("Copied"));
  } catch {
    setText(copyLink, message("Copying was blocked"));
  }
  window.setTimeout(() => setText(copyLink, message("Copy link")), 1600);
});
initializeCompare(
  requiredElement("compare-form", HTMLFormElement),
  () => reader.opened && { input: workspaceInput.value, flavor: reader.opened.reading.flavor },
  () => ui.language.value,
);

document.addEventListener("input", (event) => {
  if (
    replacingRules ||
    (event.target instanceof Element && event.target.closest(".text-tool, .pattern-report"))
  )
    return;
  if (
    event.target !== ui.language &&
    event.target !== ui.theme &&
    event.target !== ui.explanationMode &&
    event.target !== ui.builderKind &&
    event.target !== ui.completionChoice &&
    event.target !== workspaceInput &&
    event.target !== sampleInput &&
    event.target !== workspaceKind &&
    event.target !== ui.recipeSearch &&
    event.target !== ui.recipeCategory &&
    event.target !== ui.recipeLevel &&
    event.target !== ui.draftSave &&
    event.target !== ui.fixtureFile
  ) {
    hasEdits = true;
    fixtureRevision++;
  }
});
ui.fixtureImport.addEventListener("click", () => ui.fixtureFile.click());
ui.fixtureLoadLink.addEventListener("click", () => {
  try {
    loadSharedFixture();
  } catch (error) {
    fixtureError(error);
  }
});
window.addEventListener("hashchange", noticeSharedLink);
ui.fixtureFile.addEventListener("change", async () => {
  const file = ui.fixtureFile.files?.[0];
  ui.fixtureFile.value = "";
  if (!file) return;
  const revision = ++fixtureRevision;
  try {
    if (file.size > fixtureLimit) throw new RangeError("Test fixture exceeds the 4 MiB limit.");
    const fixture = parseFixture(await file.text());
    if (revision !== fixtureRevision) {
      setText(
        ui.fixtureStatus,
        message("Import cancelled because the workshop changed. Choose the file again."),
      );
      return;
    }
    applyFixture(fixture);
    setText(
      ui.fixtureStatus,
      message("Imported {count} examples. Review the rules and test results.", {
        count: fixture.cases.length,
      }),
    );
    delete ui.fixtureStatus.dataset.state;
  } catch (error) {
    if (revision === fixtureRevision) fixtureError(error);
  }
});
ui.fixtureExport.addEventListener("click", () => {
  try {
    downloadText(currentFixtureText(), "regex-tests.json", "application/json");
    setText(ui.fixtureStatus, message("Test fixture download started."));
    delete ui.fixtureStatus.dataset.state;
  } catch (error) {
    fixtureError(error);
  }
});
ui.fixtureMarkdown.addEventListener("click", () => {
  try {
    const report = createMarkdownReport(
      currentFixtureText(),
      document.querySelector(".build-label")?.textContent ?? "DEVELOPMENT BUILD",
    );
    downloadText(report, "regex-report.md", "text/markdown;charset=utf-8");
    setText(ui.fixtureStatus, message("Markdown report download started."));
    delete ui.fixtureStatus.dataset.state;
  } catch (error) {
    fixtureError(error);
  }
});
ui.fixtureShare.addEventListener("click", async () => {
  const request = ++shareSequence;
  ui.fixtureLinkOutput.hidden = true;
  ui.fixtureLink.value = "";
  try {
    const link = createFixtureLink(currentFixtureText(), window.location.href);
    const revision = fixtureRevision;
    const focused = document.activeElement;
    const ready = message("Share link ready.");
    ui.fixtureLink.value = link;
    ui.fixtureLinkOutput.hidden = false;
    setText(ui.fixtureStatus, ready);
    delete ui.fixtureStatus.dataset.state;
    try {
      await writeClipboard(link);
      if (
        request !== shareSequence ||
        revision !== fixtureRevision ||
        ui.fixtureStatus.textContent !== ready()
      )
        return;
      setText(ui.fixtureStatus, message("Share link copied."));
    } catch {
      if (
        request !== shareSequence ||
        revision !== fixtureRevision ||
        ui.fixtureStatus.textContent !== ready()
      )
        return;
      if (document.activeElement === focused) {
        ui.fixtureLink.focus();
        ui.fixtureLink.select();
      }
      setText(
        ui.fixtureStatus,
        message("Clipboard unavailable. Select the share link and use your copy shortcut."),
      );
    }
  } catch (error) {
    fixtureError(error);
  }
});
ui.fixtureSave.addEventListener("click", () => {
  try {
    localStorage.setItem(fixtureStorageKey, currentFixtureText());
    setText(
      ui.fixtureStatus,
      message("Tests saved in this browser. Export JSON for a durable copy."),
    );
    delete ui.fixtureStatus.dataset.state;
  } catch (error) {
    fixtureError(error);
  }
});
ui.fixtureRestore.addEventListener("click", () => {
  try {
    const text = localStorage.getItem(fixtureStorageKey);
    if (text === null) {
      setText(ui.fixtureStatus, message("No saved test fixture in this browser."));
      delete ui.fixtureStatus.dataset.state;
      return;
    }
    const fixture = parseFixture(text);
    applyFixture(fixture);
    setText(
      ui.fixtureStatus,
      message("Restored {count} saved examples.", { count: fixture.cases.length }),
    );
    delete ui.fixtureStatus.dataset.state;
  } catch (error) {
    fixtureError(error);
  }
});
ui.draftSave.addEventListener("change", () => {
  window.clearTimeout(draftTimer);
  draftTimer = 0;
  try {
    if (ui.draftSave.checked) {
      savedDraftText = localStorage.getItem(draftStorageKey);
      saveDraft();
    } else {
      localStorage.removeItem(draftStorageKey);
      savedDraftText = null;
      setText(ui.draftStatus, message("Draft saving is off; the saved draft was removed."));
      delete ui.draftStatus.dataset.state;
    }
  } catch {
    setText(
      ui.draftStatus,
      message("Draft storage unavailable. The saved draft could not be read or removed."),
    );
    ui.draftStatus.dataset.state = "error";
  }
});
window.addEventListener("pagehide", () => {
  if (draftTimer) saveDraft();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && draftTimer) saveDraft();
});
window.addEventListener("storage", (event) => {
  if (
    ui.draftSave.checked &&
    (event.key === draftStorageKey || event.key === null) &&
    event.newValue !== savedDraftText
  )
    pauseDraft();
});
ui.rules.addEventListener("input", () => {
  // A multiline paste can repeat input events for the same completed value.
  if (replacingRules || ui.rules.value === renderedRules) return;
  setScenarioSelection(scenarios.find(({ rules }) => rules === ui.rules.value)?.id ?? null);
  compileRules(true);
});
ui.rules.addEventListener("keyup", followSourceCursor);
ui.completeRule.addEventListener("click", showCompletions);
ui.completionChoice.addEventListener("change", showCompletionPreview);
ui.completionApply.addEventListener("click", applyCompletion);
ui.completionClose.addEventListener("click", () => closeCompletions(true));
ui.completions.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    closeCompletions(true);
  } else if (event.key === "Enter" && event.target === ui.completionChoice) {
    event.preventDefault();
    applyCompletion();
  }
});
ui.rules.addEventListener("compositionstart", () => {
  composingRules = true;
  closeCompletions();
});
ui.rules.addEventListener("compositionend", () => {
  composingRules = false;
});
ui.rules.addEventListener("keydown", (event) => {
  if (
    event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    event.code === "Space" &&
    !event.isComposing &&
    !composingRules
  ) {
    event.preventDefault();
    showCompletions();
  } else closeCompletions();
});
ui.completeRule.disabled = false;
ui.rules.addEventListener("mouseup", followSourceCursor);
ui.rules.addEventListener("scroll", highlightSourceRow);
new ResizeObserver(highlightSourceRow).observe(ui.rules);
ui.diagram.addEventListener("toggle", renderDiagram);
ui.review.addEventListener("toggle", renderReview);
ui.reviewExamplesButton.addEventListener("click", checkReviewExamples);
ui.diagramScale.addEventListener("change", () => {
  ui.diagramViewport.dataset.scale = ui.diagramScale.value;
});
ui.diagramViewport.addEventListener("pointerover", (event) => {
  const node = event.target instanceof Element ? event.target.closest("[data-diagram-key]") : null;
  if (node) showRule(ruleFromElement(node));
});
ui.diagramViewport.addEventListener("pointerleave", () => showRule(selectedRule));
ui.diagramViewport.addEventListener("focusin", (event) => {
  if (event.target instanceof Element && event.target.matches("g.diagram-rule"))
    showRule(ruleFromElement(event.target));
});
ui.diagramViewport.addEventListener("focusout", () => showRule(selectedRule));
/** @param {Element} node */
function selectDiagramRule(node) {
  selectedRule = ruleFromElement(node);
  selectLine(selectedRule.line);
  showRule(selectedRule);
}
ui.diagramViewport.addEventListener("click", (event) => {
  const node = event.target instanceof Element ? event.target.closest("[data-diagram-key]") : null;
  if (node) selectDiagramRule(node);
});
ui.diagramViewport.addEventListener("keydown", (event) => {
  if (
    (event.key === "Enter" || event.key === " ") &&
    event.target instanceof Element &&
    event.target.matches("g.diagram-rule")
  ) {
    event.preventDefault();
    selectDiagramRule(event.target);
  }
});
ui.diagramExport.addEventListener("click", () => {
  renderDiagram();
  if (!compiled || !diagramSVG) return;
  downloadText(diagramSVG, "regex-structure.svg", "image/svg+xml");
  setText(
    ui.diagramMessage,
    message("SVG export started. The standalone file contains the current structure and flags."),
  );
});
ui.exportPanel.addEventListener("toggle", renderExport);
const savedExportTarget = readExportTarget();
if ([...ui.exportTarget.options].some(({ value }) => value === savedExportTarget)) {
  ui.exportTarget.value = savedExportTarget;
}
ui.exportTarget.addEventListener("change", () => {
  saveExportTarget(ui.exportTarget.value);
  renderExport();
});
for (const viewport of [ui.output.parentElement, ui.exportViewport]) {
  if (!viewport) continue;
  viewport.addEventListener("keydown", (event) => {
    if (
      event.target !== viewport ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      (event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
      viewport.scrollWidth <= viewport.clientWidth
    )
      return;
    // Native keyboard scrolling varies across browser and mobile contexts.
    event.preventDefault();
    viewport.scrollBy({ left: event.key === "ArrowRight" ? 40 : -40, behavior: "instant" });
  });
}
ui.exportDownload.addEventListener("click", () => {
  if (!exported) return;
  const filenames = {
    javascript: "regex-export.js",
    typescript: "regex-export.ts",
    python: "regex_export.py",
    rust: "regex-export.rs",
    go: "regex-export.go",
    java: "RegexExample.java",
    csharp: "RegexExport.cs",
    php: "regex-export.php",
    ruby: "regex_export.rb",
  };
  downloadText(`${exported.code}\n`, filenames[exported.target], "text/plain;charset=utf-8");
});
ui.exportJSON.addEventListener("click", () => {
  if (!exported) return;
  downloadText(
    `${JSON.stringify(exported, null, 2)}\n`,
    `regex-export-${exported.target}.json`,
    "application/json",
  );
});
ui.output.addEventListener("mouseup", () => {
  const selection = window.getSelection();
  if (!compiled || !selection?.rangeCount || !ui.output.contains(selection.focusNode)) return;
  const range = selection.getRangeAt(0);
  if (!ui.output.contains(range.startContainer) || !ui.output.contains(range.endContainer)) return;
  const before = document.createRange();
  before.selectNodeContents(ui.output);
  before.setEnd(range.startContainer, range.startOffset);
  const start = before.toString().length;
  before.setEnd(range.endContainer, range.endOffset);
  const end = before.toString().length;
  const offset = start - 1;
  selectedRule =
    compiled.segments
      .filter((segment) => segment.sourceStart <= offset && segment.sourceEnd > offset)
      .sort((a, b) => a.sourceEnd - a.sourceStart - (b.sourceEnd - b.sourceStart))[0] ?? null;
  showRule(selectedRule);
  const walker = document.createTreeWalker(ui.output, NodeFilter.SHOW_TEXT);
  const restored = document.createRange();
  let position = 0;
  let node = walker.nextNode();
  while (node) {
    const length = node.textContent?.length ?? 0;
    if (start >= position && start <= position + length) restored.setStart(node, start - position);
    if (end >= position && end <= position + length) {
      restored.setEnd(node, end - position);
      break;
    }
    position += length;
    node = walker.nextNode();
  }
  selection.removeAllRanges();
  selection.addRange(restored);
});
ui.groupSelect.addEventListener("change", fillGroupFields);
ui.groupType.addEventListener("change", () => {
  clearGroupPreview();
  ui.groupName.disabled = ui.groupType.value !== "named";
  ui.groupName.setAttribute("aria-invalid", "false");
  ui.groupFeedback.textContent = "";
});
ui.groupName.addEventListener("input", () => {
  clearGroupPreview();
  ui.groupName.setAttribute("aria-invalid", "false");
  ui.groupFeedback.textContent = "";
});
ui.groupPreviewClose.addEventListener("click", () => {
  clearGroupPreview();
  ui.groupFeedback.textContent = "";
  ui.groupPreviewButton.focus();
});
ui.groupLocate.addEventListener("click", () => {
  const group = selectedGroup();
  if (group) selectLine(group.line);
});
ui.builderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const added = insertRule(ui.rules.value, ui.rules.selectionStart, ui.builderKind.value, {
      flags: currentFlags(),
    });
    replaceRules(added.rules);
    hasEdits = true;
    setScenarioSelection(null);
    compileRules(true);
    selectLine(added.line, added.column);
    followSourceCursor();
    setText(
      ui.builderFeedback,
      message("Rule inserted on line {line}. Edit the template in the rule field.", {
        line: added.line,
      }),
    );
    ui.builderFeedback.dataset.state = "success";
  } catch (error) {
    setText(
      ui.builderFeedback,
      message("Edit rejected. Original rules unchanged. {error}", {
        error:
          error instanceof CompileError
            ? message("Line {line}, column {column}: {error}{hint}", {
                line: error.line,
                column: error.column,
                error: escapeControls(error.message),
                hint: error.hint ? ` ${error.hint}` : "",
              })
            : error instanceof Error
              ? error.message
              : String(error),
      }),
    );
    ui.builderFeedback.dataset.state = "error";
  }
});
function clearGroupPreview() {
  ui.groupPreview.hidden = true;
  ui.groupPreviewButton.setAttribute("aria-expanded", "false");
  for (const output of [
    ui.groupBeforeRules,
    ui.groupAfterRules,
    ui.groupBeforeRegex,
    ui.groupAfterRegex,
  ])
    output.replaceChildren();
}

/** @param {HTMLElement} previous @param {HTMLElement} next @param {string} before @param {string} after */
function renderTextChange(previous, next, before, after) {
  previous.replaceChildren();
  next.replaceChildren();
  for (const change of textChanges(before, after)) {
    for (const [output, tag, text] of /** @type {const} */ ([
      [previous, "del", change.before],
      [next, "ins", change.after],
    ])) {
      output.append(document.createTextNode(change.prefix));
      if (text) output.append(make(tag, "", text));
      output.append(document.createTextNode(change.suffix));
    }
  }
}

/** @param {boolean} preview */
function changeGroup(preview) {
  const group = selectedGroup();
  if (!compiled || !group) return;
  clearGroupPreview();
  try {
    const rules = editGroup(
      ui.rules.value,
      group,
      {
        capturing: ui.groupType.value !== "none",
        name: ui.groupType.value === "named" ? ui.groupName.value : null,
      },
      { flags: compiled.flags },
    );
    ui.groupName.setAttribute("aria-invalid", "false");
    if (preview) {
      if (rules === ui.rules.value) {
        setText(ui.groupFeedback, message("No group changes to preview."));
      } else {
        const result = compile(rules, { flags: compiled.flags });
        renderTextChange(ui.groupBeforeRules, ui.groupAfterRules, ui.rules.value, rules);
        renderTextChange(
          ui.groupBeforeRegex,
          ui.groupAfterRegex,
          `/${compiled.source}/${compiled.flags}`,
          `/${result.source}/${result.flags}`,
        );
        ui.groupPreview.hidden = false;
        ui.groupPreviewButton.setAttribute("aria-expanded", "true");
        setText(ui.groupFeedback, message("Preview ready. Original rules unchanged."));
      }
      ui.groupFeedback.dataset.state = "success";
      return;
    }
    replaceRules(rules);
    hasEdits = true;
    setScenarioSelection(null);
    compileRules(true);
    setText(
      ui.groupFeedback,
      message("Group updated. References keep their original capture targets."),
    );
    ui.groupFeedback.dataset.state = "success";
  } catch (error) {
    setText(
      ui.groupFeedback,
      message("Edit rejected. Original rules unchanged. {error}", {
        error:
          error instanceof CompileError
            ? message("Line {line}, column {column}: {error}{hint}", {
                line: error.line,
                column: error.column,
                error: escapeControls(error.message),
                hint: error.hint ? ` ${error.hint}` : "",
              })
            : error instanceof Error
              ? error.message
              : String(error),
      }),
    );
    ui.groupFeedback.dataset.state = "error";
    ui.groupName.setAttribute(
      "aria-invalid",
      String(
        error instanceof CompileError &&
          ["INVALID_CAPTURE_NAME", "DUPLICATE_CAPTURE_NAME"].includes(error.code),
      ),
    );
  }
}
ui.groupPreviewButton.addEventListener("click", () => changeGroup(true));
ui.groupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  changeGroup(false);
});
for (const input of Object.values(flagInputs))
  input.addEventListener("change", () => compileRules(true));
ui.unicodeMode.addEventListener("change", () => compileRules(true));
ui.reverseError.addEventListener("click", () => {
  if (reverseErrorPosition !== null)
    selectText(workspaceInput, reverseErrorPosition, reverseErrorPosition + 1);
});
/** @param {string} rules @param {string} flags @param {typeof clipboardForm} [form] */
function loadPatternRules(rules, flags, form) {
  replaceRules(rules);
  for (const [flag, input] of Object.entries(flagInputs)) input.checked = flags.includes(flag);
  ui.unicodeMode.value = flags.includes("v") ? "v" : "u";
  setScenarioSelection(null);
  hasEdits = true;
  compileRules(false, form);
}

ui.builderKind.disabled = false;
ui.builderInsert.disabled = false;
ui.explanationMode.addEventListener("change", () => {
  const top = ui.trace.scrollTop;
  renderTrace(compiled?.segments ?? null);
  showRule(visibleRule);
  ui.trace.scrollTop = top;
});
ui.matchMode.addEventListener("change", updateTestResults);
ui.addExample.addEventListener("click", () => {
  hasEdits = true;
  testCases.push({ id: nextTestId++, text: "", expected: true });
  renderTests();
  updateTestResults();
  ui.testList.lastElementChild?.querySelector("textarea")?.focus();
});
ui.addExample.disabled = false;
/** @param {string} text */
async function writeClipboard(text) {
  let timer = 0;
  try {
    if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
    await Promise.race([
      navigator.clipboard.writeText(text),
      new Promise((_, reject) => {
        timer = window.setTimeout(() => reject(new Error("Clipboard request timed out")), 1000);
      }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
}
for (const panel of ["reverse", "review"]) {
  let latest = 0;
  const status = panel === "reverse" ? ui.reverseCopyStatus : ui.reviewCopyStatus;
  const getReading = () =>
    panel === "reverse" ? (reader.opened?.reading ?? null) : compiledReading;
  requiredElement(`${panel}-download-image`, HTMLButtonElement).addEventListener(
    "click",
    async () => {
      const current = getReading();
      if (!current) return;
      const request = ++latest;
      const reading = current;
      try {
        const { readingImage } = await import("./reading-image.js");
        const image = await readingImage(
          reading,
          document.documentElement.dataset.theme === "dark",
        );
        if (getReading() !== current || request !== latest) return;
        downloadBlob(image, "regex-reading.png");
        setText(status, message("Reading image ready."));
      } catch (error) {
        if (getReading() === current && request === latest)
          setText(status, message(error instanceof Error ? error.message : String(error)));
      }
    },
  );
  for (const kind of ["markdown", "comment"]) {
    const button = requiredElement(`${panel}-copy-${kind}`, HTMLButtonElement);
    button.addEventListener("click", async () => {
      const current = getReading();
      if (!current) return;
      const request = ++latest;
      const reading = current;
      const language = "flavor" in current ? String(current.flavor) : ui.exportTarget.value;
      const text =
        kind === "markdown" ? readingMarkdown(reading) : readingComment(reading, language);
      setText(status, "");
      try {
        await writeClipboard(text);
        if (getReading() === current && request === latest)
          setText(status, message("Reading copied."));
      } catch {
        if (getReading() === current && request === latest)
          setText(status, message("Could not copy the reading."));
      }
    });
  }
}
ui.copy.addEventListener("click", async () => {
  if (!compiled || copyText === undefined) return;
  const result = compiled;
  const text = copyText;
  const request = ++copySequence;
  const focused = document.activeElement;
  window.clearTimeout(copyFeedbackTimer);
  setText(ui.copy, copyButtonLabel());
  setDiagnostic("");
  try {
    await writeClipboard(text);
  } catch {
    if (compiled !== result || request !== copySequence) return;
    const canSelect = document.activeElement === focused;
    let copied = false;
    if (canSelect) {
      const helper = make("textarea");
      helper.value = text;
      helper.setAttribute("aria-hidden", "true");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.append(helper);
      helper.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        /* select for manual copy below */
      }
      helper.remove();
      if (focused instanceof HTMLElement) focused.focus();
    }
    if (!copied) {
      const selection = canSelect && !clipboardForm ? window.getSelection() : null;
      if (clipboardForm) {
        ui.copyFallback.value = text;
        ui.copyFallback.hidden = false;
        if (canSelect) selectText(ui.copyFallback, 0, text.length);
      } else if (selection) {
        const range = document.createRange();
        range.selectNodeContents(ui.output);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setDiagnostic(
        message(
          canSelect && (clipboardForm || selection)
            ? "Clipboard access was blocked. The pattern is selected; press your keyboard copy shortcut."
            : "Clipboard access was blocked. Select the pattern and press your copy shortcut.",
        ),
      );
      return;
    }
  }
  if (compiled !== result || request !== copySequence) return;
  setDiagnostic("");
  setText(ui.copy, message("Copied ✓"));
  copyFeedbackTimer = window.setTimeout(() => {
    setText(ui.copy, copyButtonLabel());
  }, 1800);
});

const parameters = new URLSearchParams(window.location.search);
openTool(...parameters.getAll("tool"));
if (parameters.has("example") && !parameters.has("tool")) openTool("rules", "tests");
let loadedReading = false;
const openReadingLink = () => {
  const shared = readReadingLink(window.location.hash);
  if (!shared) return false;
  hasEdits = true;
  setScenarioSelection(null);
  reader.show(shared.pattern, shared.text, shared.flavor);
  syncTools();
  return true;
};
window.addEventListener("hashchange", () => {
  try {
    openReadingLink();
  } catch (error) {
    setText(workspaceStatus, String(error instanceof Error ? error.message : error));
  }
});
try {
  loadedReading = !hasEdits && openReadingLink();
  const shared = hasEdits && window.location.hash.startsWith("#tests=");
  if (shared) noticeSharedLink();
  // A regex pasted before this script was ready.
  if (workspaceInput.value && !ui.rules.value) syncTools();
  else if (shared || (!loadedReading && !loadSharedFixture() && hasEdits)) compileRules();
} catch (error) {
  fixtureError(error);
  openTool("share");
  if (hasEdits) compileRules();
}
initializeDraft(loadedReading);

try {
  const response = await fetch(new URL("../test/fixtures/product-scenarios.json", import.meta.url));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const loaded = await response.json();
  if (!Array.isArray(loaded)) throw new Error("Invalid example recipe data");
  if (loaded.length === 0) throw new Error("No example recipes are available.");
  const ids = new Set();
  for (const scenario of loaded) {
    if (
      typeof scenario?.id !== "string" ||
      !scenario.id.trim() ||
      ids.has(scenario.id) ||
      typeof scenario.title !== "string" ||
      !scenario.title.trim() ||
      typeof scenario.note !== "string" ||
      typeof scenario.rules !== "string" ||
      typeof scenario.flags !== "string" ||
      (scenario.keywords !== undefined &&
        (!Array.isArray(scenario.keywords) ||
          scenario.keywords.length > 20 ||
          scenario.keywords.some(
            (/** @type {unknown} */ keyword) =>
              typeof keyword !== "string" || !keyword.trim() || keyword.length > 80,
          ))) ||
      !Array.isArray(scenario.categories) ||
      !scenario.categories.length ||
      scenario.categories.length > categories.length ||
      new Set(scenario.categories).size !== scenario.categories.length ||
      scenario.categories.some(
        (/** @type {unknown} */ category) => !categories.some(([id]) => id === category),
      ) ||
      !levels.some(([id]) => id === scenario.level) ||
      !["full", "search"].includes(scenario.matchMode) ||
      !Array.isArray(scenario.positive) ||
      !Array.isArray(scenario.negative) ||
      scenario.positive.length + scenario.negative.length > 100 ||
      [...scenario.positive, ...scenario.negative].some(
        (text) =>
          typeof text !== "string" ||
          text.replace(/\r\n?/gu, "\n").length > MAX_EXAMPLE_TEXT_LENGTH,
      )
    ) {
      throw new Error("Invalid example recipe data");
    }
    compile(scenario.rules, { flags: scenario.flags });
    if (scenario.expectations !== undefined) {
      if (
        !Array.isArray(scenario.expectations) ||
        scenario.expectations.length !== scenario.positive.length
      )
        throw new Error("Invalid example recipe data");
      scenario.expectations = scenario.expectations.map((/** @type {unknown} */ value) =>
        readExpectation(value),
      );
    }
    ids.add(scenario.id);
  }
  scenarios = loaded;
  for (const picker of [ui.recipeCategory, ui.recipeLevel]) {
    const values = picker === ui.recipeCategory ? categories : levels;
    for (const [id, label] of values) {
      const option = make("option", "", message(label));
      option.value = id;
      picker.append(option);
    }
  }
  ui.recipeSearch.disabled = false;
  ui.recipeCategory.disabled = false;
  ui.recipeLevel.disabled = false;
  renderScenarioButtons();
  const requested = new URLSearchParams(window.location.search).get("example");
  const scenario = scenarios.find((item) => item.id === requested) ?? scenarios[0];
  if (!scenario) throw new Error("No example recipes are available.");
  if (!hasEdits) useScenario(scenario);
} catch (error) {
  const notice = make(
    "p",
    "empty-trace",
    message("Example recipes could not load ({error}). You can still write rules manually.", {
      error: error instanceof Error ? error.message : String(error),
    }),
  );
  notice.setAttribute("role", "status");
  ui.examples.replaceChildren(notice);
  if (!hasEdits) setText(ui.testSummary, message("Write rules and add an example to test them."));
}
