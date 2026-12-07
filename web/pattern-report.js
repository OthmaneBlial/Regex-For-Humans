import { escapeControls } from "../src/display.js";

export function initializePatternReport() {
  const panel = document.querySelector("#pattern-report");
  const field = document.querySelector("#pattern-report-input");
  const button = document.querySelector("#pattern-report-open");
  if (
    !(
      panel instanceof HTMLDetailsElement &&
      field instanceof HTMLTextAreaElement &&
      button instanceof HTMLButtonElement
    )
  ) {
    throw new Error("Missing pattern report controls.");
  }

  field.addEventListener("input", () => {
    button.disabled = !field.value.trim();
  });
  button.addEventListener("click", () => {
    if (!field.value.trim() || field.value.length > field.maxLength) return;
    const url = new URL("https://github.com/OthmaneBlial/Regex-For-Humans/issues/new");
    url.searchParams.set("template", "bug_report.yml");
    url.searchParams.set("title", "Pattern the reader could not process");
    url.searchParams.set("rules", field.value);
    window.open(url, "_blank", "noopener,noreferrer");
  });

  return (/** @type {string} */ input = "") => {
    const pattern = escapeControls(input);
    panel.hidden = !input.trim();
    panel.open = false;
    field.value = pattern.length <= field.maxLength ? pattern : "";
    button.disabled = !field.value.trim();
  };
}
