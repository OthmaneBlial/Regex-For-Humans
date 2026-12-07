const vscode = require("vscode");

const languages = ["javascript", "javascriptreact", "typescript", "typescriptreact"];
const workshop = "https://othmaneblial.github.io/Regex-For-Humans/workshop/";
const cached = new WeakMap();
const fileNames = {
  javascript: "input.js",
  javascriptreact: "input.jsx",
  typescript: "input.ts",
  typescriptreact: "input.tsx",
};

async function literalAt(document, position) {
  if (!document.lineAt(position.line).text.includes("/")) return undefined;
  let entry = cached.get(document);
  if (!entry || entry.version !== document.version) {
    const { regexLiterals } = await import("../../integrations/javascript-regex.js");
    entry = {
      version: document.version,
      patterns: regexLiterals(fileNames[document.languageId] ?? "input.js", document.getText()),
    };
    cached.set(document, entry);
  }
  const offset = document.offsetAt(position);
  return entry.patterns.find(({ start, end }) => offset >= start && offset < end);
}

async function provideHover(document, position, cancellation) {
  const version = document.version;
  const item = await literalAt(document, position);
  if (!item || cancellation.isCancellationRequested || version !== document.version)
    return undefined;
  const { inspectLiteral } = await import("../../integrations/javascript-regex.js");
  const { escapeControls } = await import("../../src/display.js");
  const { readingFragment, shareLinkLimit } = await import("../../web/fixtures.js");
  const analysis = inspectLiteral(item.literal);
  if (!analysis) return undefined;
  const content = new vscode.MarkdownString();
  content.appendCodeblock(escapeControls(item.literal), "javascript");
  content.appendText(analysis.reading.summary);
  content.appendMarkdown("\n\n");
  for (const { source, meaning } of analysis.reading.fragments) {
    content.appendMarkdown("- ");
    content.appendText(`${escapeControls(source)} — ${meaning}`);
    content.appendMarkdown("\n");
  }
  for (const finding of analysis.findings
    .filter(({ severity }) => severity === "warning")
    .slice(0, 3)) {
    content.appendMarkdown("\n**Review** ");
    content.appendText(finding.message);
    content.appendMarkdown("\n");
  }
  const link = `${workshop}${readingFragment(item.literal)}`;
  if (link.length <= shareLinkLimit)
    content.appendMarkdown(`\n[Open this regex in the workshop](<${link}>)`);
  return new vscode.Hover(
    content,
    new vscode.Range(document.positionAt(item.start), document.positionAt(item.end)),
  );
}

async function copyRules() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;
  const { parseRegexClipboard } = await import("../../src/regex-literal.js");
  const { regexToRules } = await import("../../index.js");
  const selection = editor.document.getText(editor.selection);
  const text = selection || (await literalAt(editor.document, editor.selection.active))?.literal;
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
  context.subscriptions.push(
    vscode.languages.registerHoverProvider(languages, { provideHover }),
    vscode.commands.registerCommand("regex-for-humans.copyRules", copyRules),
  );
};
