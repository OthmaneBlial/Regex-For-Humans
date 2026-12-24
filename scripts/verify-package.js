import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REGEX_LITERAL_INPUT_LIMIT } from "../src/regex-literal.js";
import { flagSets } from "../test/fixtures/advanced-flags-corpus.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error("Run this script with npm run test:package.");
const args = process.argv.slice(2);
if (args.length !== 0 && (args.length !== 2 || args[0] !== "--tarball" || !args[1])) {
  throw new Error("Usage: npm run test:package -- [--tarball path/to/package.tgz]");
}
const retained = args.length ? resolve(args[1]) : null;
if (retained && process.env.PACK_OUTPUT_DIR) {
  throw new Error("Use --tarball without PACK_OUTPUT_DIR; an existing archive is read-only.");
}
if (retained && !statSync(retained).isFile()) {
  throw new Error("--tarball must identify an existing archive file.");
}

function run(args, options = {}) {
  const result = spawnSync(process.execPath, args, {
    cwd: options.cwd ?? root,
    input: options.input,
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${args.join(" ")} failed:\n${result.stdout}${result.stderr}`);
  }
  return result.stdout.trim();
}

const scratch = mkdtempSync(join(tmpdir(), "regex-for-humans-package-"));
const output = process.env.PACK_OUTPUT_DIR ? resolve(process.env.PACK_OUTPUT_DIR) : null;
const consumer = join(scratch, "consumer");
mkdirSync(consumer);

try {
  const packageInfo = retained
    ? {
        name: JSON.parse(readFileSync(join(root, "package.json"), "utf8")).name,
        filename: basename(retained),
        size: statSync(retained).size,
      }
    : JSON.parse(run([npmCli, "pack", "--json", "--pack-destination", scratch]))[0];
  const tarball = retained ?? join(scratch, packageInfo.filename);
  if (!existsSync(tarball)) throw new Error("npm pack did not create its reported tarball.");
  const destination = output ? join(output, packageInfo.filename) : null;
  if (destination && existsSync(destination)) {
    throw new Error(`Refusing to overwrite retained archive: ${destination}`);
  }
  const archiveHash = createHash("sha256").update(readFileSync(tarball)).digest("hex");
  run([
    npmCli,
    "install",
    "--prefix",
    consumer,
    "--no-audit",
    "--no-fund",
    "--ignore-scripts",
    tarball,
  ]);

  const installed = join(consumer, "node_modules", ...packageInfo.name.split("/"));
  run([join(root, "scripts", "check-doc-links.js"), installed], { cwd: consumer });
  const readme = readFileSync(join(installed, "README.md"), "utf8");
  const readmeExample = /```js\n(import \{ compile, read[\s\S]*?)\n```/u.exec(readme)?.[1];
  if (!readmeExample) throw new Error("The installed README is missing its library example.");
  let promised = 0;
  // Every line of the example is checked against the comment written under it.
  const checked = readmeExample.replace(/^(\S.*);\n\/\/ (.+)$/gmu, (_, code, result) => {
    promised += 1;
    return `assert.equal(String(${code}), ${JSON.stringify(result)});`;
  });
  if (promised !== 3) throw new Error("The README library example must show three results.");
  const readmeSmoke = join(consumer, "readme-smoke.mjs");
  writeFileSync(readmeSmoke, `import assert from "node:assert/strict";\n${checked}`);
  run([readmeSmoke], { cwd: consumer });
  const manifest = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
  const stable = !manifest.version.includes("-");
  if (stable && existsSync(join(installed, "docs"))) {
    throw new Error("The stable archive must link to the documentation in the repository.");
  }
  const expectedKeywords = [
    "javascript",
    "typescript",
    "regex-explainer",
    "regex-builder",
    "mcp-server",
  ];
  if (!expectedKeywords.every((keyword) => manifest.keywords?.includes(keyword))) {
    throw new Error("The packed package is missing its JavaScript regex discovery keywords.");
  }
  if (manifest.bin?.["regex-for-humans"] !== "./bin/regex-for-humans.js") {
    throw new Error("The installed package does not expose the expected CLI binary.");
  }
  const binLink = join(
    consumer,
    "node_modules",
    ".bin",
    `regex-for-humans${process.platform === "win32" ? ".cmd" : ""}`,
  );
  if (!existsSync(binLink)) throw new Error("npm install did not create the CLI binary link.");

  const rules = 'start "ABC"\n3 digits\nend';
  const boundedRules = "start between 2 and 4 digits\nend";
  const boundedSource = "^\\d{2,4}$";
  const pathRules = "start\nbetween 1 and 32 path segment characters\nend";
  const pathSource = String.raw`^[^\/\\\u{0}\n\r\u{2028}\u{2029}]{1,32}$`;
  const reorderedPathSource = String.raw`^[^\u2029\r\x00\/\u2028\n\\/]{1,32}$`;
  const directionText = `A${String.fromCodePoint(0x202e)}B`;
  const directionRules = JSON.stringify(directionText);
  const directionSource = String.raw`A\u202eB`;
  const quotedEscapeRules = String.raw`"😀\q"`;
  const controlText = `A${String.fromCodePoint(0, 0x1b, 0x7f, 0x9b, 0x9d, 0x2028, 0x2029)}B`;
  const controlRules = JSON.stringify(controlText);
  const unicodePairSource = String.raw`^[\uD83D\uDE00]{2}$`;
  const controlLetterSource = String.raw`^[\cjX]{2}$`;
  const reverseGroupCases = [
    ["^😀ab[]", 6, "An empty character class has no rule-language equivalent."],
    ["😀ab[]", 5, "An empty character class has no rule-language equivalent."],
  ];
  const reverseLimitCases = [
    [String.raw`\d`.repeat(201), "LINE_LIMIT", "Translated rules cannot exceed 200 lines."],
    [
      `${"A\u202e".repeat(2340)}BCD`,
      "SOURCE_LIMIT",
      "Translated rules cannot exceed 16384 UTF-16 code units.",
    ],
  ];
  const smoke = join(consumer, "smoke.mjs");
  writeFileSync(
    smoke,
    `import { analyze, compile, editGroup, exportRegex, regexToRules, toRegExp, toSVG, CompileError } from "regex-for-humans";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
assert.throws(() => compile("start -12 digits"), error => error instanceof CompileError && error.line === 1 && error.column === 7 && error.endColumn === 10 && error.toJSON().endColumn === 10);
assert.throws(() => compile(${JSON.stringify(quotedEscapeRules)}), error => error instanceof CompileError && error.code === "INVALID_QUOTE" && error.column === 4 && error.endColumn === 6 && error.toJSON().endColumn === 6);
assert.throws(() => compile('range "z" to "a"'), error => error instanceof CompileError && error.code === "INVALID_CHARACTER_RANGE" && error.column === 14 && error.endColumn === 17 && error.toJSON().endColumn === 17);
assert.throws(() => compile('one of: A,,B'), error => error instanceof CompileError && error.code === "INVALID_CHARACTER" && error.column === 11 && error.endColumn === undefined && !("endColumn" in error.toJSON()));
const commentedRules = ${JSON.stringify('# unfinished " }\nstart\ncapture "tag" {\n"#"\n}\nend')};
const commentedResult = compile(commentedRules);
assert.equal(commentedResult.source, "^(?<tag>#)$");
assert.equal(commentedResult.segments[0].line, 2);
assert.equal(toRegExp(commentedResult).exec("#").groups.tag, "#");
assert.ok(toSVG(commentedRules).includes('data-kind="group"'));
const editableRules = ${JSON.stringify('capture "word" {\nletter\n}\nsame as capture "word"')};
const jsExport = exportRegex(editableRules, { flags: "dgy" });
const exportedNative = runInNewContext(jsExport.code + "\\nregex");
assert.equal(exportedNative.source, compile(editableRules, { flags: "dgy" }).source);
assert.equal(exportedNative.flags, "dguy");
const pythonExport = exportRegex(editableRules, { target: "python" });
assert.equal(pythonExport.target, "python");
assert.deepEqual(pythonExport.captures, [{ index: 1, name: "word", targetName: "g1" }]);
assert.ok(pythonExport.code.includes("re.compile"));
assert.throws(() => exportRegex(editableRules, { target: "go" }), error => error instanceof CompileError && error.code === "EXPORT_BACKREFERENCE");
const editableGroup = compile(editableRules).segments.find(s => s.kind === "group" && s.edge === "start");
const diagram = toSVG(editableRules, { flags: "dgu" });
assert.ok(diagram.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
assert.ok(diagram.includes('data-kind="group"'));
assert.ok(diagram.includes('data-kind="backreference"'));
assert.ok(diagram.includes('data-flags="dgu"'));
assert.throws(() => toSVG("not a rule"), error => error instanceof CompileError);
const reviewRules = regexToRules(/(a+)+$/u).rules;
const review = analyze(reviewRules, { flags: "iu" });
assert.equal(review.flags, "iu");
assert.equal(review.warnings[0].code, "NESTED_REPETITION");
assert.ok(review.limitations.some(limit => limit.includes("not a proof")));
assert.equal("safe" in review, false);
assert.throws(() => analyze("not a rule"), error => error instanceof CompileError);
const renamedRules = editGroup(editableRules, editableGroup, { capturing: true, name: "label" });
assert.equal(toRegExp(compile(renamedRules)).exec("AA").groups.label, "A");
assert.ok(renamedRules.includes('same as capture "label"'));
const numberedRules = editGroup(renamedRules, editableGroup, { capturing: true, name: null });
assert.ok(numberedRules.includes("same as capture 1"));
assert.equal(toRegExp(compile(numberedRules)).exec("AA")[1], "A");
assert.throws(() => editGroup(editableRules, editableGroup, { capturing: false, name: null }), error => error instanceof CompileError && error.code === "REFERENCED_CAPTURE");
for (const flags of ${JSON.stringify(flagSets)}) {
  for (const source of ["(?<x>a|ab)", "(?<x>)"]) {
    const original = new RegExp(source, flags);
    original.lastIndex = 2;
    const translated = regexToRules(original);
    assert.equal(original.lastIndex, 2);
    const rebuilt = toRegExp(compile(translated.rules, { flags: translated.flags }));
    assert.equal(rebuilt.flags, flags);
    for (const input of ["", "a", "ab", "a a", "😀a"]) for (const cursor of [0, 1, 2]) {
      original.lastIndex = cursor;
      rebuilt.lastIndex = cursor;
      for (let step = 0; step < 3; step += 1) {
        assert.deepEqual(rebuilt.exec(input), original.exec(input));
        assert.equal(rebuilt.lastIndex, original.lastIndex);
      }
    }
  }
}
const assertionRules = 'preceded by {\\ncapture "currency" {\\n"USD"\\n}\\n}\\ncapture "amount" {\\ndigits\\n}';
const asserted = compile(assertionRules);
const assertedMatch = new RegExp(asserted.source, "du").exec("USD123");
assert.deepEqual(assertedMatch?.indices?.[0], [3, 6]);
assert.deepEqual(assertedMatch?.indices?.groups?.currency, [0, 3]);
assert.equal(assertedMatch?.groups?.amount, "123");
assert.deepEqual(asserted.segments.filter(s => s.kind === "assertion").map(s => [s.edge, s.direction, s.negative]), [["start", "behind", false], ["end", "behind", false]]);
for (const source of ["(?<currency>USD)(?=(?<amount>[0-9]+))", "(?<=([ab]+)([bc]+))$", "(?!(a))\\\\1b", "(?<!USD)[0-9]+", "(?=(?!b)a)a"]) {
  const original = new RegExp(source, "du");
  const translated = regexToRules(new RegExp(source, "u"));
  const result = compile(translated.rules, { flags: translated.flags });
  const rebuilt = new RegExp(result.source, "d" + result.flags);
  for (const sample of ["", "USD123", "123", "abc", "b", "a", "😀"]) assert.deepEqual(rebuilt.exec(sample), original.exec(sample));
}
const lazyForward = compile("lazy digits");
const boundaryResult = compile("word boundary");
assert.equal(boundaryResult.segments[0].kind, "boundary");
assert.equal(boundaryResult.segments[0].negative, false);
assert.equal(toRegExp(boundaryResult).test("cat"), true);
assert.equal(toRegExp(boundaryResult).test("é"), false);
assert.equal(toRegExp(compile("not word boundary")).test(""), true);
assert.equal(regexToRules(toRegExp(boundaryResult)).rules, "word boundary");
const propertyResult = compile('one or more unicode property "L"');
assert.equal(propertyResult.segments[0].atomType, "unicodeProperty");
assert.equal(propertyResult.segments[0].property, "L");
assert.equal(propertyResult.segments[0].propertyType, "character");
const emojiString = compile('unicode property "RGI_Emoji"', { flags: "dv" });
assert.equal(emojiString.segments[0].propertyType, "string");
assert.equal(toRegExp(emojiString).exec("x👨‍👩‍👧y")[0], "👨‍👩‍👧");
assert.deepEqual(toRegExp(emojiString).exec("x👨‍👩‍👧y").indices[0], [1, 9]);
const stringSet = compile(${JSON.stringify('one of strings: "a", "ab", ""')}, { flags: "v" });
assert.equal(stringSet.segments[0].members[0].kind, "strings");
assert.deepEqual(stringSet.segments[0].members[0].values, ["a", "ab", ""]);
assert.equal(toRegExp(stringSet).exec("ab")[0], "ab");
assert.equal(toRegExp(stringSet).exec("")[0], "");
const nestedSet = compile(${JSON.stringify('character set subtraction {\ncharacter set intersection {\nrange "a" to "z"\nunicode property "ASCII"\n}\none of: "a", "e", "i", "o", "u"\n}')}, { flags: "dv" });
assert.equal(nestedSet.segments[0].operation, "subtraction");
assert.equal(nestedSet.segments[0].members[0].kind, "set");
assert.equal(nestedSet.segments[0].members[0].operation, "intersection");
assert.deepEqual(nestedSet.segments[0].members[0].endLocation, { line: 5, column: 1 });
assert.equal(toRegExp(nestedSet).exec("ab")[0], "b");
function checkSetSpans(members) { for (const member of members) { assert.equal(nestedSet.source.slice(member.sourceStart, member.sourceEnd), member.source); if (member.kind === "set") checkSetSpans(member.members); } }
checkSetSpans(nestedSet.segments[0].members);
for (const source of ${JSON.stringify(["[[]a]", String.raw`[^[\q{a|ab|}&&\p{ASCII}]]`, String.raw`[\q{a|ab|}--\q{ab}]`, String.raw`(?<x>[\p{RGI_Emoji}--\q{😀}])`])}) {
  const native = new RegExp(source, "dgiv");
  const translated = regexToRules(native);
  const result = toRegExp(compile(translated.rules, { flags: translated.flags }));
  for (const input of ["", "a", "A", "ab", "AB", "😀", "👨‍👩‍👧"]) { native.lastIndex = 0; result.lastIndex = 0; assert.deepEqual(result.exec(input), native.exec(input)); assert.equal(result.lastIndex, native.lastIndex); }
}
for (const source of ${JSON.stringify([String.raw`[\q{a|ab|}]b`, String.raw`(?<emoji>\p{RGI_Emoji})?`, String.raw`[\q{\u{d83d}\u{de00}|\u{d83d}}]`])}) {
  const native = new RegExp(source, "dgv");
  const translated = regexToRules(native);
  const result = toRegExp(compile(translated.rules, { flags: translated.flags }));
  for (const input of ["", "ab", "a", "😀", "👨‍👩‍👧"]) { native.lastIndex = 0; result.lastIndex = 0; assert.deepEqual(result.exec(input), native.exec(input)); assert.equal(result.lastIndex, native.lastIndex); }
}
assert.equal(toRegExp(propertyResult).exec("😀اردو")[0], "اردو");
const propertyComplement = compile('not unicode property "Lowercase_Letter"', { flags: "i" });
assert.equal(propertyComplement.segments[0].negative, true);
assert.equal(toRegExp(propertyComplement).test("a"), true);
assert.deepEqual(regexToRules(toRegExp(propertyComplement)), { rules: 'not unicode property "Lowercase_Letter"', flags: "i" });
const classResult = compile('one or more character class: unicode property "L", unicode property "M", "_"');
assert.equal(classResult.segments[0].atomType, "characterClass");
assert.equal(classResult.segments[0].members[1].value, "M");
assert.equal(toRegExp(classResult).exec("😀e\\u0301 اردو")[0], "e\\u0301");
const classOuter = compile('not character class: unicode property "Lowercase_Letter"', { flags: "i" });
assert.equal(toRegExp(classOuter).test("a"), false);
assert.deepEqual(regexToRules(toRegExp(classOuter)), { rules: 'not character class: unicode property "Lowercase_Letter"', flags: "i" });
if (toRegExp(lazyForward).exec("1234")?.[0] !== "1" || lazyForward.segments[0].repetition?.lazy !== true) throw new Error("Installed lazy compilation changed its preferred count or metadata");
for (const source of ["(?<number>[0-9]+?)", "(?<optional>a)??a", "(?:AB){1,3}?", "(?:)*?"]) {
  const original = new RegExp(source, "du");
  const translated = regexToRules(new RegExp(source, "u"));
  const result = compile(translated.rules, { flags: translated.flags });
  const rebuilt = new RegExp(result.source, "d" + result.flags);
  for (const sample of ["", "1234", "aa", "ABAB", "😀"]) assert.deepEqual(rebuilt.exec(sample), original.exec(sample));
}
const result = compile(${JSON.stringify(rules)});
const grouped = compile('start\\ncapture "outer" {\\ncapture "year" {\\n4 digits\\n}\\n}\\nend');
const captured = toRegExp(grouped).exec("2026");
if (captured?.[1] !== "2026" || captured?.groups?.year !== "2026" || grouped.segments.filter(s => s.kind === "group" && s.edge === "start")[1]?.captureIndex !== 2) throw new Error("Installed group compilation changed captures or numbering");
const reference = compile('start\\ncapture "word" {\\nletters\\n}\\nspace\\nsame as capture 1\\nend');
if (!toRegExp(reference).test("cat cat") || toRegExp(reference).test("cat dog") || reference.segments.find(s => s.kind === "backreference")?.captureIndex !== 1) throw new Error("Installed capture reference changed behavior");
let sourceReads = 0, flagReads = 0;
const snapshot = toRegExp({
  get segments() { throw new Error("Installed helper must not read unused segments"); },
  get source() { return ++sourceReads === 1 ? "^A.😀$" : "^CHANGED$"; },
  get flags() { return ++flagReads === 1 ? "isu" : "g"; }
});
if (sourceReads !== 1 || flagReads !== 1 || snapshot.source !== "^A.😀$" || snapshot.flags !== "isu" || !snapshot.test(${JSON.stringify("a\n😀")}) || snapshot.test("CHANGED")) throw new Error("Installed helper did not construct from its validated metadata");
let scopedResult;
try { scopedResult = compile('group with flags "i" {\\n"a"\\n}'); }
catch (error) { assert.equal(error.code, "UNSUPPORTED_TARGET_FEATURE"); }
const cachedScope = { source: "(?i:a)", flags: "u" };
if (scopedResult) assert.equal(toRegExp(cachedScope).test("A"), true);
else assert.throws(() => toRegExp(cachedScope), error => error instanceof SyntaxError || error.code === "UNSUPPORTED_TARGET_FEATURE");
assert.equal(toRegExp({ source: "[(?i:)]", flags: "u" }).test("("), true);
assert.equal(toRegExp({ source: "a{2001}", flags: "u" }).source, "a{2001}");
for (const [flags, expected] of [["", "u"], ["i", "iu"], ["s", "su"], ["is", "isu"], ["si", "isu"]]) {
  if (compile("digit", { flags }).flags !== expected) throw new Error("Wrong option flag normalization");
}
for (const flags of ["ii", "is\\n", "is".repeat(524288)]) {
  try { compile("digit", { flags }); throw new Error("Invalid option flags were accepted"); }
  catch (error) { if (!(error instanceof CompileError) || error.code !== "UNSUPPORTED_FLAGS" || error.line !== 1 || error.column !== 1) throw error; }
}
const foreign = runInNewContext("/^😀[A-Z]{2}$/isu");
const foreignTranslation = regexToRules(foreign);
const foreignPattern = toRegExp(compile(foreignTranslation.rules, { flags: foreignTranslation.flags }));
if (foreign instanceof RegExp || foreignTranslation.rules !== 'start\\n"😀"\\n2 uppercase letter\\nend' || foreignTranslation.flags !== "is" || !foreignPattern.test("😀ab") || foreignPattern.test("😀A")) throw new Error("Wrong cross-context regex translation");
Object.defineProperty(foreign, "source", { get() { throw new Error("Overridden source was read"); } });
Object.defineProperty(foreign, "flags", { get() { throw new Error("Overridden flags were read"); } });
Object.defineProperty(foreign, Symbol.match, { get() { throw new Error("Matching protocol was read"); } });
if (JSON.stringify(regexToRules(foreign)) !== JSON.stringify(foreignTranslation)) throw new Error("Metadata overrides changed native regex translation");
for (const source of ["^😀(AB)$", "^(?<letters>AB)$", "^(a(b)?)\\\\2$", "^(?<word>[A-Za-z]+)\\\\s\\\\k<word>$"]) {
  const original = new RegExp(source, "iu");
  const translated = regexToRules(original);
  const rebuilt = toRegExp(compile(translated.rules, { flags: translated.flags }));
  for (const sample of ["", "😀AB", "AB", "abb", "a", "cat cat", "CAT cat", "cat dog"]) {
    const expected = original.exec(sample), actual = rebuilt.exec(sample);
    if (JSON.stringify(actual && [...actual]) !== JSON.stringify(expected && [...expected]) || actual?.index !== expected?.index || JSON.stringify(actual?.groups) !== JSON.stringify(expected?.groups)) throw new Error("Installed group translation changed capture values or positions");
  }
}
const reverse = regexToRules(/^[A-Z]{2}-\\d{4}$/u);
if (reverse.rules !== 'start\\n2 uppercase letter\\n"-"\\n4 digit\\nend' || reverse.flags !== "") throw new Error("Wrong reverse-translation behavior");
if (compile(reverse.rules, { flags: reverse.flags }).source !== "^[A-Z]{2}-\\\\d{4}$") throw new Error("Reverse translation did not round-trip");
for (const [body, canonical, sample] of [["a-zA-Z", "A-Za-z", "Ab"], ["0-9a-fA-F", "0-9A-Fa-f", "0F"]]) {
  const translated = regexToRules(new RegExp("^[" + body + "]{2}$", "u"));
  const rebuilt = compile(translated.rules, { flags: translated.flags });
  if (rebuilt.source !== "^[" + canonical + "]{2}$" || !toRegExp(rebuilt).test(sample) || toRegExp(rebuilt).test("!?")) throw new Error("Wrong reordered class translation");
}
const emojiReverse = regexToRules(new RegExp(${JSON.stringify(unicodePairSource)}, "u"));
const emojiPattern = toRegExp(compile(emojiReverse.rules, { flags: emojiReverse.flags }));
if (!emojiPattern.test("😀😀") || emojiPattern.test("😀")) throw new Error("Reverse translation split a Unicode surrogate pair");
const padded = regexToRules(new RegExp("^(?:\\\\u{0001f600}A){2}$", "isu"));
const paddedPattern = toRegExp(compile(padded.rules, { flags: padded.flags }));
if (padded.rules !== 'start\\n2 "😀A"\\nend' || !paddedPattern.test("😀a😀a") || paddedPattern.test("😀A")) throw new Error("Leading-zero code-point escape translation changed matching");
const controlReverse = regexToRules(new RegExp(${JSON.stringify(controlLetterSource)}, "u"));
const controlPattern = toRegExp(compile(controlReverse.rules, { flags: controlReverse.flags }));
if (!controlPattern.test(${JSON.stringify("\n\n")}) || !controlPattern.test("XX") || controlPattern.test(${JSON.stringify("\n")}) || controlPattern.test("jj") || /[\\u0000-\\u0009\\u000b-\\u001f]/u.test(controlReverse.rules)) throw new Error("Reverse translation changed control-letter matching or display");
for (const source of ["^[._-]{2}$", "^[-._]{2}$"]) {
  const translated = regexToRules(new RegExp(source, "u"));
  const rebuilt = toRegExp(compile(translated.rules, { flags: translated.flags }));
  if (!rebuilt.test("-_") || rebuilt.test(".a") || rebuilt.test("-")) throw new Error("Reverse translation changed literal hyphen matching");
}
for (const source of ["a|b", "^(?:a|b)$", "(?<x>a)|(?<y>b)", "(?:|a)"]) {
  const translated = regexToRules(new RegExp(source, "u"));
  const result = compile(translated.rules, { flags: translated.flags });
  const original = new RegExp(source, "du");
  const rebuilt = new RegExp(result.source, "d" + result.flags);
  for (const text of ["", "a", "b", "ab", "😀a"]) assert.deepEqual(rebuilt.exec(text), original.exec(text));
}
const literalPipe = regexToRules(new RegExp("^[|]{2}$", "u"));
const pipePattern = toRegExp(compile(literalPipe.rules, { flags: literalPipe.flags }));
if (!pipePattern.test("||") || pipePattern.test("|b")) throw new Error("Literal pipe rejected or changed");
const positiveList = compile("start\\nzero or more one of: a, b\\nend");
const positiveReverse = regexToRules(toRegExp(positiveList));
const positiveRebuilt = compile(positiveReverse.rules, { flags: positiveReverse.flags });
if (positiveList.source !== "^[ab]*$" || positiveList.segments[1].explanation !== ${JSON.stringify('One of "a", "b". Zero or more times.')} || positiveRebuilt.segments[1].explanation !== positiveList.segments[1].explanation || !toRegExp(positiveRebuilt).test("abba") || toRegExp(positiveRebuilt).test("x")) throw new Error("Positive repeated list explained as exclusion");
const emptyGroup = regexToRules(new RegExp("(?:)+", "u"));
const emptyGroupPattern = toRegExp(compile(emptyGroup.rules, { flags: emptyGroup.flags }));
if (emptyGroup.rules !== "0 any character" || emptyGroup.flags !== "" || emptyGroupPattern.source !== ".{0}" || emptyGroupPattern.exec("😀text")?.[0] !== "" || emptyGroupPattern.exec("😀text")?.index !== 0) throw new Error("Empty group translation changed");
for (const [source, column, message] of ${JSON.stringify(reverseGroupCases)}) {
  try { regexToRules(new RegExp(source, "u")); throw new Error("Unsupported group accepted"); }
  catch (error) { if (!(error instanceof CompileError) || error.code !== "UNSUPPORTED_REGEX" || error.message !== message || error.line !== 1 || error.column !== column || !error.hint?.includes("nested groups, captures")) throw error; }
}
for (const [source, code, message] of ${JSON.stringify(reverseLimitCases)}) {
  try { regexToRules(new RegExp(source, "u")); throw new Error("Oversized translated rules accepted"); }
  catch (error) { if (!(error instanceof CompileError) || error.code !== code || error.message !== message || error.line !== 1 || error.column !== 1 || error.hint !== ${JSON.stringify("Simplify the regex so its translated rules fit these limits.")}) throw error; }
}
try { compile("start at least"); throw new Error("Incomplete minimum accepted"); }
catch (error) { if (!(error instanceof CompileError) || error.code !== "INVALID_REPETITION" || error.column !== 7 || error.hint !== ${JSON.stringify("Use `at least 3 digits`, with the minimum count before the item.")}) throw error; }
const trailingList = ${JSON.stringify('one of: "😀", ",",')};
try { compile(trailingList); throw new Error("Trailing list comma accepted"); }
catch (error) { if (!(error instanceof CompileError) || error.code !== "INVALID_CHARACTER_LIST" || error.column !== trailingList.length) throw error; }
const mixedAnchor = compile("start line end");
if (mixedAnchor.flags !== "mu" || toRegExp(mixedAnchor).exec("\\nA")?.index !== 0 || toRegExp(mixedAnchor).test("A\\n")) throw new Error("Mixed anchors lost their individual boundary modes");
const lineRepair = compile("line start\\n3 digits\\nline end");
if (lineRepair.flags !== "mu" || !toRegExp(lineRepair).test("note\\n123")) throw new Error("Mixed-anchor line repair changed");
const whitespace = compile("start\\nspaces\\nend");
if (whitespace.source !== "^\\\\s+$" || !toRegExp(whitespace).test(" \\t\\n") || toRegExp(whitespace).test("") || whitespace.segments[1].explanation !== "One or more whitespace characters, including line breaks.") throw new Error("Wrong whitespace sequence behavior");
if (!toRegExp(compile("start\\nbetween 0 and 2 spaces\\nend")).test("") || toRegExp(compile('start\\n3 " "\\nend')).test("\\t\\t\\t")) throw new Error("Wrong whitespace count or literal behavior");
if (result.source !== "^ABC\\\\d{3}$" || result.flags !== "u") throw new Error("Wrong source or flags");
if (!toRegExp(result).test("ABC123") || toRegExp(result).test("ABC12")) throw new Error("Wrong matching behavior");
if (result.segments.length !== 4 || !result.segments[2].explanation) throw new Error("Missing trace");
const excluded = compile("start\\ntext without: a, b\\nend");
if (excluded.source !== "^[^ab]*$" || !toRegExp(excluded).test("xyz") || toRegExp(excluded).test("cab")) throw new Error("Wrong text-exclusion behavior");
const hex = compile("2 hex digits");
if (hex.source !== "[0-9A-Fa-f]{2}" || !toRegExp(hex).test("0F") || toRegExp(hex).test("0G")) throw new Error("Wrong hexadecimal behavior");
const letters = compile("start between 2 and 4 letters\\nend");
const wordCharacters = compile("start\\nbetween 2 and 4 word characters\\nend", {flags: "i"});
if (wordCharacters.source !== "^\\\\w{2,4}$" || !toRegExp(wordCharacters).test("A_7") || !toRegExp(wordCharacters).test("Kſ") || toRegExp(wordCharacters).test("a-b") || compile("word character").source !== "\\\\w" || compile("word characters").source !== "\\\\w+") throw new Error("Wrong explicit word-character behavior");
for (const body of ["A-Za-z0-9_", "^_0-9a-zA-Z_"]) {
  const original = new RegExp("^[" + body + "]{2,4}$", "imsu");
  const translated = regexToRules(original);
  const phrase = body.startsWith("^") ? "not word" : "word";
  if (translated.rules !== "line start\\nbetween 2 and 4 " + phrase + "\\nline end" || translated.flags !== "ims") throw new Error("Wrong complete word-class translation");
  const rebuilt = toRegExp(compile(translated.rules, { flags: translated.flags }));
  for (const sample of ["A_7", "Kſ", "é😀", "a-b", "", "\\nA_7\\n"]) {
    const expected = original.exec(sample);
    const actual = rebuilt.exec(sample);
    if (actual?.[0] !== expected?.[0] || actual?.index !== expected?.index || rebuilt.flags !== original.flags) throw new Error("Installed word-class matching changed");
  }
}
const extendedWord = regexToRules(/^[A-Za-z0-9_.]+$/u);
assert.match(extendedWord.rules, /character class/);
const extendedWordRegex = toRegExp(compile(extendedWord.rules));
for (const input of ["A_7", "a.b", "é", "😀", "_"]) assert.deepEqual(extendedWordRegex.exec(input), /^[A-Za-z0-9_.]+$/u.exec(input));
const path = compile(${JSON.stringify(pathRules)});
if (path.source !== ${JSON.stringify(pathSource)} || !toRegExp(path).test("Équipe 😀") || toRegExp(path).test("folder/name") || toRegExp(path).test("a\\nname") || !path.segments[1].explanation.includes("Path segment character")) throw new Error("Wrong readable path behavior");
if (regexToRules(toRegExp(path)).rules !== "start\\nbetween 1 and 32 path segment character\\nend") throw new Error("Wrong readable path reverse translation");
const reorderedPath = regexToRules(new RegExp(${JSON.stringify(reorderedPathSource)}, "u"));
if (reorderedPath.rules !== "start\\nbetween 1 and 32 path segment character\\nend" || compile(reorderedPath.rules).source !== path.source) throw new Error("Equivalent path class did not become a readable rule");
if (letters.source !== "^[A-Za-z]{2,4}$" || !toRegExp(letters).test("aBc") || toRegExp(letters).test("A3") || toRegExp(letters).test("éé")) throw new Error("Wrong alphabetic behavior");
const foldedLetter = compile("start letter\\nend", { flags: "i" });
if (!toRegExp(foldedLetter).test("K") || !foldedLetter.segments[1].explanation.includes("Unicode equivalents")) throw new Error("Wrong letter case-folding behavior");
const bounded = compile(${JSON.stringify(boundedRules)});
if (bounded.source !== ${JSON.stringify(boundedSource)} || !toRegExp(bounded).test("12") || !toRegExp(bounded).test("1234") || toRegExp(bounded).test("1") || toRegExp(bounded).test("12345")) throw new Error("Wrong bounded repetition behavior");
if (bounded.segments[1].repetition?.kind !== "range" || bounded.segments[1].repetition.min !== 2 || bounded.segments[1].repetition.max !== 4) throw new Error("Missing range metadata");
const optional = compile("start\\noptional \\"-\\"\\nend");
const optionalPattern = toRegExp(optional);
if (
  optional.source !== "^-?$" ||
  !optionalPattern.test("") ||
  !optionalPattern.test("-") ||
  optionalPattern.test("--")
)
  throw new Error("Wrong optional repetition behavior");
if (
  optional.segments[1].repetition?.kind !== "range" ||
  optional.segments[1].repetition.min !== 0 ||
  optional.segments[1].repetition.max !== 1
)
  throw new Error("Missing optional range metadata");
const directional = compile(${JSON.stringify(directionRules)});
if (directional.source !== ${JSON.stringify(directionSource)} || !toRegExp(directional).test(${JSON.stringify(directionText)}) || directional.segments[0].text !== ${JSON.stringify(directionRules)}) throw new Error("Wrong direction-control behavior");
const controlled = compile(${JSON.stringify(controlRules)});
if (/[\\p{Control}\\u2028\\u2029]/u.test(controlled.source + controlled.segments[0].explanation) || !toRegExp(controlled).test(${JSON.stringify(controlText)}) || controlled.segments[0].text !== ${JSON.stringify(controlRules)}) throw new Error("Wrong control display or matching behavior");
const unfinished = ${JSON.stringify('start 2 "😀   ')};
try { compile(unfinished); throw new Error("Unfinished quote accepted"); }
catch (error) { if (!(error instanceof CompileError) || error.code !== "INVALID_QUOTE" || error.column !== unfinished.length + 1) throw error; }
for (const [rules, code, column] of ${JSON.stringify([
      ["start 2 'A'", "UNKNOWN_RULE", 9],
      ["one of: a, ‘B’", "INVALID_CHARACTER", 12],
      ["text without: a, `B`", "INVALID_CHARACTER", 18],
    ])}) {
  try { compile(rules); throw new Error("Unsupported quote style accepted"); }
  catch (error) { if (!(error instanceof CompileError) || error.code !== code || error.line !== 1 || error.column !== column || error.hint !== ${JSON.stringify('Use JSON double quotes for quoted text, such as `"A"`.')}) throw error; }
}
const quoteData = ${JSON.stringify("'A'")};
if (!toRegExp(compile(JSON.stringify(quoteData))).test(quoteData)) throw new Error("Quote data changed");
try { compile('start 3 ""'); throw new Error("Empty literal accepted"); }
catch (error) { if (!(error instanceof CompileError) || error.code !== "EMPTY_LITERAL" || error.column !== 9 || error.hint !== ${JSON.stringify("Use `start` and `end` on separate lines to match an empty string.")}) throw error; }
const emptyPattern = toRegExp(compile(${JSON.stringify("start\nend")}));
if (!emptyPattern.test("") || emptyPattern.test(${JSON.stringify("\n")})) throw new Error("Empty-input repair changed");
try { compile("unsupported words"); throw new Error("Unknown rule accepted"); }
catch (error) { if (!(error instanceof CompileError)) throw error; }
`,
  );
  run([smoke], { cwd: consumer });
  const typeSmoke = join(consumer, "type-smoke.mts");
  writeFileSync(
    typeSmoke,
    `import { CompileError, analyze, compile, editGroup, exportRegex, regexMatchingThroughLines, regexToRules, toRegExp, toSVG } from "regex-for-humans";
import type { AnalysisCode, AnalysisFinding, AnalysisResult, AssertionSegment, BoundarySegment, CharacterClassMember, CharacterClassSegment, ClassSetOperation, CompileOptions, CompileResult, ExportOptions, ExportTarget, GroupSegment, RegexExport, RegexSegment, Repetition, ReverseTranslation, SourceLocation, UnicodePropertySegment } from "regex-for-humans";
const editLocation: SourceLocation = { line: 1, column: 1 };
const exportTarget: ExportTarget = "python";
const exportOptions: ExportOptions = { target: exportTarget, flags: undefined };
const exportedCode: RegexExport = exportRegex("digit", exportOptions);
const captureMapping: RegexExport["captures"][number] | undefined = exportedCode.captures[0];
console.log(exportedCode.code, exportedCode.requirements, captureMapping);
// @ts-expect-error export input is readable rules, not a compiled JavaScript result
exportRegex(compile("digit"));
// @ts-expect-error source-code targets are explicitly enumerated
exportRegex("digit", { target: "perl" });
const editDefinition: Pick<GroupSegment, "capturing" | "name"> = { capturing: true, name: "label" };
const editableRules: string = ${JSON.stringify('capture "word" {\nletter\n}\nsame as capture "word"')};
const editedRules: string = editGroup(editableRules, editLocation, editDefinition, { flags: undefined });
const review: AnalysisResult = analyze(editedRules, { flags: undefined });
const reviewFinding: AnalysisFinding | undefined = review.warnings[0];
const reviewCode: AnalysisCode | undefined = reviewFinding?.code;
console.log(review.flags, review.limitations, reviewCode);
// @ts-expect-error analysis requires readable rule text
analyze(compile(editedRules));
// @ts-expect-error findings do not certify safety
review.safe;
compile(editedRules);
const diagram: string = toSVG(editedRules, { flags: undefined });
console.log(diagram);
// @ts-expect-error diagrams require readable rule text
toSVG(compile(editedRules));
// @ts-expect-error the new group definition requires a capture mode
editGroup(editableRules, editLocation, { name: "label" });
// @ts-expect-error a source location needs both line and column
editGroup(editableRules, { line: 1 }, editDefinition);
const result: CompileResult = compile("start 3 digits\\nend", { flags: "i" });
const lazyResult: CompileResult = compile("lazy digits");
const lazyRange: Repetition = { kind: "range", min: 2, max: 4, lazy: true };
const lazyPreference: boolean | undefined = lazyRange.lazy;
console.log(lazyResult, lazyPreference);
const defaults: CompileOptions = Object.freeze({ flags: undefined });
compile("digit", defaults);
compile("digit", { flags: undefined });
function compileWithFlags(flags: string | undefined): CompileResult {
  return compile("digit", { flags });
}
compileWithFlags(undefined);
compileWithFlags("i");
const regex: RegExp = toRegExp(result);
const cached = Object.freeze({ source: result.source, flags: result.flags });
const cachedRegex: RegExp = toRegExp(cached);
const pairRegex: RegExp = toRegExp({ source: result.source, flags: result.flags });
const fullRegex: RegExp = toRegExp({ source: result.source, flags: result.flags, segments: result.segments });
const segment: RegexSegment = result.segments[0];
if (segment.kind === "atom" && segment.atomType === "characterClass") {
  const characterClass: CharacterClassSegment = segment;
  const member: CharacterClassMember = characterClass.members[0];
  const sourceStart: number = member.sourceStart;
  if (member.kind === "range") { const from: string = member.from; console.log(from); }
  if (member.kind === "unicodeProperty") { const negative: boolean = member.negative; console.log(negative, member.propertyLocation); }
  if (member.kind === "strings") { const values: string[] = member.values; console.log(values); }
  if (member.kind === "stringCodePoints") { const points: string[] = member.codePoints; console.log(points); }
  if (member.kind === "set") { const operation: ClassSetOperation = member.operation; const children: CharacterClassMember[] = member.members; const closingLine: number = member.endLocation.line; console.log(operation, children, closingLine); }
  const operation: ClassSetOperation | undefined = characterClass.operation;
  console.log(operation, characterClass.endLocation?.column);
  console.log(sourceStart, characterClass.negative);
}
if (segment.kind === "atom" && segment.atomType === "unicodeProperty") {
  const property: UnicodePropertySegment = segment;
  const alias: string = property.property;
  const propertyType: "character" | "string" = property.propertyType;
  const negative: boolean = property.negative;
  const repetition: Repetition | null = property.repetition;
  console.log(alias, propertyType, negative, repetition);
}
if (segment.kind === "boundary") {
  const boundary: BoundarySegment = segment;
  const negative: boolean = boundary.negative;
  console.log(negative);
}
if (segment.kind === "assertion") {
  const assertion: AssertionSegment = segment;
  const direction: "ahead" | "behind" = assertion.direction;
  const negative: boolean = assertion.negative;
  const edge: "start" | "end" = assertion.edge;
  console.log(direction, negative, edge);
}
if (segment.kind === "backreference") {
  const reference: string | number = segment.reference;
  const index: number = segment.captureIndex;
  console.log(reference, index);
}
if (segment.kind === "group") {
  const index: number | null = segment.captureIndex;
  const name: string | null = segment.name;
  const edge: "start" | "end" = segment.edge;
  const capturing: boolean = segment.capturing;
  console.log(index, name, edge, capturing);
}
if (segment.kind === "alternation") {
  const edge: "start" | "branch" | "end" = segment.edge;
  const alternatives: number = segment.alternatives;
  const repetition: Repetition | null = segment.repetition;
  console.log(edge, alternatives, repetition);
}
const source: string = regexMatchingThroughLines("digits");
const range: Repetition = { kind: "range", min: 2, max: 4 };
const max: number = range.max;
const atLeast: Repetition = { kind: "atLeast", min: 3 };
const reverse: ReverseTranslation = regexToRules(/^\\d{3,}$/u);
const rules: string = reverse.rules;
const line: number = new CompileError("UNKNOWN_RULE", "Invalid rule", { line: 1, column: 1 }).toJSON().line;
const rangedError = new CompileError("INVALID_REPETITION", "Invalid count", { line: 1, column: 7, endColumn: 10 });
const endColumn: number | undefined = rangedError.endColumn;
const jsonEndColumn: number | undefined = rangedError.toJSON().endColumn;
// @ts-expect-error end columns are numeric UTF-16 positions
new CompileError("INVALID_REPETITION", "Invalid count", { line: 1, column: 7, endColumn: "10" });
// @ts-expect-error rules must be a string
compile(3);
// @ts-expect-error flags must be a string
compile("digits", { flags: 3 });
// @ts-expect-error null is not a compiler flag default
compile("digits", { flags: null });
// @ts-expect-error metadata needs both source and flags
toRegExp({ source: "a" });
// @ts-expect-error metadata needs a source
toRegExp({ flags: "u" });
// @ts-expect-error source must be a string
toRegExp({ source: 3, flags: "u" });
// @ts-expect-error flags must be a string
toRegExp({ source: "a", flags: 3 });
// @ts-expect-error native metadata flags cannot be undefined
toRegExp({ source: "a", flags: undefined });
// @ts-expect-error metadata cannot be null
toRegExp(null);
// @ts-expect-error metadata cannot be a string
toRegExp("a");
void [regex, cachedRegex, pairRegex, fullRegex, segment, source, line, max];
`,
  );
  run(
    [
      join(root, "node_modules", "typescript", "bin", "tsc"),
      "--strict",
      "--exactOptionalPropertyTypes",
      "--noEmit",
      "--module",
      "NodeNext",
      "--moduleResolution",
      "NodeNext",
      typeSmoke,
    ],
    { cwd: consumer },
  );
  const cliArgs = [npmCli, "exec", "--offline", "--yes=false", "--", "regex-for-humans"];
  const quotedFailure = spawnSync(process.execPath, [...cliArgs, "--json", "-"], {
    cwd: consumer,
    input: quotedEscapeRules,
    encoding: "utf8",
  });
  const quotedError = JSON.parse(quotedFailure.stderr).error;
  if (
    quotedFailure.status !== 1 ||
    quotedFailure.stdout !== "" ||
    quotedError.code !== "INVALID_QUOTE" ||
    quotedError.column !== 4 ||
    quotedError.endColumn !== 6
  )
    throw new Error("Installed CLI lost the complete invalid JSON escape range.");
  const installedStrings = JSON.parse(
    run([...cliArgs, "--flags=dgv", "--json", "-"], {
      cwd: consumer,
      input: 'capture "value" {\n  one of strings: "a", "ab", ""\n}',
    }),
  );
  const stringMatch = new RegExp(installedStrings.source, installedStrings.flags).exec("ab");
  if (installedStrings.flags !== "dgv" || stringMatch?.groups.value !== "ab")
    throw new Error("Installed CLI changed native string-set matching or flags.");
  const installedStringReverse = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], {
      cwd: consumer,
      input: String.raw`/[\q{a|ab|}]/dgv`,
    }),
  );
  if (
    installedStringReverse.flags !== "dgv" ||
    installedStringReverse.rules !== 'character class: string "a", string "ab", string ""'
  )
    throw new Error("Installed CLI reverse lost native string-set members or flags.");
  const installedSets = JSON.parse(
    run([...cliArgs, "--flags=dv", "--json", "-"], {
      cwd: consumer,
      input: 'character set intersection {\nrange "a" to "z"\nnone of: "a", "e", "i", "o", "u"\n}',
    }),
  );
  if (
    installedSets.source !== "[[a-z]&&[^aeiou]]" ||
    installedSets.segments[0].operation !== "intersection"
  )
    throw new Error("Installed CLI lost native intersection structure.");
  const installedSetReverse = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], {
      cwd: consumer,
      input: "/[[a-z]--[aeiou]]/dv",
    }),
  );
  if (
    !installedSetReverse.rules.includes("character set subtraction {") ||
    installedSetReverse.flags !== "dv"
  )
    throw new Error("Installed CLI reverse lost native subtraction or flags.");
  for (const reverse of [false, true]) {
    const invalidUtf8 = spawnSync(
      process.execPath,
      [...cliArgs, ...(reverse ? ["--reverse"] : []), "--json", "-"],
      { cwd: consumer, input: Buffer.from([0xff]), encoding: "utf8" },
    );
    if (
      invalidUtf8.status !== 1 ||
      invalidUtf8.stdout !== "" ||
      JSON.parse(invalidUtf8.stderr).error.code !== "CLI_ERROR" ||
      JSON.parse(invalidUtf8.stderr).error.message !==
        "Input must be valid UTF-8. Save the input as UTF-8 and try again."
    ) {
      throw new Error("Installed CLI did not explain how to repair malformed UTF-8 in both modes.");
    }
  }
  const version = run([...cliArgs, "--version"], { cwd: consumer });
  if (version !== manifest.version) throw new Error("Installed CLI reported a different version.");
  const help = run([...cliArgs, "--help"], { cwd: consumer });
  // Both use files of their own: the time-limited process and the MCP server.
  if (!run([...cliArgs, "^(a+)+$"], { cwd: consumer }).includes("Slow:"))
    throw new Error("The installed CLI did not measure a slow regex.");
  const request = { name: "explain_regex", arguments: { regex: "^\\d+$" } };
  const reply = run([...cliArgs, "--mcp"], {
    cwd: consumer,
    input: `${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: request })}\n`,
  });
  if (!JSON.parse(reply).result?.content?.[0]?.text.includes("one or more digits"))
    throw new Error("The installed MCP server did not explain a regex.");
  const example = help.match(/printf '([^']+)' \| regex-for-humans/u);
  if (!example) throw new Error("Installed CLI help is missing its first-use example.");
  const exampleResult = run(cliArgs, {
    cwd: consumer,
    input: example[1].replaceAll("\\n", "\n"),
  });
  if (exampleResult !== "/^ABC\\d{3}$/u" || !help.includes(`  # ${exampleResult}`)) {
    throw new Error("Installed CLI help example did not produce its documented expression.");
  }
  const cliResult = JSON.parse(run([...cliArgs, "--json", "-"], { cwd: consumer, input: rules }));
  if (cliResult.source !== "^ABC\\d{3}$" || cliResult.flags !== "u") {
    throw new Error("Installed CLI produced an unexpected expression.");
  }
  const commentCli = JSON.parse(
    run([...cliArgs, "--json", "-"], {
      cwd: consumer,
      input: '# unfinished " }\nstart\n"#"\nend',
    }),
  );
  if (
    commentCli.source !== "^#$" ||
    commentCli.flags !== "u" ||
    commentCli.segments[0].line !== 2
  ) {
    throw new Error("Installed CLI lost whole-line comments or their source positions.");
  }
  const flagged = JSON.parse(
    run([...cliArgs, "--flags=ygvsimd", "--json", "-"], { cwd: consumer, input: "digit" }),
  );
  if (flagged.flags !== "dgimsvy") throw new Error("Installed CLI lost native flags.");
  for (const args of [
    ["--ignore-case", "--dot-all", "--flags=ygvsimd"],
    ["--flags=ygvsimd", "--ignore-case", "--dot-all"],
  ]) {
    const merged = JSON.parse(
      run([...cliArgs, ...args, "--json", "-"], { cwd: consumer, input: "digit" }),
    );
    if (merged.flags !== "dgimsvy")
      throw new Error("Installed CLI aliases depend on argument order.");
  }
  const flaggedReverse = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], { cwd: consumer, input: "/a/dgimsvy" }),
  );
  if (flaggedReverse.flags !== "dgimsvy" || flaggedReverse.rules !== '"a"')
    throw new Error("Installed CLI reverse lost flag options.");
  const reverseRules = run([...cliArgs, "--reverse", "-"], {
    cwd: consumer,
    input: String.raw`/^[A-Z]{2}-\d{4}$/u`,
  });
  if (!readme.includes(`\`\`\`text\n${reverseRules}\n\`\`\``)) {
    throw new Error("The installed README reverse example does not show the rules the CLI writes.");
  }
  if (stable) {
    const reading = JSON.parse(
      run([...cliArgs, "--json", "/^\\d{4}$/", "2026"], { cwd: consumer }),
    );
    if (
      reading.source !== "^\\d{4}$" ||
      reading.flags !== "" ||
      reading.test?.index !== 0 ||
      reading.test.value !== "2026"
    ) {
      throw new Error("The installed CLI did not read and test the original no-flag pattern.");
    }
  }
  const reverseCli = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], { cwd: consumer, input: "/^A.$/isu" }),
  );
  if (reverseCli.rules !== 'start\n"A"\nany character\nend' || reverseCli.flags !== "is") {
    throw new Error("The installed CLI did not preserve reverse translation and its flags.");
  }
  const literalInput = "/^😀$/u";
  const lazyCli = JSON.parse(
    run([...cliArgs, "--json", "-"], { cwd: consumer, input: "lazy digits" }),
  );
  if (lazyCli.segments[0].repetition?.lazy !== true)
    throw new Error("Installed CLI lost lazy metadata.");
  const lazyImport = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], { cwd: consumer, input: "/a+?/u" }),
  );
  if (lazyImport.rules !== 'lazy one or more "a"')
    throw new Error("Installed CLI lost lazy import semantics.");
  const assertionCli = JSON.parse(
    run([...cliArgs, "--json", "-"], {
      cwd: consumer,
      input: 'preceded by {\n"USD"\n}\ndigits',
    }),
  );
  if (assertionCli.source !== "(?<=USD)\\d+" || assertionCli.segments[0].direction !== "behind")
    throw new Error("Installed CLI lost lookbehind semantics or metadata.");
  const assertionImport = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], {
      cwd: consumer,
      input: "/USD(?=[0-9]+)/u",
    }),
  );
  if (assertionImport.rules !== '"USD"\nfollowed by {\none or more digit\n}')
    throw new Error("Installed CLI lost lookahead import semantics.");
  const boundaryCli = JSON.parse(
    run([...cliArgs, "--json", "-"], { cwd: consumer, input: "word boundary" }),
  );
  if (boundaryCli.source !== "\\b" || boundaryCli.segments[0].kind !== "boundary")
    throw new Error("Installed CLI lost word boundary semantics or metadata.");
  const boundaryImport = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], { cwd: consumer, input: "/\\B/iu" }),
  );
  if (boundaryImport.rules !== "not word boundary" || boundaryImport.flags !== "i")
    throw new Error("Installed CLI lost non-word boundary import semantics.");
  const propertyCli = JSON.parse(
    run([...cliArgs, "--json", "--ignore-case", "-"], {
      cwd: consumer,
      input: 'not unicode property "Lowercase_Letter"',
    }),
  );
  if (
    propertyCli.segments[0].property !== "Lowercase_Letter" ||
    !new RegExp(propertyCli.source, propertyCli.flags).test("a")
  )
    throw new Error("Installed CLI lost Unicode property complement semantics.");
  const propertyImport = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], {
      cwd: consumer,
      input: String.raw`/\p{Script=Greek}+?/iu`,
    }),
  );
  if (
    propertyImport.rules !== 'lazy one or more unicode property "Script=Greek"' ||
    propertyImport.flags !== "i"
  )
    throw new Error("Installed CLI lost Unicode property import semantics.");
  const paddedLiteral = `${"\u00a0".repeat(REGEX_LITERAL_INPUT_LIMIT - literalInput.length)}${literalInput}`;
  const classCli = JSON.parse(
    run([...cliArgs, "--json", "-"], {
      cwd: consumer,
      input: 'character class: range "α" to "ω", digit',
    }),
  );
  if (classCli.source !== "[α-ω\\d]" || classCli.segments[0].members[0].kind !== "range")
    throw new Error("Installed CLI lost character-class range metadata.");
  const classImport = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], {
      cwd: consumer,
      input: String.raw`/[^\p{L}\p{M}_]/iu`,
    }),
  );
  if (
    classImport.rules !== 'not character class: unicode property "L", unicode property "M", "_"' ||
    classImport.flags !== "i"
  )
    throw new Error("Installed CLI lost character-class property negation.");
  const paddedReverse = JSON.parse(
    run([...cliArgs, "--reverse", "--json", "-"], { cwd: consumer, input: paddedLiteral }),
  );
  if (paddedReverse.rules !== 'start\n"😀"\nend' || paddedReverse.flags !== "") {
    throw new Error("Installed CLI did not accept the exact padded input boundary.");
  }
  const paddedFailure = spawnSync(process.execPath, [...cliArgs, "--reverse", "--json", "-"], {
    cwd: consumer,
    input: ` ${paddedLiteral}`,
    encoding: "utf8",
  });
  const paddedError = JSON.parse(paddedFailure.stderr).error;
  if (
    paddedFailure.status !== 1 ||
    paddedFailure.stdout !== "" ||
    paddedError.code !== "CLI_ERROR" ||
    paddedError.message !==
      "Regex input cannot exceed 16392 UTF-16 code units, including delimiters, flags and outer whitespace."
  ) {
    throw new Error("Installed CLI did not reject excess padding with the complete input limit.");
  }
  const boundedCli = JSON.parse(
    run([...cliArgs, "--json", "-"], { cwd: consumer, input: boundedRules }),
  );
  if (boundedCli.source !== boundedSource || boundedCli.segments[1].repetition?.max !== 4) {
    throw new Error("Installed CLI did not preserve bounded repetition.");
  }
  const directionOutput = run([...cliArgs, "--json", "-"], {
    cwd: consumer,
    input: directionRules,
  });
  const directionCli = JSON.parse(directionOutput);
  if (
    /\p{Bidi_Control}/u.test(directionOutput) ||
    directionCli.source !== directionSource ||
    directionCli.segments[0].text !== directionRules
  ) {
    throw new Error(
      "Installed CLI did not expose direction controls or preserve original rule text.",
    );
  }
  const controlOutput = run([...cliArgs, "--json", "-"], {
    cwd: consumer,
    input: controlRules,
  });
  const controlCli = JSON.parse(controlOutput);
  if (
    /[\p{Control}\u2028\u2029]/u.test(controlOutput) ||
    controlCli.segments[0].text !== controlRules ||
    !new RegExp(controlCli.source, controlCli.flags).test(controlText)
  ) {
    throw new Error("Installed CLI did not expose terminal controls or preserve matching data.");
  }
  if (createHash("sha256").update(readFileSync(tarball)).digest("hex") !== archiveHash) {
    throw new Error("The archive changed during consumer verification.");
  }
  if (destination) {
    mkdirSync(output, { recursive: true });
    copyFileSync(tarball, destination, constants.COPYFILE_EXCL);
  }
  process.stdout.write(
    `Verified ${packageInfo.filename} (${packageInfo.size} bytes, SHA-256 ${archiveHash}) in a clean consumer.\n`,
  );
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
