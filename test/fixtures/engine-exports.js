import { readFileSync } from "node:fs";

export const FOREIGN_TARGETS = ["python", "rust", "go", "java", "csharp", "php", "ruby"];
const assertions = ["python", "java", "csharp", "php", "ruby"];
const conditionalReferences = ["python", "csharp", "php"];

export const INPUTS = [
  "",
  "a",
  "b",
  "ab",
  "aba",
  "abab",
  "abc",
  "abca",
  "abcb",
  "bcbcbc",
  "aa",
  "aaa",
  "xax",
  "123",
  "١٢٣",
  "१२३",
  "a:123",
  "ABC:12",
  "abc:0000",
  "_cat_",
  "cat",
  "cat\u0301",
  "écaté",
  "é",
  "K",
  "ſ",
  "😀",
  "😀😀",
  "😀a😀",
  "a😀",
  "a\nb",
  "a\rb",
  "a\r\nb",
  "a\u2028b",
  "a\u2029b",
  "\n",
  "\r",
  "\r\n",
  "\u2028",
  "\u2029",
  "\u0085",
  "\ufeff",
  "\u180e",
  "\u202f",
  "\0",
  "\t",
  "USD123",
  "EUR123",
  "abx",
  "bbx",
  "aax",
  "bax",
  "USD",
  "USD1",
  "مرحبا",
  "اردو",
  "漢字",
  "e\u0301",
];
const literal = 'a\0\t\r\n\u2028\u2029"\\/#{}~$😀مرحبا اردو\u202e';
// biome-ignore lint/suspicious/noTemplateCurlyInString: These are literal PHP/Ruby template inputs.
const templateLiteral = "$USER ${name} {$name} #{1 + 2} \"quotes\" 'apostrophe' \\ ~ مرحبا اردو 😀";
const manifest = [
  "start",
  '"incoming/"',
  'optional "nightly/"',
  "between 1 and 32 path segment characters",
  '"/v"',
  "between 1 and 3 digits",
  '"."',
  "between 1 and 3 digits",
  '"."',
  "between 1 and 3 digits",
  '"/linux-arm64/widget_"',
  "8 digits",
  '"_"',
  "8 hex digits",
  '".tar.gz\\t"',
  "64 hex digits",
  '"\\t"',
  "between 1 and 12 digits",
  "end",
].join("\n");
const row = `incoming/nightly/team/v1.2.3/linux-arm64/widget_20261010_aBcD0123.tar.gz\t${"aB09".repeat(16)}\t123`;

