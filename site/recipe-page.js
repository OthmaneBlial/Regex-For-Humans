import { quoteText } from "./workshop/src/display.js";
import { TestRunner } from "./workshop/web/test-runner.js";

const copy = document.querySelector("#copy-pattern");
const copyStatus = document.querySelector("#copy-status");
const pattern = document.querySelector("#recipe-pattern");
if (copy && copyStatus && pattern && navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pattern.textContent);
      copyStatus.textContent = "Regex copied.";
    } catch {
      copyStatus.textContent = "Select the regex to copy it.";
    }
  });
}

const form = document.querySelector("#recipe-test");
if (form) {
  const input = form.querySelector("textarea");
  const button = form.querySelector('button[type="submit"]');
  const output = form.querySelector("output");
  const runner = new TestRunner(
    () =>
      new Worker(new URL("./workshop/web/match-worker.js", import.meta.url), { type: "module" }),
  );
  input.disabled = false;
  button.disabled = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    output.textContent = "Testing…";
    const { source, flags, mode, captures } = form.dataset;
    try {
      const [result] = await runner.run({
        source,
        flags,
        mode,
        captureCount: Number(captures),
        cases: [{ id: 1, text: input.value, expected: true }],
      });
      const match = result.matches?.[0];
      output.textContent =
        result.actual && match
          ? `Matched ${quoteText(match.value)} at index ${match.range.start}.`
          : "No match.";
    } catch (error) {
      if (error.code !== "CANCELLED") output.textContent = "Testing stopped. Try a shorter sample.";
    }
  });
}
