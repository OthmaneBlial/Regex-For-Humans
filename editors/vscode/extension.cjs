const { join } = require("node:path");
const vscode = require("vscode");

const workshop = "https://othmaneblial.github.io/Regex-For-Humans/workshop/";
/** A file name the reader recognizes, for each language it follows. */
const fileNames = {
  javascript: "input.js",
  javascriptreact: "input.jsx",
  typescript: "input.ts",
  typescriptreact: "input.tsx",
  python: "input.py",
  php: "input.php",
  go: "input.go",
  java: "input.java",
  csharp: "input.cs",
  ruby: "input.rb",
  rust: "input.rs",
};
const languages = Object.keys(fileNames);
const MOST_CHECKED = 50;
const cached = new WeakMap();
/** Speed reports by engine and code: the same regex is measured once. */
const speeds = new Map();

const setting = (name) => vscode.workspace.getConfiguration("regexForHumans").get(name);
const readingLanguage = () => {
  const chosen = setting("language");
  if (chosen && chosen !== "auto") return chosen;
  const editor = vscode.env.language.toLowerCase();
  if (editor.startsWith("zh")) return "zh-CN";
  return /^(?:fr|es)/u.exec(editor)?.[0] ?? "en";
};

async function regexesOf(document) {
  if (!Object.hasOwn(fileNames, document.languageId)) return [];
  let entry = cached.get(document);
  if (!entry || entry.version !== document.version) {
    const { regexesIn } = await import("../../integrations/source-regexes.js");
    entry = {
      version: document.version,
      regexes: regexesIn(fileNames[document.languageId], document.getText()),
    };
    cached.set(document, entry);
  }
  return entry.regexes;
}

async function regexAt(document, position) {
  const offset = document.offsetAt(position);
  return (await regexesOf(document)).find(({ start, end }) => offset >= start && offset < end);
}

const rangeOf = (document, { start, end }) =>
  new vscode.Range(document.positionAt(start), document.positionAt(end));

/** Measured in a worker thread, so a regex that hangs never blocks the editor. */
async function speedOf({ code, flavor }) {
  const key = JSON.stringify([flavor, code, readingLanguage()]);
  if (!speeds.has(key)) {
    const { checkSpeed } = await import("../../src/speed.js");
    const { runJob } = await import("../../bin/run-job.js");
    const worker = join(__dirname, "race-worker.cjs");
    speeds.set(
      key,
      await checkSpeed(code, { flavor, language: readingLanguage() }, (job) => runJob(job, worker)),
    );
  }
  return speeds.get(key);
}

async function provideHover(document, position, cancellation) {
  const version = document.version;
  const item = await regexAt(document, position);
  if (!item || cancellation.isCancellationRequested || version !== document.version)
    return undefined;
  const { read } = await import("../../src/read.js");
  const { labelOf } = await import("../../bin/report.js");
  const { escapeControls } = await import("../../src/display.js");
  const { readingFragment, shareLinkLimit } = await import("../../web/fixtures.js");
  let reading;
  try {
    reading = read(item.code, { flavor: item.flavor, language: readingLanguage() });
  } catch {
    return undefined;
  }
  const content = new vscode.MarkdownString();
  content.appendText(reading.summary);
  content.appendMarkdown("\n\n");
  for (const { source, meaning } of reading.fragments) {
    content.appendMarkdown("- ");
    content.appendText(`${escapeControls(source)} — ${meaning}`);
    content.appendMarkdown("\n");
  }
  for (const { code, message } of reading.notes) {
    if (code === "translated" || code === "untestable") continue;
    content.appendMarkdown(`\n**${labelOf(item.flavor)}** `);
    content.appendText(message);
    content.appendMarkdown("\n");
  }
  const speed = speeds.get(JSON.stringify([item.flavor, item.code, readingLanguage()]));
  if (speed?.status === "slow") {
    content.appendMarkdown("\n");
    content.appendText(speed.messages.join(" "));
    content.appendMarkdown("\n");
  }
  const link = `${workshop}${readingFragment(item.code)}`;
  if (link.length <= shareLinkLimit)
    content.appendMarkdown(`\n[Open this regex in the workshop](<${link}>)`);
  return new vscode.Hover(content, rangeOf(document, item));
}