export const EXPORT_CASES = [
  {
    name: "manifest",
    rules: manifest,
    inputs: [
      row,
      row.replace("nightly/", ""),
      `${row}\n`,
      row.replace("team", ".."),
      row.replace("team", "team\\x"),
      row.replace("team", "team\0"),
      row.replace("123", "1234567890123"),
    ],
  },
  {
    name: "literal-controls-and-source-quoting",
    rules: `start\n${JSON.stringify(literal)}\nend`,
    inputs: [literal, `${literal}\n`, "", literal.replace("😀", "a")],
  },
  {
    name: "literal-template-data",
    rules: `start\n${JSON.stringify(templateLiteral)}\nend`,
    inputs: [
      templateLiteral,
      `${templateLiteral}\n`,
      templateLiteral.replace("$USER", "alice"),
      templateLiteral.replace("#{1 + 2}", "3"),
      "",
    ],
  },
  {
    name: "mixed-named-captures",
    rules: 'start\ncapture "اسم" {\nletters\n}\n":"\ncapture {\nbetween 1 and 3 digits\n}\nend',
  },
  {
    name: "repeated-mandatory-captures",
    rules: 'start\n2 capture "outer" {\n"a"\ncapture {\n"b"\n}\n}\nend',
  },
  {
    name: "unbounded-mandatory-captures",
    rules: 'start\nzero or more capture "outer" {\n"a"\ncapture {\n"b"\n}\n}\nend',
  },
  { name: "optional-empty-capture", rules: 'start\noptional capture "empty" {\n}\n"b"\nend' },
  { name: "dot", rules: 'capture "value" {\nany character\n}' },
  { name: "dotall", rules: 'capture "value" {\nany text\n}', flags: "s" },
  { name: "digits", rules: 'capture "value" {\ndigits\n}' },
  { name: "negative-digit", rules: 'capture "value" {\none or more not digit\n}' },
  { name: "spaces", rules: 'capture "value" {\none or more space\n}' },
  { name: "not-space", rules: 'capture "value" {\none or more not space\n}' },
  {
    name: "word-boundaries",
    rules: 'word boundary\ncapture "value" {\none or more word\n}\nword boundary',
  },
  {
    name: "non-word-boundaries",
    rules: 'not word boundary\noptional "a"',
    targets: [],
    exportError: "EXPORT_ZERO_WIDTH_POSITION",
  },
  {
    name: "astral-range",
    rules: 'start\ncapture "value" {\none or more character class: range "😀" to "😿"\n}\nend',
    inputs: ["😀", "😿", "😀😿", "🙂", "a", "😀a", "", "😀\n"],
  },
  {
    name: "scalar-universe",
    rules: 'capture "value" {\nnot character set union {\n}\n}',
    flags: "v",
  },
  { name: "empty-set", rules: 'character set intersection {\n"a"\n"b"\n}', flags: "v" },
  {
    name: "finite-set-algebra",
    rules:
      'start\ncapture "value" {\none or more character set intersection {\nrange "a" to "z"\nnone of: "a", "e", "i", "o", "u"\n}\n}\nend',
    flags: "v",
  },
  {
    name: "finite-string-backtracking",
    rules:
      'start\ncapture "value" {\nlazy between 1 and 3 one of strings: "a", "ab", ""\n}\n"b"\nend',
    flags: "v",
  },
  {
    name: "finite-string-subtraction",
    rules:
      'capture "value" {\ncharacter set subtraction {\none of strings: "a", "ab", "", "😀"\ncharacter set union {\nstring "ab"\nstring ""\n}\n}\n}',
    flags: "v",
  },
  { name: "absolute-with-m", rules: 'start\n"a"\nend', flags: "m" },
  {
    name: "line-anchors",
    rules: 'line start\ncapture "value" {\noptional "a"\n}\nline end',
    targets: assertions,
  },
  {
    name: "mandatory-reference",
    rules: 'start\ncapture "value" {\none or more letter\n}\n"-"\nsame as capture "value"\nend',
    inputs: ["a-a", "ab-ab", "a-ab", "😀-😀", "abc-abc\n", ""],
    targets: assertions,
  },
  {
    name: "optional-reference",
    rules: 'start\noptional capture "value" {\n"a"\n}\n"b"\nsame as capture "value"\nend',
    targets: conditionalReferences,
  },
  {
    name: "negative-assertion-reference",
    rules: 'not followed by {\ncapture "forbidden" {\n"x"\n}\n}\n"a"\nsame as capture "forbidden"',
    targets: conditionalReferences,
  },
  {
    name: "lookahead-capture",
    rules: '"USD"\nfollowed by {\ncapture "amount" {\ndigits\n}\n}',
    targets: assertions,
  },
  {
    name: "fixed-lookbehind-capture",
    rules: 'preceded by {\ncapture "currency" {\n"USD"\n}\n}\ncapture "amount" {\ndigits\n}',
    targets: assertions,
  },
  { name: "astral-lookbehind", rules: 'preceded by {\n"😀"\n}\n"a"', targets: assertions },
  {
    name: "variable-lookbehind",
    rules: 'preceded by {\noptional "a"\n"b"\n}\n"x"',
    targets: ["java", "csharp"],
  },
  {
    name: "backward-capture-direction",
    rules: 'preceded by {\ncapture "value" {\none or more letter\n}\n}\nend',
    targets: ["csharp"],
  },
].map((item) => ({ targets: FOREIGN_TARGETS, flags: "", inputs: INPUTS, ...item }));

const guideRecipes = JSON.parse(
  readFileSync(new URL("../../scripts/recipe-pages.json", import.meta.url), "utf8"),
);
const recipes = JSON.parse(
  readFileSync(new URL("./product-scenarios.json", import.meta.url), "utf8"),
);
for (const { id } of guideRecipes) {
  const { rules, flags, positive, negative } = recipes.find((recipe) => recipe.id === id);
  EXPORT_CASES.push({
    name: `guide-${id}`,
    rules,
    flags,
    inputs: [...positive, ...negative],
    targets: id === "after-last-slash" ? ["python", "java"] : ["python", "go", "java"],
  });
}
