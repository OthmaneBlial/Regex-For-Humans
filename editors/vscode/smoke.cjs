const assert = require("node:assert/strict");
const { writeFileSync } = require("node:fs");
const vscode = require("vscode");

const raw = String.raw;

/** Wait for something the extension does in the background. */
async function until(read, what) {
  for (let tries = 0; tries < 100; tries++) {
    const value = read();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out waiting for ${what}.`);
}

exports.run = async () => {
  if (process.env.REGEX_EDITOR_TEST_TRUST) {
    assert.equal(String(vscode.workspace.isTrusted), process.env.REGEX_EDITOR_TEST_TRUST);
  }
  const extension = vscode.extensions.getExtension("othmaneblial.regex-for-humans");
  assert.ok(extension, "The packaged extension is available in this host.");
  await extension.activate();
  const hover = async (document, position) => {
    const results = await vscode.commands.executeCommand(
      "vscode.executeHoverProvider",
      document.uri,
      position,
    );
    return results
      .flatMap((result) => result.contents.map((part) => part.value ?? String(part)))
      .join("\n")
      .replaceAll("&nbsp;", " ");
  };
  const slowIn = (document) =>
    vscode.languages.getDiagnostics(document.uri).filter(({ code }) => code === "slow-regex");

  const content = raw`const code: RegExp = /^[A-Z]{2}-\d{4}$/;
const divide = 12 / 3;
const repeated = /^(a+)+$/;
const slug = /^[a-z]+(?:-[a-z]+)*$/;`;
  const document = await vscode.workspace.openTextDocument({ language: "typescript", content });
  const editor = await vscode.window.showTextDocument(document);
  const inside = document.positionAt(content.indexOf("/^[A-Z]") + 2);
  const gloss = await hover(document, inside);
  assert.match(gloss, /The whole text must be/u);
  const link = /<([^>]+#read=[^>]+)>/u.exec(gloss)?.[1];
  assert.ok(link);
  const target = new URL(link);
  assert.match(target.pathname, /\/Regex-For-Humans\/workshop\/$/u);
  assert.equal(
    JSON.parse(decodeURIComponent(target.hash.slice(6))).pattern,
    raw`/^[A-Z]{2}-\d{4}$/`,
  );
  const divided = await hover(document, document.positionAt(content.indexOf("/ 3")));
  assert.doesNotMatch(divided, /Open this regex/u);
  const slugPosition = document.positionAt(content.indexOf("/^[a-z]") + 2);
  assert.match(
    await hover(document, slugPosition),
    /one or more lowercase letters[^\n]+repeated zero or more times/u,
  );

  // The slow regex is underlined, explained, and replaced by the tested version.
  const [slow] = await until(() => slowIn(document).length && slowIn(document), "a slow regex");
  assert.equal(document.getText(slow.range), "/^(a+)+$/");
  assert.match(slow.message, /still running after 1 second|busy for/u);
  const actions = await vscode.commands.executeCommand(
    "vscode.executeCodeActionProvider",
    document.uri,
    slow.range,
  );
  const fix = actions.find(({ title }) => /faster regex/u.test(title));
  assert.ok(fix, "The slow regex has a quick fix.");
  await vscode.workspace.applyEdit(fix.edit);
  assert.ok(document.getText().includes("const repeated = /^(a+)$/;"));

  const script = raw`import re
CODE = re.compile(r"(?P<year>\d{4})", re.I)
SLOW = re.search(r"^(\w+\s?)*$", text)`;
  const python = await vscode.workspace.openTextDocument({ language: "python", content: script });
  const named = await hover(python, python.positionAt(script.indexOf("year")));
  assert.match(named, /4 digits as "year", ignoring case/u);
  assert.match(named, /digits from other scripts/u);
  const [found] = await until(() => slowIn(python).length && slowIn(python), "slow Python");
  assert.match(python.getText(found.range), /^\^\(/u);

  const clipboard = await vscode.env.clipboard.readText();
  try {
    editor.selection = new vscode.Selection(inside, inside);
    await vscode.commands.executeCommand("regex-for-humans.copyRules");
    assert.equal(
      await vscode.env.clipboard.readText(),
      'start\n2 uppercase letter\n"-"\n4 digit\nend',
    );
  } finally {
    await vscode.env.clipboard.writeText(clipboard);
  }
  editor.selection = new vscode.Selection(slugPosition, slugPosition);
  await vscode.commands.executeCommand("editor.action.showHover");
  const result =
    "VS Code host verified hovers in TypeScript and Python, workshop links, slow-regex warnings, the quick fix and copy rules.";
  console.log(result);
  if (process.env.REGEX_EDITOR_TEST_RESULT)
    writeFileSync(process.env.REGEX_EDITOR_TEST_RESULT, `${result}\n`);
  if (process.env.REGEX_EDITOR_TEST_SHOW === "true")
    await new Promise((resolve) => setTimeout(resolve, 30000));
};
