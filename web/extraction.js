import { escapeControls } from "../src/display.js";
import { message, setText } from "./i18n.js";
import { TestRunError, TestRunner } from "./test-runner.js";

/** @typedef {import('../index.d.ts').CompileResult} CompileResult */
/** @typedef {import('./worker-protocol.d.ts').MatchDetail} MatchDetail */

/** @param {CompileResult} compiled */
export function captureColumns(compiled) {
  const groups = compiled.segments.flatMap((segment) =>
    segment.kind === "group" && segment.edge === "start" && segment.captureIndex !== null
      ? [segment]
      : [],
  );
  return {
    count: groups.length,
    named: groups.flatMap(({ name, captureIndex }) =>
      name === null || captureIndex === null ? [] : [{ name, index: captureIndex - 1 }],
    ),
  };
}

/** @param {string[]} columns @param {Array<Array<string|null>>} rows */
export function extractionCSV(columns, rows) {
  const cell = (/** @type {string|null} */ value) => {
    const text = value ?? "";
    // Quote the CSV field and neutralize spreadsheet formulas, including after leading whitespace.
    const safe = /^(?:\s*[=+\-@]|[\t\r\n])/u.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  return [columns, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

/**
 * @param {HTMLFormElement} form
 * @param {() => CompileResult|null} getCompiled
 * @param {() => Worker} worker
 */
export function initializeExtraction(form, getCompiled, worker) {
  const text = form.querySelector("textarea");
  const headings = form.querySelector("thead tr");
  const output = form.querySelector("tbody");
  const table = form.querySelector("section");
  const status = form.querySelector("[role='status']");
  const csv = form.querySelector("#extract-csv");
  const json = form.querySelector("#extract-json");
  if (
    !(
      text &&
      headings &&
      output &&
      table &&
      status &&
      csv instanceof HTMLButtonElement &&
      json instanceof HTMLButtonElement
    )
  ) {
    throw new Error("Missing extraction controls.");
  }
  const runner = new TestRunner(worker);
  /** @type {{columns: string[], rows: Array<Array<string|null>>}|null} */
  let result = null;
  const reset = () => {
    runner.cancel();
    result = null;
    csv.disabled = true;
    json.disabled = true;
    table.hidden = true;
    headings.replaceChildren();
    output.replaceChildren();
    status.textContent = "";
  };
  const prepare = (/** @type {CompileResult} */ pattern, /** @type {MatchDetail[]} */ matches) => {
    const { named } = captureColumns(pattern);
    const columns = named.length ? named.map(({ name }) => name) : ["match"];
    const rows = matches.map((match) =>
      named.length ? named.map(({ index }) => match.captures[index]?.value ?? null) : [match.value],
    );
    for (const column of columns) {
      const heading = document.createElement("th");
      heading.scope = "col";
      setText(
        heading,
        column === "match" && !named.length ? message("Match") : escapeControls(column),
      );
      headings.append(heading);
    }
    for (const values of rows) {
      const row = document.createElement("tr");
      for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value === null ? "—" : escapeControls(value);
        row.append(cell);
      }
      output.append(row);
    }
    result = { columns, rows };
    table.hidden = false;
    csv.disabled = !rows.length;
    json.disabled = !rows.length;
  };

  form.addEventListener("input", reset);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    reset();
    const pattern = getCompiled();
    const input = text.value;
    if (!pattern) {
      setText(status, message("Write rules to run the examples."));
      return;
    }
    if (input.length > 2048) {
      setText(
        status,
        message("This text exceeds 2,048 UTF-16 code units. Shorten it to extract matches."),
      );
      return;
    }
    setText(status, message("Checking…"));
    try {
      const [data] = await runner.run({
        source: pattern.source,
        flags: pattern.flags,
        mode: "search",
        captureCount: captureColumns(pattern).count,
        cases: [{ id: 1, text: input, expected: true }],
      });
      if (pattern !== getCompiled() || input !== text.value) return;
      const matches = data.matches ?? [];
      if (matches.length) prepare(pattern, matches);
      setText(
        status,
        data.limitReached
          ? message("100-match limit reached. The table contains the first 100 matches.")
          : matches.length
            ? message("Extracted {count} matches.", { count: matches.length })
            : message("No match"),
      );
    } catch (error) {
      if (error instanceof TestRunError && error.code === "CANCELLED") return;
      setText(status, message(error instanceof Error ? error.message : String(error)));
    }
  });
  for (const [button, format] of /** @type {const} */ ([
    [csv, "csv"],
    [json, "json"],
  ])) {
    button.addEventListener("click", async () => {
      if (!result) return;
      const snapshot = result;
      const { columns, rows } = snapshot;
      const output =
        format === "csv"
          ? extractionCSV(columns, rows)
          : JSON.stringify(
              rows.map((values) =>
                Object.fromEntries(columns.map((name, index) => [name, values[index]])),
              ),
              null,
              2,
            );
      try {
        await navigator.clipboard.writeText(output);
        if (result === snapshot) setText(status, message("Copied ✓"));
      } catch {
        if (result === snapshot)
          setText(status, message("Clipboard access was blocked. Select the table to copy it."));
      }
    });
  }
  return reset;
}
