import { escapeControls } from "../src/display.js";
import { compareRegexes } from "../src/speed.js";
import { message, setText } from "./i18n.js";
import { createRunner } from "./run-job.js";

/** Show texts on which the regex of the page and another one do not agree.
 * @param {HTMLFormElement} form
 * @param {() => {input: string, flavor: import('../index.d.ts').RegexFlavor}|null} current What was pasted, with its options
 * @param {() => string} language
 */
export function initializeCompare(form, current, language) {
  const input = form.querySelector("textarea");
  const status = form.querySelector("[role=status]");
  const table = form.querySelector("table");
  if (!input || !status || !table) throw new Error("The compare form is incomplete.");
  const run = createRunner();
  let round = 0;
  input.addEventListener("input", () => {
    round++;
    table.hidden = true;
    setText(status, "");
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const turn = ++round;
    const left = current();
    table.hidden = true;
    if (!left || !input.value.trim()) {
      setText(status, message("Enter a regex at the top and another one here."));
      return;
    }
    setText(status, message("Trying texts…"));
    try {
      const words = /** @type {import('../index.d.ts').ReadOptions['language']} */ (language());
      const { differences, messages } = await compareRegexes(
        left.input,
        input.value,
        { left: left.flavor, language: words },
        run,
      );
      if (turn !== round) return;
      setText(status, messages.join(" "));
      table.tBodies[0]?.replaceChildren(
        ...differences.map((difference) => {
          const row = document.createElement("tr");
          const text = document.createElement("th");
          text.scope = "row";
          const code = document.createElement("code");
          code.dir = "ltr";
          if (difference.text) code.textContent = escapeControls(difference.text);
          else setText(code, message("an empty text"));
          text.append(code);
          row.append(text);
          for (const found of [difference.left, difference.right]) {
            const cell = document.createElement("td");
            setText(cell, message(found ? "Matches" : "No match"));
            cell.dataset.state = found ? "yes" : "no";
            row.append(cell);
          }
          return row;
        }),
      );
      table.hidden = !differences.length;
    } catch (error) {
      if (turn === round) setText(status, error instanceof Error ? error.message : String(error));
    }
  });
}