/** Underline the regexes a text can freeze. */
async function checkDocument(document, diagnostics) {
  if (!setting("checkSpeed") || !Object.hasOwn(fileNames, document.languageId)) return;
  const version = document.version;
  const found = [];
  for (const item of (await regexesOf(document)).slice(0, MOST_CHECKED)) {
    let speed;
    try {
      speed = await speedOf(item);
    } catch {
      continue; // The engine refuses this regex; the language's own tools report it.
    }
    // The file changed while the worker ran: its next save starts a new check.
    if (document.isClosed || document.version !== version) return;
    if (speed.status !== "slow") continue;
    const problem = new vscode.Diagnostic(
      rangeOf(document, item),
      speed.messages.join("\n"),
      speed.text.length > 1000
        ? vscode.DiagnosticSeverity.Information
        : vscode.DiagnosticSeverity.Warning,
    );
    problem.source = "Regex For Humans";
    problem.code = "slow-regex";
    found.push(problem);
  }
  diagnostics.set(document.uri, found);
}

/** Offer the tested version where a slow regex is underlined. */
async function provideCodeActions(document, range) {
  const item = await regexAt(document, range.start);
  if (!item) return [];
  const fix = speeds.get(JSON.stringify([item.flavor, item.code, readingLanguage()]))?.fix;
  // Without `input` the pattern is escaped in the code, and pasting it back would change it.
  if (!fix?.input) return [];
  const at = document.getText().indexOf(item.code, Math.max(0, item.start - item.code.length));
  if (at < 0 || at > item.start) return [];
  const action = new vscode.CodeAction(
    "Use the faster regex that found the same matches",
    vscode.CodeActionKind.QuickFix,
  );
  action.edit = new vscode.WorkspaceEdit();
  action.edit.replace(
    document.uri,
    rangeOf(document, { start: at, end: at + item.code.length }),
    fix.input,
  );
  action.isPreferred = fix.complete;
  return [action];
}

async function copyRules() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;
  const { parseRegexClipboard } = await import("../../src/regex-literal.js");
  const { regexToRules } = await import("../../index.js");
  const selection = editor.document.getText(editor.selection);
  const text = selection || (await regexAt(editor.document, editor.selection.active))?.code;
  if (!text) {
    void vscode.window.showInformationMessage(
      "Select a regex or place the cursor inside a regex literal.",
    );
    return;
  }
  try {
    const { regex } = parseRegexClipboard(text);
    const translated = regexToRules(regex);
    await vscode.env.clipboard.writeText(translated.rules);
    const flags = translated.flags
      ? ` Keep the ${translated.flags} flags when compiling these rules.`
      : "";
    const notice = translated.warning ?? "Copied the regex as English rules.";
    void vscode.window.showInformationMessage(`${notice}${flags}`);
  } catch (error) {
    void vscode.window.showWarningMessage(error.message);
  }
}

exports.activate = (context) => {
  const diagnostics = vscode.languages.createDiagnosticCollection("regex-for-humans");
  const check = (document) => void checkDocument(document, diagnostics);
  context.subscriptions.push(
    diagnostics,
    vscode.languages.registerHoverProvider(languages, { provideHover }),
    vscode.languages.registerCodeActionsProvider(
      languages,
      { provideCodeActions },
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] },
    ),
    vscode.commands.registerCommand("regex-for-humans.copyRules", copyRules),
    vscode.workspace.onDidOpenTextDocument(check),
    vscode.workspace.onDidSaveTextDocument(check),
    vscode.workspace.onDidCloseTextDocument(({ uri }) => diagnostics.delete(uri)),
  );
  for (const document of vscode.workspace.textDocuments) check(document);
};
