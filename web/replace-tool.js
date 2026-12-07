import { escapeControls } from "../src/display.js";
import { captureColumns } from "./extraction.js";
import { message, setText } from "./i18n.js";
import { replacementPresets } from "./replacement-presets.js";
import { replacementTemplates } from "./replacement-template.js";
import { TestRunError, TestRunner } from "./test-runner.js";
import { textChanges } from "./text-change.js";

/**
 * @param {HTMLFormElement} form
 * @param {() => import('../index.d.ts').CompileResult|null} getCompiled
 * @param {() => Worker} worker
 * @param {(rules: string, flags: string) => void} loadRules
 */
export function initializeReplaceTool(form, getCompiled, worker, loadRules) {
  const input = form.querySelector("textarea");
  const preset = form.querySelector("#replace-preset");
  const template = form.querySelector("#replace-template");
  const all = form.querySelector("#replace-all");
  const format = form.querySelector("#replace-format");
  const status = form.querySelector("[role='status']");
  const preview = form.querySelector("section");
  const before = form.querySelector("#replace-before");
  const after = form.querySelector("#replace-after");
  const patternText = form.querySelector("#replace-pattern");
  const code = form.querySelector("#replacement-code");
  const copy = form.querySelector("#replace-copy");
  const copyText = form.querySelector("#replace-copy-result");
  if (
    !(
      input &&
      status &&
      preview &&
      before &&
      after &&
      patternText &&
      code &&
      preset instanceof HTMLSelectElement &&
      template instanceof HTMLInputElement &&
      all instanceof HTMLInputElement &&
      format instanceof HTMLSelectElement &&
      copy instanceof HTMLButtonElement &&
      copyText instanceof HTMLButtonElement
    )
  ) {
    throw new Error("Missing replacement controls.");
  }
  const runner = new TestRunner(worker);
  /** @type {ReturnType<typeof replacementTemplates>|null} */
  let templates = null;
  let resultText = "";
  const reset = () => {
    runner.cancel();
    templates = null;
    resultText = "";
    preview.hidden = true;
    copy.disabled = true;
    copyText.disabled = true;
    before.replaceChildren();
    after.replaceChildren();
    setText(status, "");
  };
  const chosen = () =>
    format.value === "python"
      ? templates?.python
      : format.value === "numbered"
        ? templates?.numbered
        : templates?.javascript;
  const updateFormat = () => {
    const value = chosen();
    setText(code, value ?? message("Numbered replacement is unavailable for this template."));
    copy.disabled = value === null || value === undefined;
  };

  replacementPresets.forEach(({ label }, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    setText(option, message(label));
    preset.append(option);
  });
  preset.addEventListener("change", () => {
    if (!preset.value) return;
    const picked = replacementPresets[Number(preset.value)];
    loadRules(picked.rules, "gmu");
    input.value = picked.input;
    template.value = picked.template;
    all.checked = true;
    form.requestSubmit();
  });
  form.addEventListener("input", (event) => {
    if (event.target !== format) reset();
  });
  format.addEventListener("change", updateFormat);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    reset();
    const pattern = getCompiled();
    const text = input.value;
    if (!pattern) {
      setText(status, message("Write rules to run the examples."));
      return;
    }
    if (text.length > 2048) {
      setText(
        status,
        message("This text exceeds 2,048 UTF-16 code units. Shorten it to preview replacements."),
      );
      return;
    }
    const { named, count } = captureColumns(pattern);
    const flags = [...`${pattern.flags.replace("g", "")}${all.checked ? "g" : ""}`].sort().join("");
    try {
      const output = replacementTemplates(template.value, named);
      setText(status, message("Checking…"));
      const [data] = await runner.run({
        source: pattern.source,
        flags,
        mode: "search",
        captureCount: count,
        cases: [
          {
            id: 1,
            text,
            expected: true,
            expect: { replacement: { template: output.javascript, result: "" } },
          },
        ],
      });
      if (pattern !== getCompiled() || input.value !== text) return;
      if (data.replacement === undefined) throw new Error("No replacement preview returned.");
      resultText = data.replacement;
      templates = output;
      for (const change of textChanges(text, resultText)) {
        for (const [pane, fragment] of /** @type {const} */ ([
          [before, change.before],
          [after, change.after],
        ])) {
          pane.append(change.prefix);
          if (fragment) {
            const mark = document.createElement("mark");
            mark.textContent = fragment;
            pane.append(mark);
          }
          pane.append(change.suffix);
        }
      }
      patternText.textContent = `/${escapeControls(pattern.source)}/${flags}`;
      preview.hidden = false;
      updateFormat();
      copyText.disabled = false;
      setText(
        status,
        message(
          text === resultText ? "The replacement made no changes." : "Replacement preview ready.",
        ),
      );
    } catch (error) {
      if (error instanceof TestRunError && error.code === "CANCELLED") return;
      setText(status, message(error instanceof Error ? error.message : String(error)));
    }
  });
  for (const [button, value] of /** @type {const} */ ([
    [copy, chosen],
    [copyText, () => resultText],
  ])) {
    button.addEventListener("click", async () => {
      const snapshot = templates;
      if (!snapshot) return;
      try {
        await navigator.clipboard.writeText(value() ?? "");
        if (templates === snapshot) setText(status, message("Copied ✓"));
      } catch {
        if (templates === snapshot)
          setText(status, message("Clipboard access was blocked. Select the result to copy it."));
      }
    });
  }
  return reset;
}
