const assert = require("node:assert/strict");
const { writeFileSync } = require("node:fs");
const vscode = require("vscode");

exports.run = async () => {
  if (process.env.REGEX_EDITOR_TEST_TRUST) {
    assert.equal(String(vscode.workspace.isTrusted), process.env.REGEX_EDITOR_TEST_TRUST);
  }
  const extension = vscode.extensions.getExtension("othmaneblial.regex-for-humans");
  assert.ok(extension, "The packaged extension is available in this host.");
  await extension.activate();
  const content = String.raw`const code: RegExp = /^[A-Z]{2}-\d{4}$/;
const divide = 12 / 3;
const repeated = /^(a+)+$/;
const slug = /^[a-z]+(?:-[a-z]+)*$/;`;
  const document = await vscode.workspace.openTextDocument({ language: "typescript", content });
  const editor = await vscode.window.showTextDocument(document);
  const inside = document.positionAt(content.indexOf("/^[A-Z]") + 2);
  const hover = async (position) => {
    const results = await vscode.commands.executeCommand(
      "vscode.executeHoverProvider",
      document.uri,
      position,
    );
    return results
      .flatMap((result) => result.contents.map((part) => part.value ?? String(part)))
      .join("\n");
  };
  const gloss = await hover(inside);
  assert.match(gloss, /whole(?: |&nbsp;)input/u);
  const link = /<([^>]+#read=[^>]+)>/u.exec(gloss)?.[1];
  assert.ok(link);
  const target = new URL(link);
  assert.match(target.pathname, /\/Regex-For-Humans\/workshop\/$/u);
  assert.equal(
    JSON.parse(decodeURIComponent(target.hash.slice(6))).pattern,
    String.raw`/^[A-Z]{2}-\d{4}$/`,
  );
  assert.doesNotMatch(await hover(document.positionAt(content.indexOf("/ 3"))), /Open this regex/u);
  assert.match(await hover(document.positionAt(content.indexOf("/^(a+)") + 2)), /\*\*Review\*\*/u);
  const slugPosition = document.positionAt(content.indexOf("/^[a-z]") + 2);
  const slugReading = (await hover(slugPosition)).replaceAll("&nbsp;", " ");
  assert.match(slugReading, /one or more lowercase letters[^\n]+repeated zero or more times/u);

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
    "VS Code host verified regex hover, repeated groups, exact link, structural review, division and copy rules.";
  console.log(result);
  if (process.env.REGEX_EDITOR_TEST_RESULT)
    writeFileSync(process.env.REGEX_EDITOR_TEST_RESULT, `${result}\n`);
  if (process.env.REGEX_EDITOR_TEST_SHOW === "true")
    await new Promise((resolve) => setTimeout(resolve, 30000));
};
