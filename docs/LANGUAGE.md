# The Regex For Humans language

Version 1 compiles fixed English rules into JavaScript `RegExp`. It does not guess from free-form text or examples. This guide describes the `0.1.0-dev.11` preview: whole-line comments, groups, lazy repetition, lookaround, boundaries, Unicode properties/classes, native v sets and all eight JavaScript flags.

Write one rule per line. `start` or `line start` can prefix the first rule. Keywords are case-insensitive; quoted text keeps its case. Leading and trailing spaces are ignored.

Separate rules with LF, CRLF, CR, U+2028 or U+2029.

Input and line anchors can be combined. Each retains its own meaning, including across groups and alternatives: `start` / `end` remain absolute while `line start` / `line end` use native multiline boundaries. Duplicate or misplaced anchors remain positioned errors. Mixed anchor modes are included in npm `0.1.0-dev.8`.

## 🏗️ Larger worked examples

The [complex-examples guide](COMPLEX-EXAMPLES.md) combines these atoms into an access log, structured event, artifact manifest and multiline order. It includes complete regexes, every generated explanation, accepted/rejected inputs and capture/nested-group import examples.

## Engine exports

`exportRegex` and CLI `--target` are included in npm `0.1.0-dev.8`; the hosted workshop offers **Export to a programming language**. JavaScript and TypeScript generate code for the existing ECMAScript pattern. The other targets translate supported regex semantics through the validated AST before quoting the resulting pattern as source code. Quoting alone is not an engine conversion.

From the repository root:

```js
import { exportRegex } from "./index.js";

const result = exportRegex('capture "field" {\n3 digits\n}', { target: "python" });
console.log(result.code);
console.log(result.captures); // [{ index: 1, name: "field", targetName: "g1" }]
console.log(result.requirements);
```

```sh
node bin/regex-for-humans.js --target python rules.txt
node bin/regex-for-humans.js --target=python --json rules.txt
```

The API accepts `ExportOptions` with `target` and the existing `flags`; the default target is `javascript`. `RegexExport` returns `target`, `engine`, target regex `source`, target-native `flags`, canonical ECMAScript `originalFlags`, quoted source `code`, `captures` and `requirements`. It does not return JavaScript source spans for the translated pattern. CLI text mode writes code to stdout and requirements/capture mapping to stderr; JSON mode returns the full object. `--target` cannot be combined with `--reverse` or `--explain`. Positioned `CompileError` diagnostics retain the original rules' line/column.

| Target | Engine profile | Assertions and references |
| --- | --- | --- |
| `javascript`, `typescript` | Existing runtime's ECMAScript RegExp | Existing compiler semantics and all supported flags |
| `python` | Python 3.14 `re` | Lookahead; fixed-width lookbehind; conditional handling of unset backward references |
| `rust` | Rust `regex` 1.13 | No lookaround/backreferences; no portable line anchors |
| `go` | Go 1.22 `regexp` | No lookaround/backreferences; no portable line anchors; nested counted repetition respects the native 1,000-count limit |
| `java` | Java 17 `Pattern` | Lookahead; finite-width lookbehind with capture restrictions; backward references only when the capture must participate |
| `csharp` | .NET 10 `Regex` | Lookahead; backward lookbehind; conditional handling of unset references; 1,200ms constructor match timeout |
| `php` | PHP 8 / PCRE2 fixed-lookbehind profile | Native corpus verified on PHP 8.5.11 / PCRE2 10.44; lookahead, fixed-width top-level lookbehind alternatives and conditional unset references |
| `ruby` | Ruby 2.6 `Regexp` | Lookahead; fixed-width top-level lookbehind alternatives; no captures in negative lookbehind; references require capture participation |

Foreign targets require **well-formed Unicode input**: lone surrogate code units and malformed UTF-8 are outside their contract. The backend emits explicit ECMAScript ASCII digit/word sets, whitespace and line terminators, translates finite Unicode-set algebra, and handles scalar atoms in .NET's UTF-16 engine. `m`, `s`, `u` and `v` are lowered through the AST; the native flags field is empty except PHP's `u`. JavaScript `d`, `g`, `i` and `y` are rejected with `UNSUPPORTED_EXPORT_FLAGS`: native indices, stateful cursors and Unicode case folding are not silently approximated. Native Unicode character/string properties remain unsupported because the engines' Unicode editions and membership have not been proved equivalent.

Every foreign capture uses an ASCII `gN` name, including originally unnamed captures; `captures` maps the original opening-order index/name to that target name. Read target captures by **mapped name**, treating inactive or missing names as absent. Rust can remove a `{0}` capture and renumber later groups. Original numeric indices identify the ECMAScript groups; they do not promise native numbering, match-array shape, UTF-16 indices or `lastIndex` behavior. The workshop shows the mapping and requirements; **Download export JSON** retains them alongside the code. The downloaded code constructs a pattern and does not run the workshop's examples in the selected engine. Example matching still uses the isolated JavaScript worker.

Unsupported translations explain their reason rather than emit approximate matching. Important diagnostics include `EXPORT_LOOKAROUND`, `EXPORT_LINE_ANCHOR`, `EXPORT_BACKREFERENCE`, `EXPORT_UNSET_REFERENCE`, `EXPORT_LOOKBEHIND_REFERENCE`, `EXPORT_LOOKBEHIND_WIDTH`, `EXPORT_LOOKBEHIND_CAPTURE`, `EXPORT_CAPTURE_RESET`, `EXPORT_NULLABLE_REPETITION`, `EXPORT_UNICODE_PROPERTY`, `EXPORT_LONE_SURROGATE`, `EXPORT_ZERO_WIDTH_POSITION`, `EXPORT_REPETITION_LIMIT` and `EXPORT_OUTPUT_TOO_LARGE`. A nullable non-word-boundary pattern can expose a surrogate-interior zero-width position in the source engine; foreign scalar profiles reject that case. Variable repetition over a nullable composite and captures that can disappear in a later iteration also fail until their semantics can be preserved. Shared input, depth, repetition and output budgets still apply; target compilers impose their own resource limits.

`npm run test:exports` compiles and runs generated snippets with installed native SDKs, checking full match spans and mapped capture values against the JavaScript source patterns. Unavailable SDKs are explicitly skipped. To require the six currently verified runtimes, use `npm run test:exports -- --require=python,rust,go,java,csharp,ruby`. This separate gate does not add native SDKs to the npm package or make them mandatory for ordinary `npm run verify`. See [the verified engine evidence](COMPATIBILITY.md#engine-export-evidence).

## Comments

a line whose first non-whitespace character is `#` is a comment. Quotes, braces and other rule-like text in it are ignored. Comments work between rules, inside groups/assertions/alternatives and between Unicode-set operands. They retain their source locations and count toward the existing source-length and line budgets. A quoted `"#"` is still a literal; inline comments after an instruction are not supported. A document containing only comments has the same empty-source diagnostic as a blank document.

## Instructions

| Instruction | Generated source | Matches | Does not match |
| --- | --- | --- | --- |
| `start` | `^` | `^A` matches `A` | `^A` does not match `BA` |
| `end` | `$` | `A$` matches `A` | `A$` does not match `AB` |
| `line start` | `^` with `m` | `^A` matches `B\nA` | `^A` does not match `BA` |
| `line end` | `$` with `m` | `A$` matches `A\nB` | `A$` does not match `AB` |
| `any character` | `.` | `A` | a newline unless `s` is enabled |
| `any text` | `.*` | longest text up to the next rule; `s` includes line breaks | a line break without `s` |
| `word` | `\w` | `A`, `_`, `3` | `-`, `é` |
| `word character` | `\w` | `A`, `_`, `3` | `-`, `é` |
| `word characters` | `\w+` | one or more letters, digits or underscores | empty string, `-`, `é` |
| `not word` | `\W` | `-`, `é` | `A`, `_` |
| `word boundary` | `\b` | a transition between word and non-word status | two adjacent word characters or two non-word characters |
| `not word boundary` | `\B` | equal word/non-word status on both sides | a word/non-word transition |
| `digit` | `\d` | `3` | `A`, `٣` |
| `not digit` | `\D` | `A`, `٣` | `3` |
| `letter` | `[A-Za-z]` | `A`, `z` | `3`, `_`, `é` |
| `letters` | `[A-Za-z]+` | `aBc` | empty string, `A3` with `start` and `end` |
| `lowercase letter` | `[a-z]` | `a`, `z` | `A` |
| `lowercase letters` | `[a-z]+` | `abc` | empty string, `ABC` |
| `uppercase letter` | `[A-Z]` | `A`, `Z` | `a` |
| `uppercase letters` | `[A-Z]+` | `ABC` | empty string, `abc` |
| `hex digit` | `[0-9A-Fa-f]` | `0`, `9`, `a`, `F` | `g`, `٣`, `Ｆ` |
| `hex digits` | `[0-9A-Fa-f]+` | `09aF` | empty string, `0xFF` with `start` and `end` |
| `space` | `\s` | a space, tab or newline | `A` |
| `spaces` | `\s+` | one or more spaces, tabs or line breaks | empty string, `A` |
| `path segment character` | `[^\/\\\u{0}\n\r\u{2028}\u{2029}]` | `é`, `😀`, space, dot | slash, backslash, NUL, line break |
| `path segment characters` | the same class with `+` | one or more characters within a path component | empty string or a separator |
| `not space` | `\S` | `A` | a space |
| `digits` | `\d+` | `3`, `123` | `A` |
| `"ABC"` | `ABC` | `ABC` | `ABX` |
| `one of: a, b, c` | `[abc]` | `b` | `d` |
| `none of: a, b, c` | `[^abc]` | `d` | `b` |
| `text without: a, b, c` | `[^abc]*` | zero or more characters outside the list | `cab` with `start` and `end` |

`word`/`not word` use JavaScript's `\w`/`\W`; `digit`/`not digit` use `\d`/`\D`. These classes are ASCII-oriented with `u`; `i` plus `u` adds a few Unicode case-folding matches to `\w`. `\w` includes `_` but excludes `é`. The misleading `alphanumeric character` aliases are rejected.

`word character` is an explicit name for `word`; `word characters` means one or more of the same characters. Counts replace the plural default: `between 3 and 30 word characters` matches a 3–30 character identifier shape. Spaces, hyphens and most Unicode letters remain excluded. Each matched character follows JavaScript's `\w` semantics. The existing `word`, `not word` and reverse-translated `word` rules keep their behavior.

`letter` matches one ASCII letter, and `letters` matches one or more. They exclude digits, underscores and accented or other non-ASCII letters by default. They are not a Unicode alphabetic class. The optional `i` flag follows JavaScript case folding: equivalents such as the Kelvin sign `K` and long s `ſ` also match `[A-Za-z]` with `iu`. The explanation reports this when `i` is enabled. Counts and ranges replace the sequence default, as in `3 letters` or `between 2 and 4 letters`. Anchor the pattern to validate the whole string. Forms such as `letter characters`, `letter 3 times` and `not letter` are unsupported.

`lowercase letter(s)` and `uppercase letter(s)` match ASCII `[a-z]` and `[A-Z]` respectively. Without `i`, the opposite case does not match. With `i`, JavaScript ignores that distinction and also matches its Unicode case-folding equivalents; the workshop explanation makes the change explicit. These are still ASCII classes, not general Unicode lowercase or uppercase properties.

`space` matches one JavaScript whitespace character; `spaces` matches one or more. Both include tabs and line breaks, including Unicode line separators and nonbreaking spaces. Counts replace the plural default: `3 spaces` means exactly three whitespace characters, and `between 0 and 2 spaces` permits empty input. For ordinary U+0020 spaces only, use a quoted literal such as `3 " "`. Forms such as `spaces 3 times` and `not spaces` are unsupported; use `not space` for one non-whitespace character.

`path segment character` is a readable shortcut for one Unicode code point excluding slash, backslash, NUL and the four JavaScript line terminators (LF, CR, U+2028, U+2029). `path segment characters` means one or more; counts and ranges replace that default. For example, `between 1 and 32 path segment characters` replaces the explicit seven-item exclusion list without changing its generated regex. Optional, zero-count and open-ended repetition work normally. It accepts spaces, dots, punctuation and names such as `.` or `..`; it does not enforce filesystem policy, prevent path traversal or check file existence. Apply the destination platform and application rules separately.

Reverse translation recognizes a negative class excluding exactly those seven characters as `path segment character`, regardless of order, duplicates or equivalent escape spelling. For example, `[^/\\\0\n\r\u2028\u2029]` and `[^\u2029\r\x00\/\u2028\n\\/]` produce the same readable rule and canonical generated class. Fixed-width, code-point, padded and control-letter escapes are decoded before comparison. Missing or extra exclusions and positive lists keep their explicit `none of:` / `one of:` rules; translation never substitutes a different set.

`hex digit` matches one ASCII hexadecimal digit in either letter case. `hex digits` matches one or more; an exact count or bounded range replaces that default, as in `6 hex digits` or `between 2 and 4 hex digits`. They do not include a `0x` prefix, separators or non-ASCII digits. Add quoted literals for a required prefix, and anchors to validate the whole string.

A literal is a JSON-style double-quoted string. Escape `"` and `\\`; the compiler escapes regex metacharacters. Character-list items must each be one Unicode code point. Quote punctuation, commas, spaces and backslashes, as in `"]", "-", ",", "\\"`. Empty literals and lists are errors. A trailing list comma reports `INVALID_CHARACTER_LIST` at the comma itself, so the workshop’s **Go to error** action selects the separator to remove.

An empty literal such as `""` reports `EMPTY_LITERAL` at its opening quote and suggests `start` and `end` on separate lines. Those anchors produce `^$`, matching only empty input. A quoted space is still a valid literal, and an empty character-list item still reports the one-code-point requirement.

Single quotes, backticks and smart quotes are not string delimiters. Unsupported quoted literals such as `'ABC'` and multi-character list entries such as `one of: 'A'` suggest JSON double quotes, for example `"A"`. Their error codes and source locations remain unchanged. These quote characters are still valid matching data inside a JSON string or as individual one-code-point list items. An already JSON-quoted list item with several code points still reports the one-code-point requirement without a quote-style hint.

Whitespace after a closed quoted value is ignored. An unfinished quoted value retains its trailing whitespace for validation: a missing quote points to the actual line end, while raw control characters such as a tab still report their own position. This applies to literals and quoted character-list items, including after an anchor or count.

JSON strings may contain lone UTF-16 surrogates, such as `"\ud800"`. The compiler emits them as `\u{d800}` so copying a pattern or writing it as UTF-8 preserves the value. Separate surrogate items in a character list remain separate; a paired surrogate inside one quoted item represents one astral character.

Matching always uses Unicode code points (`u`), including for repeated literals. If a string ends with a lone high surrogate and starts with a lone low surrogate, concatenating copies forms a new astral character at the join. For example, `"\udc00A\ud800"` matches that string once, but `2 "\udc00A\ud800"` does not match its JavaScript `.repeat(2)` value: the joined code-point sequence differs. The compiler follows native JavaScript Unicode matching rather than treating paired surrogates as separate characters.

Unicode direction controls (`Bidi_Control`) remain literal matching data. Generated source, quoted explanations, diagnostics, trace text and match feedback show them as visible `\uXXXX` escapes: `"A\u202eB"` emits `A\u202eB`. Ordinary Arabic and Hebrew letters and emoji stay unchanged. `segments[].text` and editable inputs retain the original source; CLI `--json` escapes these controls in transit, so decoding the JSON restores the original metadata.

C0/C1 control characters, DEL and Unicode line separators are also displayed as escapes instead of raw control characters. C1 values such as U+009B emit `\u009b` in literals and character lists. Existing source escapes for C0, DEL and line separators keep their braced form, such as `\n` and `\u{2028}`; quoted explanations and match feedback use visible JSON-style escapes. Matching and original source metadata remain unchanged.

`start` and `line start` may prefix the first atom on the same line, with or without a comma: `start 3 digits`.

## Word boundaries

`word boundary` emits `\b`; `not word boundary` emits `\B`. They test the current position without consuming characters and can appear inside groups, captures, alternatives and lookarounds. Their `BoundarySegment` metadata includes `negative` and the exact original location/generated span. Both directions preserve native JavaScript behavior.

```text
word boundary
"cat"
word boundary
```

This generates `/\bcat\b/u`. It finds `cat` in `😀cat!` and `écaté`, but does not match `scat`, `cats`, `_cat_` or `1cat2`. Here a word character is an ASCII letter, digit or underscore. With `i`, characters that fold to these ASCII word characters, such as `K` and `ſ`, also count. Other Unicode letters and combining marks do not become word characters merely because `u` is enabled. These assertions do not segment natural-language words; see the [native word-boundary semantics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).

Input edges have non-word status. Therefore `/\B/u` matches the empty input at position 0, while `/\b/u` does not. Search mode advances empty matches by Unicode code point through the existing worker; for `😀`, `\B` yields empty matches at UTF-16 positions 0 and 2.

Direct repetition reports `BOUNDARY_REPETITION`: `optional word boundary`, `3 not word boundary` and their lazy forms are invalid. Repeat a group containing the boundary and consuming items instead. Bare `lazy word boundary` reports `INVALID_LAZY_REPETITION`. Existing first/last anchor rules remain unchanged.

The quoted rule `"\b"` and a native class escape `[\b]` still mean backspace, not a boundary. A literal backslash followed by `b` is written `"\\b"`. The reverse translator distinguishes these contexts without approximating them.

<a name="groups-and-captures-unreleased-on-main"></a>

## Groups and captures

Open a block with `group {` for noncapturing grouping, `capture {` for a numbered capture, or `capture "name" {` for a named capture. Close it with `}` on its own line. Blocks can contain other blocks and any existing rule. Indentation is optional; braces inside quoted literals remain data.

```text
start
capture "date" {
  capture "year" {
    4 digits
  }
  "-"
  capture "month" {
    2 digits
  }
  "-"
  capture "day" {
    2 digits
  }
}
end
```

This generates `^(?<date>(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2}))$` with `u`. Against `2026-10-10`, group 1 (`date`) is `2026-10-10`, group 2 (`year`) is `2026`, group 3 (`month`) is `10`, and group 4 (`day`) is `10`. It checks a date shape, not calendar validity.

Captures are numbered by opening order, including named and nested captures; noncapturing groups do not use an index. Names must be JavaScript identifiers (Unicode names such as `année` work) and must be unique throughout the document. Empty blocks match empty text. A participating empty capture returns `""`; an optional capture that does not participate returns `undefined`. Repeated captures follow native JavaScript final-iteration semantics; an inner capture absent from the last repetition can become `undefined`, even if it participated earlier.

Existing repetition modifiers apply to a whole block: `optional capture "suffix" {`, `2 group {`, `between 2 and 4 group {`, `zero or more group {`, `one or more group {`, and `at least 2 group {`. Anchors retain their first/last rule restrictions within each block. Input and line anchors can be mixed while retaining their distinct meanings. Nesting is limited to 64 levels in addition to the existing source and line budgets.

The API keeps `{ source, flags, segments }`. Opening and closing braces produce `kind: "group"` segments with `edge`, `capturing`, `captureIndex`, `name`, and `repetition`. Each segment retains its original line, column, explanation and exact generated-source offsets. Consumers switching on `segments[].kind` should handle the added group variant. The CLI and workshop use this same compiler and trace. Groups, captures and their reverse translations are included in npm `0.1.0-dev.8` and the hosted workshop.

<a name="scoped-flags-unreleased"></a>

## Scoped flags

`group with flags "im-s" {` changes native `i`, `m` and `s` only inside its noncapturing block. Enabled flags go before `-`; disabled flags go after it. Flags must be lowercase, unique and present on only one side. Examples include `"i"`, `"ims"`, `"-i"`, `"im-s"` and `"i-"`. Global `d`, `g`, `u`, `v` and `y` remain unchanged and cannot appear in this clause. Invalid options report `INVALID_GROUP_FLAGS` over the original quoted token.

```text
start
group with flags "i" {
  "hello"
}
group with flags "-s" {
  any character
}
"END"
end
```

With the outer `s` option, this generates `^(?i:hello)(?-s:.)END$` with `su`. It accepts `HELLO!END`, rejects `HELLO\nEND`, and keeps the trailing `END` case sensitive. Nested scopes restore their enclosing options on exit; repetition applies to the entire block. Captures and references inside a scope retain native numbering, values and indices. Reference comparisons use options at the reference site.

Explicit `start`/`end` rules always mean input boundaries; `line start`/`line end` always mean line boundaries, including inside a scope that disables `m`. Scoped line anchors do not enable global `m` outside their group. Groups, assertions and sets retain the shared 64-level budget; compiler-generated flat scalar wrappers retain their documented boundary normalization.

Opening/closing `GroupSegment` values expose optional `modifiers` and effective `flags`; nested segments carry their effective flags. Ordinary segments retain their previous shape. Explanations, structural analysis, SVG diagrams and conservative failure proofs use local options. Converting an option group into a capture preserves its scope inside the capture and renumbers existing references; the added wrapper must fit the usual budgets. Captures can also be authored directly inside an option group.

Native syntax alone is insufficient. An incompatible runtime reports `UNSUPPORTED_TARGET_FEATURE` at the opening group. Node 22.23.3 lacks the syntax; Node 25.9.0 and Node 26.11.1 show native word-boundary failures after their regex cache warms, so the runtime guard rejects this feature there. The Node guard uses the legacy word-boundary regression as a fingerprint, in addition to actual Unicode/cursor-mode probes. The affected shape is described in the [upstream V8 restoration fix](https://chromium.googlesource.com/v8/v8/+/d315af3d83cfe3bc1709f5b140db393db42790b3); correspondence to every observed warm failure is not proved. Compatible browser engines use the library's required `u`/`v` modes. These finite checks do not certify every engine version or pattern.

JavaScript/TypeScript exports preserve local groups and include an explicit native scoped-behavior requirement. Foreign profiles report `EXPORT_SCOPED_FLAGS` until target-specific behavior is verified. The grammar follows [ECMAScript's native modifier groups](https://tc39.es/ecma262/2025/multipage/text-processing.html#sec-patterns); unsupported options are not rewritten into approximate character classes.

In this candidate, `toRegExp({ source, flags })` also checks scoped behavior in the receiving runtime and the supplied Unicode mode. It reads each string field once and ignores unused explanation segments. The native constructor runs first, retaining its `SyntaxError` for invalid patterns, flags or unavailable syntax. Accepted syntax with unsupported behavior reports `UNSUPPORTED_TARGET_FEATURE` at the first modifier opener in the supplied native source; columns count UTF-16 units. Escaped modifier-like text and class members do not trigger this check, and ordinary cached patterns retain native acceptance without the rule-language limits. Firefox's defective legacy mode is rejected for legacy cached scopes, while its verified `u/v` modes remain usable.

<a name="capture-references-unreleased-on-main"></a>

## Capture references

Use `same as capture "name"` or `same as capture 1` after the capture's closing brace. Named and numbered references refer to the same opening-order capture table. Numbers are positive ASCII integers; leading zeros are accepted and normalized. Existing repetition modifiers also work on references.

```text
start
capture "word" {
  letters
}
space
same as capture "word"
end
```

This produces `^(?<word>[A-Za-z]+)\s\k<word>$` with `u`: `cat cat` matches and `cat dog` does not. The `i` option changes comparison according to native JavaScript case folding. A numbered reference is emitted as `\1`; when a digit could follow it, it gets a noncapturing boundary, `(?:\1)`, so the following digit cannot turn reference 1 into reference 12. A reference to an absent optional capture matches empty text, and references to repeated captures use the final captured value.

Missing targets report `MISSING_CAPTURE_REFERENCE`; references before their target report `FORWARD_CAPTURE_REFERENCE`; references inside that target (including an enclosing capture) report `SELF_CAPTURE_REFERENCE`. Diagnostics point to the name or number. Forward and open/self references are valid in some JavaScript patterns and may match empty text; this language intentionally rejects them to make the dependency explicit. Duplicate names remain rejected. These are rule-language policies, not claims that JavaScript forbids those constructs.

Reference trace segments have `kind: "backreference"`, `reference` (string or number), resolved `captureIndex`, `repetition` and the usual source offsets and explanation. Reverse translation imports backward references under this same policy; unsupported forward/open references point to their original regex escape.

## Editing groups

Available in npm `0.1.0-dev.8` and the hosted workshop. The local workshop's **Edit groups and references** panel lists groups in opening order, shows each capture number, links to its references and supports named, numbered and noncapturing forms.

The shared API is `editGroup(source, location, { capturing, name }, options?) → string`. Use the opening `GroupSegment` (`edge: "start"`) from `compile` as the location; it includes any repetition modifier. Pass `capturing: true` with a valid unique Unicode identifier or `name: null` for a numbered capture. A noncapturing group requires `capturing: false, name: null`. Pass the same flags as the original compilation.

Run this example from the source checkout's root:

```js
import { compile, editGroup } from "./index.js";

const rules = 'capture "word" {\nletter\n}\nsame as capture "word"';
const renamed = editGroup(
  rules,
  { line: 1, column: 1 },
  { capturing: true, name: "label" },
);
console.log(compile(renamed).source); // (?<label>[A-Za-z])\k<label>
```

Renaming updates resolved named references. Changing a named capture to numbered changes its named references to the correct number. Adding or removing an unreferenced capture adjusts all existing numeric references to keep their original targets, including nested groups and captures in assertions or alternatives. Numeric references remain numeric when their capture receives a name. Other literals, indentation, line endings, trailing spaces and repetition modifiers are retained.

Removing a referenced capture reports `REFERENCED_CAPTURE` at the first reference; remove or change those references first. An opening location without a group reports `UNKNOWN_GROUP`. Invalid argument shapes throw `TypeError`; invalid names, duplicates, flags and source budgets use the shared positioned diagnostics. The entire proposed document is parsed and compiled before returning a string, including the 16,384 UTF-16-unit source limit. Rejected edits return no partial document; the workshop keeps the original rules and valid regex.

In the capture explorer, **Highlight** marks a capture's native UTF-16 input range. An empty capture shows a caret; absent captures and runtimes without native capture indices have no highlight button. Lookaround captures may be outside the consumed match. This is a view of native capture results, not an execution trace; matching remains in the bounded worker.

## Lookaround assertions

Assertions test the text around the current input position without consuming characters. Open a block with one of these four fixed phrases and close it with `}` on its own line:

| Block | Native source | Condition at the current position |
| --- | --- | --- |
| `followed by { … }` | `(?=…)` | The contents match starting here |
| `not followed by { … }` | `(?!…)` | The contents do not match starting here |
| `preceded by { … }` | `(?<=…)` | The contents match ending here |
| `not preceded by { … }` | `(?<!…)` | The contents do not match ending here |

```text
preceded by {
  capture "currency" {
    "USD"
  }
}
capture "amount" {
  digits
}
```

This generates `(?<=(?<currency>USD))(?<amount>\d+)` with `u`. Searching `USD123` consumes only `123` at UTF-16 span `[3, 6)`, while `currency` captures `USD` at `[0, 3)`. A positive lookahead can likewise capture text after the consumed match. The workshop shows these native spans without forcing them inside the full-match range. Entire-string mode still requires the consumed match to cover the entire input.

Blocks can contain groups, captures, alternatives, repetitions, anchors and other assertions, sharing the 64-level nesting, source and line budgets. Capture numbering remains opening order. Positive assertions retain native captures; captures in a successful negative assertion are absent. Empty positive assertions always succeed, and empty negative assertions always fail. Repetition is allowed inside an assertion or on a containing group. Directly quantifying an assertion, such as `optional followed by {`, reports `ASSERTION_REPETITION`; a bare `lazy followed by {` reports `INVALID_LAZY_REPETITION`.

JavaScript matches lookbehind contents backwards: in `/(?<=([ab]+)([bc]+))$/u` against `abc`, captures 1 and 2 are `a` and `bc`. Variable-length lookbehind is accepted when its contents belong to this language. Assertion atomicity and capture updates come from native JavaScript, following [ECMAScript assertion semantics](https://tc39.es/ecma262/2025/multipage/text-processing.html#sec-runtime-semantics-compileassertion); the explanation is structural, not an execution trace. Forward/open references remain rejected by source-order policy, even inside lookbehind where JavaScript can give them a different meaning. Duplicate names remain rejected.

Compilation probes native lookbehind support before emitting the first behind assertion. An unsupported runtime reports `UNSUPPORTED_TARGET_FEATURE` at that opening rule, with a repair hint; it never approximates the assertion. Ahead assertions do not need that probe. The public trace adds `AssertionSegment` with `kind: "assertion"`, `edge: "start" | "end"`, `direction: "ahead" | "behind"`, `negative`, and the usual exact source offsets, original locations and explanations. Consumers switching on segment kinds should handle this variant. These four forms and their reverse translation are included in npm `0.1.0-dev.8`.

## Common phrasings

Write `"cat" or "dog"` or `one of: "cat", "dog"` to match either complete word. Choices are tried from left to right. A repetition before the line applies to the whole choice. A list of single characters such as `one of: "a", "b"` still compiles to a character class.

`number` and `numbers` are aliases for `digit` and `digits`. `capital letter` is an ASCII uppercase letter. `whitespace` matches one JavaScript whitespace character. `tab` matches a tab, and `newline` and `new line` match LF. `alphanumeric` and `letter or digit` match an ASCII letter or digit.

`exactly 3 digits`, `3 or more digits`, `3 to 5 digits` and `up to 5 digits` are alternate ways to write counts. `any number of letters` permits zero or more letters. `maybe "-"` makes a single dash optional. Write `optional digit` for zero or one, or `zero or more digits` for a run that may be empty. An optional plural such as `optional digits` reports `AMBIGUOUS_OPTIONAL` so old rules can be corrected explicitly.

`starts with "INV-"` and `begins with "INV-"` add the input start anchor. `ends with ".csv"` adds a literal suffix and an input end anchor. `anything` means `any text`. `anything except ","` is one character excluding the comma, and `anything until ","` is a run that stops before the comma. Add a quoted comma after the run to require that delimiter.

## Repetition

A repetition modifier applies to the next item. Put it first: `3 digits`, `between 2 and 4 digits`, `optional "-"`, `zero or more digit`, `one or more any character`, or `at least 3 letter`. `optional <item>` is the same as `between 0 and 1 <item>` and generates `?`. The compiler keeps a multi-character literal together. `digits`, `hex digits`, `letters`, `lowercase letters`, `uppercase letters`, `spaces`, `word characters` and `path segment characters` mean one or more of their respective characters unless a count or range replaces that default. `any text` and `text without` already match sequences and cannot take another repetition modifier. Their `DUPLICATE_REPETITION` diagnostic suggests countable items: use `3 any character` or `between 2 and 4 none of: a, b` to set a length while keeping the same character rules. `any character` still excludes line breaks unless `s` is enabled; `none of:` excludes only its listed characters.

| Form | Generated source | Matches | Does not match |
| --- | --- | --- | --- |
| `3 <item>` (for example, `3 digits`) | `A{3}` | `AAA` | `AA` |
| `between 2 and 4 <item>` (for example, `between 2 and 4 digits`) | `A{2,4}` | `AA`, `AAA`, `AAAA` | `A`, `AAAAA` with `start` and `end` |
| `optional <item>` (for example, `optional "-"`) | `A?` | no item or one item | two items |
| `zero or more <item>` | `A*` | no item or any number of items | — |
| `one or more <item>` | `A+` | one item or more | no item |
| `at least 3 <item>` | `A{3,}` | three items or more | zero, one or two items |

Numeric counts are nonnegative integers no greater than 1,000, including both bounds of a range and the minimum in `at least`. Bounds are inclusive, and the upper count must be at least the lower count. Zero and equal bounds are valid: `between 0 and 1 "-"` and `optional "-"` both allow an optional hyphen, and `between 3 and 3 digits` matches exactly three digits. Anchors cannot be repeated: `3 start` and `optional start` report an error at `start`.

Write counts with ASCII digits `0`–`9`; leading zeros are allowed. Signs, fractions, scientific notation, hexadecimal notation, numeric separators and localized digits are unsupported count formats. Numeric-looking tokens such as `-1`, `1.5`, `1e2` or `٣` report `INVALID_REPETITION` at that token in exact, bounded and minimum counts. Every repetition modifier needs an item; `at least` also needs a minimum count. Incomplete forms report `INVALID_REPETITION` at the modifier with a complete example as a repair hint, including `at least`, `at least 3`, `zero or more` and `one or more`. Combining modifiers reports `DUPLICATE_REPETITION` at the second modifier, including an incomplete second `at least`. Quoted literals and character-list items can still contain these characters as data.

Repetition is greedy by default: try the largest count first, then use a smaller count if following rules require it. Prefix a repeated item with `lazy` to try its smallest count first, then expand when following rules require more. `lazy between 2 and 4 digits` emits `\d{2,4}?`, `lazy optional "AB"` emits `(?:AB)??`, and `lazy at least 3 digit` emits `\d{3,}?`. Implicit sequence rules accept it too: `lazy digits`, `lazy any text` and `lazy text without: "x"` emit `\d+?`, `.*?` and `[^x]*?`. Keywords remain case-insensitive. Write `lazy` before the repetition, not after it.

The modifier also applies to repeated `group`, `capture`, `either` and `same as capture` rules. It changes the order in which counts are tried, preserving native capture participation, final repeated values, references, branch order and Unicode atom boundaries. An exact count or equal-bounded range still has the same fixed count even when marked lazy. `lazy digit` and an unquantified block report `INVALID_LAZY_REPETITION` with a repair hint; bare or duplicated `lazy` is rejected. Count, line, source and depth limits still apply.

Greediness does not change leftmost search positions or guarantee the shortest entire match across alternatives. Both forms can backtrack to satisfy subsequent rules, following [ECMAScript quantifier semantics](https://tc39.es/ecma262/2025/multipage/text-processing.html#sec-runtime-semantics-repeatmatcher). Without anchors, `between 2 and 4 digits` can match part of `12345`; use `start` and `end` to validate the whole string. A counted multi-character literal stays together: `lazy between 2 and 4 "AB"` generates `(?:AB){2,4}?`, repeating the entire literal. Laziness is not a guarantee against excessive backtracking; use isolated matching for untrusted patterns.

Repetition metadata retains its existing discriminated `kind` and bounds, adding optional `lazy: true` in the AST and typed trace segments. Existing greedy results omit this field. Explanations describe the preferred count and the possibility of expansion, without presenting a runtime execution trace.

`zero or more one of: a, b` generates `[ab]*` and its explanation says `One of "a", "b". Zero or more times.` It accepts listed characters, including no characters. `zero or more none of: a, b` generates `[^ab]*` and keeps the exclusion explanation `Longest text without "a", "b".` These meanings also apply after reverse translation; the `i` option is included in explanations when enabled.

In the workshop, **Entire string** mode checks whether the pattern can cover the whole example, allowing greedy counts to backtrack to a complete match. **Search** mode shows JavaScript's first match, which may be shorter. For example, `between 0 and 2 "ab"` followed by `between 0 and 2 "abc"` can cover `ababc` completely, while the first search match is `abab`. Match feedback in both modes uses zero-based JavaScript string positions measured in UTF-16 code units: a match after `😀` starts at 2, as does a match after `e` plus a combining accent. When Entire string rejects a partial or empty match, its feedback still reports the first match and its position, such as `Found "A" at 2, not the entire string` for `"A"` against `😀A`. A pattern permitting zero characters can report an empty search match at 0. This mode choice does not change the regex that you copy; add anchors to your rules when the copied regex must validate a whole input. Partial matches also show a compact, escaped context preview with the matched portion highlighted; empty partial matches use a caret marker.

The public segment metadata for a bounded instruction has `repetition: { kind: "range", min: 2, max: 4 }`. Code that switches on `repetition.kind` should handle this new variant. Existing instructions keep their original metadata and matching behavior.

Malformed range syntax, a missing optional item or non-integer bounds report `INVALID_REPETITION`. Reversed bounds report `INVALID_RANGE` at the upper count, and a bound above 1,000 reports `REPETITION_LIMIT` at that count.

## Ordered alternatives

An `either {` block contains at least two choices, tried in source order. Each immediate entry is one choice; a nested `group {` block makes a choice containing a sequence. Captures and other `either` blocks can be choices too. For example:

```text
start
capture "pet" {
  either {
    "cat"
    "dog"
    "bird"
  }
}
end
```

This generates `^(?<pet>(?:cat|dog|bird))$` with `u`. Wrapping the choice in a noncapturing group keeps its precedence and capture numbering. Apply an existing modifier to the entire choice, such as `optional either {` or `2 either {`. An empty `group {` / `}` choice matches empty text; empty quoted literals remain invalid.

Use a group choice for multiple rules, including a start/end pair. `start "cat"` on one line remains one choice containing the anchor and literal. Anchor ordering is local to each choice or sequence; input and line anchors still cannot be mixed anywhere in the document. Nesting, source and line budgets apply to alternatives as well as groups. An empty or single-choice block reports `ALTERNATIVE_COUNT` at its opening rule.

Choices follow [ECMAScript disjunction semantics](https://tc39.es/ecma262/2025/multipage/text-processing.html#sec-runtime-semantics-compilesubpattern): earlier alternatives are tried first, including the following regex rules. A skipped branch has absent captures; repeating a choice can clear captures from an earlier iteration. References to those absent captures match empty text, following JavaScript. Capture names remain globally unique, even across mutually exclusive choices. No matching or backtracking is simulated by the explanation trace.

Alternative trace segments use `kind: "alternation"`, `edge: "start" | "branch" | "end"`, `alternatives` and `repetition`, plus the existing source/location/explanation fields. Separator segments navigate to the next choice's rule. Consumers switching on `segments[].kind` should handle this variant. Ordered alternatives and their reverse translation are included in npm `0.1.0-dev.8` and the hosted workshop.

## Unicode properties

Included in npm `0.1.0-dev.8`. A property rule consumes one Unicode code point selected by the target runtime:

| Rule | JavaScript source |
| --- | --- |
| `unicode property "Letter"` | `\p{Letter}` |
| `unicode property "L"` | `\p{L}` |
| `unicode property "General_Category=Letter"` | `\p{General_Category=Letter}` |
| `unicode property "Script=Greek"` | `\p{Script=Greek}` |
| `unicode property "Script_Extensions=Greek"` | `\p{Script_Extensions=Greek}` |
| `not unicode property "Lowercase_Letter"` | `\P{Lowercase_Letter}` |

Use one JSON-quoted alias or `property=value` pair. Rule keywords are case-insensitive, but native property names and values are case-sensitive: `Script=Greek` works, while `script=Greek`, `Script=greek` and lone `Greek` fail. General-category aliases such as `L`, binary properties such as `ASCII`, and native aliases such as `sc=Grek` or `scx=Grek` are accepted when the runtime recognizes them. Script and script extensions differ: `٢` does not match `Script=Thaana`, but does match `Script_Extensions=Thaana`.

Counts and `lazy` use their existing semantics: `lazy between 1 and 3 unicode property "Decimal_Number"` emits `\p{Decimal_Number}{1,3}?`. Properties work inside groups, captures, alternatives and lookarounds. For letters followed by optional combining marks:

```text
start
capture "text" {
  one or more group {
    unicode property "L"
    zero or more unicode property "M"
  }
}
end
```

This accepts `é`, `e` followed by a combining accent, `中文`, `عربي` and `اردو`. It describes a code-point pattern, not complete rules for a language, grapheme segmentation or Unicode normalization. `Letter` alone excludes combining marks, decimal digits and emoji. Classification follows the runtime's Unicode data and can change between Unicode editions. Existing `letter`, `digit` and `word` rules keep their ASCII/native shorthand semantics.

The compiler keeps complements as native `\P` escapes. In `u` mode with `i`, case folding happens after complementing: `/\P{Lowercase_Letter}/iu` matches `a`, whereas `/[^\p{Lowercase_Letter}]/iu` does not. Replacing one with the other would change matching. See [MDN's native property semantics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape) and the [ECMAScript property alias rules](https://tc39.es/ecma262/multipage/text-processing.html#sec-runtime-semantics-unicodematchproperty).

Compilation probes native property support and reports `UNSUPPORTED_TARGET_FEATURE` at the rule when unavailable. Unknown aliases report `INVALID_UNICODE_PROPERTY` at the quoted value; malformed quotes and trailing text retain their existing positioned diagnostics. The typed `UnicodePropertySegment` carries the exact property alias, `propertyType` (`character` or `string`), complement polarity, repetition and source span. Reverse translation preserves standalone `\p{…}` / `\P{…}` aliases, counts, flags and capture behavior. Properties also work inside the composable classes below. String properties require explicit v mode and follow the native string semantics documented below.

## Composable character classes

Included in npm `0.1.0-dev.8`. A u-mode class unions its members and consumes one Unicode code point. Keep the existing `one of:` and `none of:` literal lists, or combine ranges, native shorthands and character properties:

```text
start
capture "word" {
  one or more character class: unicode property "L", unicode property "M", "_"
}
end
```

This emits `^(?<word>[\p{L}\p{M}_]+)$` with `u`, accepting `e` followed by a combining accent, `हिन्दी`, `中文` and `اردو`. Membership alone does not validate a language, grapheme boundaries or normalization. Members are separated by commas outside JSON-quoted strings:

| Member | Native class content | Meaning |
| --- | --- | --- |
| `"_"`, `","`, `"😀"` | literal code points | Exactly one Unicode code point per literal; quote punctuation and whitespace. |
| `range "α" to "ω"` | `α-ω` | Inclusive Unicode code-point interval; both endpoints are single code points in ascending order. |
| `digit`, `not digit` | `\d`, `\D` | ASCII digits 0–9 and their native complement. |
| `word`, `not word` | `\w`, `\W` | Native JavaScript word status, including u/i folding where applicable. |
| `space`, `not space` | `\s`, `\S` | Native whitespace, including line breaks, and its complement. |
| `unicode property "L"` | `\p{L}` | Native property membership with a case-sensitive alias. |
| `not unicode property "Ll"` | `\P{Ll}` | The native property complement, kept distinct from outer-class negation. |
| `string "ab"` | `\q{ab}` | A finite string member, requiring v mode; `string ""` permits an empty match. |

The standalone rule `range "😀" to "🙏"` emits `[😀-🙏]`. Ranges follow code-point order, not alphabetical or locale order; `range "E" to "f"` includes punctuation between the uppercase and lowercase ASCII blocks. JSON escapes may express controls or lone surrogates. Escaping depends on class context; quoted `-`, `]`, `\\`, `^`, `/` and comma remain literal members.

`not character class: unicode property "Lowercase_Letter"` emits `[^\p{Lowercase_Letter}]`. `character class: not unicode property "Lowercase_Letter"` emits `[\P{Lowercase_Letter}]`. With `i` in `u` mode, the former rejects `a` and the latter accepts it. The compiler does not distribute negation or normalize either form into the other. Counts and `lazy` apply to the whole class, such as `lazy between 1 and 3 character class: digit, "_"`; members cannot have their own repetition. Use singular shorthand names: `digit` is a member, while `digits` already means a repeated sequence and is rejected in a class.

The typed `CharacterClassSegment` exposes `negative`, `repetition` and `members`. Each `CharacterClassMember` retains its discriminator, literal/range/shorthand/property data, original `location` and `text`, and exact generated `sourceStart`, `sourceEnd` and `source`. Property members additionally retain their value location and complement polarity. The CLI and isolated workshop use the shared compiler and explanation trace.

Reverse translation preserves native u/v-mode unions, ranges, shorthand/property complements and outer negation, including captures, counts and flags. Existing recognized ASCII classes and simple literal lists keep their compact output. Empty classes `[]` can be imported in v mode through an empty union block; u-mode empty classes remain explicitly unsupported. Invalid rule members, bounds, missing commas, quotes and property aliases receive positioned diagnostics. [MDN's class reference](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Character_class) describes the native range, union and context-sensitive escape rules.

## Native Unicode string sets

Included in npm `0.1.0-dev.8` and the workshop. Select `{ flags: "v" }`, CLI `--flags v` or the workshop's v mode. A finite list uses JSON-quoted strings; the original `one of:` list continues to require single code points:

```text
capture "value" {
  one of strings: "a", "ab", ""
}
```

This emits `(?<value>[\q{a|ab|}])` with v. The native set tries longer members first, regardless of list order: searching `ab` captures `ab`. Adding a following `"b"` rule can require the shorter `a` member. This differs from ordered `either` branches, where the first successful branch wins. Empty strings are permitted and may match without consuming input; worker enumeration still advances a whole Unicode code point and retains its deadline. Repetition, lazy count preference, captures, assertions and global/sticky cursor behavior remain native. A class can combine finite strings with characters or properties, such as `character class: string "ab", digit, unicode property "RGI_Emoji"`.

`unicode property "RGI_Emoji"` emits native `\p{RGI_Emoji}`. The seven ECMAScript string properties are `Basic_Emoji`, `Emoji_Keycap_Sequence`, `RGI_Emoji_Modifier_Sequence`, `RGI_Emoji_Flag_Sequence`, `RGI_Emoji_Tag_Sequence`, `RGI_Emoji_ZWJ_Sequence` and `RGI_Emoji`. One match may consume several code points, including a complete family emoji. Membership follows the runtime's Unicode edition; this is not a general grapheme segmenter or emoji-normalization API. Property aliases are case-sensitive. A missing v flag reports `UNICODE_SETS_REQUIRED`; a missing native feature reports positioned `UNSUPPORTED_TARGET_FEATURE`.

String properties cannot use `not unicode property`. A negated class may contain finite strings only when every member is exactly one code point: `not character class: string "a", string "😀"` is valid. An empty or multi-code-point member, or any string property, reports `INVALID_STRING_COMPLEMENT`. This is a structural restriction, independent of which strings happen to match.

Reverse translation preserves `\q{…}` strings and native property aliases. Separate surrogate code-point escapes inside one native string retain their boundaries using `string code points: "\ud83d" + "\ude00"`, also permitted as a class member. Each quoted sequence item must be one code point; `+` separates items and does not mean repetition. The emitted `\q{\u{d83d}\u{de00}}` remains distinct from a literal emoji. Installed WebKit treats these sources differently; retaining the native code-point sequence avoids changing an imported match. A sequence with two parts also remains structurally non-complementable, even when concatenating its UTF-16 values would form one emoji. Typed class members expose `kind: "strings"` with `values`, or `kind: "stringCodePoints"` with `codePoints`, plus their original location and exact output span.

See the [ECMAScript string-property table](https://tc39.es/ecma262/multipage/text-processing.html#table-binary-unicode-properties-of-strings), [native structural string checks](https://tc39.es/ecma262/multipage/text-processing.html#sec-static-semantics-maycontainstrings) and [MDN's native string-set examples](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Character_class#v-mode_character_class).

## Structural diagrams

Available in npm `0.1.0-dev.8` and the hosted workshop. The public `toSVG(rules, options?)` API returns a standalone SVG string after the same parsing, validation and native feature checks as `compile`. `options.flags` follows the same defaults and conflicts.

```js
import { toSVG } from "regex-for-humans";

const svg = toSVG('capture "part" {\n  either {\n    "ab"\n    "cd"\n  }\n}\noptional "/"', { flags: "u" });
// Save svg as a UTF-8 .svg file, or display it as an SVG image.
```

In the local workshop, open **Explore the pattern**. Green rails connect sequences; top-to-bottom branches retain ordered alternatives; loops show repetition bounds and lazy/greedy preference. A zero-count body is faded with a bypass. Dashed assertion panels check their contents without consuming text; lookbehind checks point backwards. Anchors and boundaries are also zero-width. Unicode sets remain a single leaf because set intersection/subtraction and longest-first strings are not ordered regex alternatives.

Hover or focus a diagram node or explanation row to highlight its readable rule and generated fragment. Enter/Space or a click returns to the source line. Moving the source cursor or selecting generated regex also follows the corresponding structure; nested set members map to their owning class. Hover leaves the source caret and scroll position unchanged. **Actual size** allows keyboard scrolling without shrinking labels; **Fit overview** is an explicit scaled view. **Export SVG** saves the current static structure and flags, excluding interactive selection state.

The SVG has escaped XML text, visible controls and safe lone-surrogate display, with no scripts or external resources. Long labels are shortened in the image but retain their full shared explanation in a title. This is a structural aid, **not** a native execution trace, failure-path proof or backtracking debugger.

## Nested Unicode set operations

Included in npm `0.1.0-dev.8`; native set operations require v mode. Open a block with `character set union {`, `character set intersection {` or `character set subtraction {`; close it with `}` on its own line. Each body line contributes one operand. Nest a block to combine different operations explicitly:

```text
capture "consonant" {
  character set subtraction {
    character set intersection {
      unicode property "Letter"
      unicode property "ASCII"
    }
    one of: "a", "e", "i", "o", "u"
  }
}
```

This emits `(?<consonant>[[\p{Letter}&&\p{ASCII}]--[aeiou]])` with v. Without i, searching `éab` captures `b`. Union accepts members from any operand; intersection requires membership in every operand; subtraction takes the first operand and removes members of each following operand. Native `&&` and `--` remain inside character classes, preserving string-set matching, backtracking, captures and cursor behavior. These operations do not become ordered alternatives.

An operand may be a one-code-point quoted literal, range, singular shorthand, character list, composable class, character/string property, finite string set, explicit string code-point sequence or nested set block. Use `string "ab"` for a multi-point member, not the literal rule `"ab"`. Existing `letter`, `hex digit` and `path segment character` classes also work. Repeated operands, groups, assertions, references, boundaries and the flag-sensitive `any character` wildcard are not operands. Repetition belongs on the outer block, for example `lazy between 1 and 3 character set intersection {`.

Intersection and subtraction need at least two operands; union permits zero. An empty union emits `[]` and matches nothing. `not character set union {` with an empty body emits `[^]` and matches any single Unicode code point, including a line break. An empty finite string remains distinct and can match without consuming input.

Prefix a block with `not` to complement the complete set. Native structural string restrictions apply even if the computed set happens to be empty: a complemented union must have no string-containing operands; a complemented intersection needs at least one character-only operand; a complemented subtraction needs a character-only first operand. Thus intersecting `string "ab"` with `digit` can be complemented, while subtracting `string "ab"` from itself cannot. Nested complements are validated independently. Runtime case folding and Unicode membership remain native to the selected engine.

`CharacterClassSegment.operation` identifies the root operation; nested `CharacterClassMember` values use `kind: "set"`, `operation`, `negative`, `members` and `endLocation`. Root and child spans preserve exact emitted source, including operator spacing and required range brackets. Explanations use the same typed tree. The reverse reader preserves operations through these blocks while retaining existing compact leaf normalization and original-regex diagnostic positions. Groups and set blocks share the 64-level depth budget and existing input/source limits. Invalid arity, operands, block forms, missing braces, modes, native capabilities and structural complements receive positioned errors.

## Structural risk review

The package exports `analyze(source, options?)`, using the same readable rules, `CompileOptions`, parser budgets, canonical flags, capability probes and compiler diagnostics as `compile`. Invalid rules throw `CompileError`; the function does not return partial findings for invalid input. It inspects the validated AST without running regex matches.

```js
import { analyze } from "regex-for-humans";

const review = analyze('one or more group {\none or more "a"\n}', { flags: "u" });
console.log(review.warnings[0].code); // NESTED_REPETITION
console.log(review.limitations);
```

Available in npm `0.1.0-dev.8` and the hosted workshop.

`AnalysisResult` contains canonical `flags`, a `warnings` array of `AnalysisFinding` and a `limitations` array. A finding has an `AnalysisCode`, `severity` (`warning` or `info`), `message`, `hint`, 1-based `line`/`column` and zero-based UTF-16 `sourceStart`/`sourceEnd` offsets into the generated regex source without delimiters. A group or alternative finding spans its full block; a large-source note spans the full generated pattern. No safety boolean, risk score or runtime trace is returned.

| Code | Review prompt |
| --- | --- |
| `NESTED_REPETITION` | Repeated single-child groups contain variable repetition of the same unit. |
| `ADJACENT_REPETITIONS` | Neighboring variable repetitions share a known unit or one-character witness. |
| `OVERLAPPING_ALTERNATIVES` | Choices share literal prefixes or known one-character matches; repeated choices get warning severity. |
| `UNBOUNDED_WILDCARD` | A wildcard has no finite repetition maximum. |
| `DOT_ALL_WILDCARD` | A wildcard includes line breaks with `s`. |
| `LINE_ANCHORS` | A line anchor can match beside a line break; absolute input anchors do not get this note. |
| `LARGE_GENERATED_SOURCE` | Generated source exceeds a 32,768 UTF-16-unit review threshold, independent of compiler rejection limits. |

The witness model keeps known members of literals, positive classes/ranges/unions/intersections, selected ASCII shorthands and ASCII case pairs. It does not enumerate Unicode property data. Negation and subtraction return unknown witnesses instead of an incorrect complement; unknown is never evidence of disjointness. Exact-unit identity can still identify repeated identical atoms. Literal-prefix checks are structural, not a language-equivalence or runtime-cost proof. More complex bodies, references, lookaround execution, Unicode case/property aliases and search restart costs are not fully modeled. Findings can be false positives; expensive patterns can be missed. **No findings is not a proof of performance safety.**

In the local workshop, open **Review the pattern** to analyze on demand. Hover or focus connects notes to source rows, generated fragments, explanations and structural diagrams; choosing a note returns to its source line. Source, flags, recipe and group edits invalidate cached results. Invalid source clears old findings. Notes do not block compilation, copying or isolated example matching. The worker deadline remains necessary regardless of the analysis result; copied regexes need appropriate deployment-engine limits and testing.

Select **Check boundary examples** to see a short list of inputs accepted and rejected in the current match mode. The workshop generates candidates from the rules and current examples, then checks each in the isolated JavaScript worker. For a date-shaped pattern, `9999-99-99` can expose the difference between matching the format and validating a real date.

## Anchors and flags

The source compiler accepts all eight native JavaScript flags: `d` (indices), `g` (global), `i` (ignore case), `m` (multiline), `s` (dot-all), `u` (Unicode), `v` (Unicode sets) and `y` (sticky). It emits `u` by default unless `v` is selected, adds `m` for unscoped line anchors and returns canonical `dgimsuvy` ordering. Local option groups keep their line-anchor behavior inside the scope. `u` and `v` are mutually exclusive. The CLI accepts `--flags FLAGS` or `--flags=FLAGS`; `--ignore-case` / `--dot-all` remain aliases for i/s. Flags require native runtime support and are never dropped or approximated.

In the JavaScript API, `options.flags` must be a string of unique flag letters, in any order. Omitting it, passing `undefined` or using an empty string keeps the defaults. Duplicates, unknown letters, whitespace, u/v conflicts and non-string values such as `null` report `UNSUPPORTED_FLAGS` at 1:1. An unsupported runtime flag reports `UNSUPPORTED_TARGET_FEATURE` at 1:1. No dependencies or fallback engine are required.

With `m`, input `start` emits `^(?<![\s\S])` and input `end` emits `$(?![\s\S])`; line anchors still emit native `^` / `$`. The native edge guards also prevent an engine from testing these absolute assertions inside a surrogate pair. Absolute input start in this mode requires native lookbehind, with a positioned capability error at the anchor if unavailable. Without `m`, input anchors retain `^` / `$`. Group and alternative source spans include the exact chosen fragments.

Native g/y regexes are stateful: repeated `.exec()` / `.test()` calls use and update `lastIndex`, and failure resets it to zero. Sticky y requires a match exactly at that cursor. The workshop starts each example at 0, resets both its matcher and whole-string fallback between examples, and uses internal g/d flags once for capture enumeration/indices. Search lists up to 100 matches; y stops at the first gap, and empty matches advance by one Unicode code point. Copied regexes retain the selected flags and native cursor behavior.

Native v mode uses its own class escaping and case-folding/complement semantics. For example, `not unicode property "Lowercase_Letter"` with i/u can match `a`, while i/v cannot: native u folds after complementing and native v folds before. Outer class negation remains separate. Supported literals, ranges, shorthands and character properties work in either mode; finite strings, string properties, nested sets and intersection/subtraction require v.

Without `m`, JavaScript `^` and `$` match only the true start and end of input. For example, `start "A"` / `end` rejects `A` followed by a line break. With `m`, line anchors match line boundaries. Other regex engines may behave differently.

## Reverse translation

The JavaScript API `regexToRules(regex)` and the workshop's **Already have a regex?** control translate a bounded subset back into editable rules. Common JavaScript patterns can be translated with their original flags, including no flag. Editable rules use Unicode mode. If legacy character counting or case folding can differ, the result also has a `warning`. The homepage tests the original pattern in read mode. Returned `flags` preserves d/g/i/m/s/v/y as compile options; default u is implicit for compatibility. Native multiline anchors become `line start` / `line end`. Supported input includes literals, edge anchors, word/non-word boundaries, standalone Unicode character properties, `\d`/`\w`/`\s` and their complements, common ASCII digit/letter/word/hex classes, composable character classes, greedy/lazy repetition, capturing/noncapturing groups, nested groups, positive/negative lookahead/lookbehind and backward named/numbered references. Open-ended repetition becomes `zero or more`, `one or more` or `at least N`. Captures retain names, numbering and values, including empty and absent groups; Unicode escapes in capture names are decoded to identifiers. Literal-only noncapturing groups keep their compact literal-rule normalization. Composite groups become editable blocks.

The workshop expects a slash-delimited JavaScript literal, such as `/^a\nb$/u`. Physical LF, CR, U+2028 and U+2029 line breaks inside its pattern are rejected with an escape hint, including inside character classes or after a backslash. Escaped line breaks remain valid matching data. Whitespace outside the literal is ignored for translation but counts toward the input budget of 16,392 UTF-16 code units, together with delimiters and flags. The workshop and CLI reject larger input before trimming or native syntax validation; the independent regex-source ceiling remains 16,384 code units. The library accepts genuine `RegExp` objects directly, including those created in another JavaScript context such as an iframe or Node's `vm`. Lookalike objects are rejected with `TypeError`; translation does not run the input pattern or change its `lastIndex`. Native getters supply the stored pattern and flags without serializing the regex or reading overridden metadata or custom `Symbol.match` getters, so subclass and own-property overrides are ignored; unsupported native flags and syntax still receive the same diagnostics.

ASCII letter classes accept `[A-Za-z]` and `[a-zA-Z]`, producing `letter`. Hex classes accept all six orders of the `0-9`, `A-F` and `a-f` ranges, including `[0-9a-fA-F]` and `[A-Fa-f0-9]`, producing `hex digit`. Recompilation uses the canonical `[A-Za-z]` or `[0-9A-Fa-f]` order with equivalent matching. Other ranges and negated letter/hex classes use composable character-class rules without replacing their membership with a shorthand.

Complete ASCII word classes such as `[A-Za-z0-9_]` become `word` (`\w`), while `[^A-Za-z0-9_]` becomes `not word` (`\W`). The complete `A-Z`, `a-z`, `0-9` ranges and `_` may appear in any order or repeat. Matching and i/s/m/u flags are preserved, including the Unicode case-folding equivalents `K` and `ſ` under `iu`. Missing ranges or underscores, extra characters and different ranges keep explicit class members; `[A-Za-z0-9]` is not replaced by `word` because it excludes `_`.

Unicode code-point escapes accept leading zeros: `\u{00000041}` becomes `"A"`, and `\u{0001f600}` becomes `"😀"`. These spellings work in literals, character lists and non-capturing literal groups. The code point must remain at most U+10FFFF, and the complete native regex source remains limited to 16,384 UTF-16 code units; padding does not bypass that limit.

A hyphen at the beginning or end of a simple character list is literal: `[._-]` and `[-._]` translate into `one of:` rules, while `[^._-]` and `[^-._]` translate into `none of:` rules. `[-]` becomes the literal `"-"`. Generated character classes escape the hyphen as `\-`. Escaped hyphens can appear anywhere in a list. Range forms such as `[a-c-]`, `[--a]` and `[---]` preserve their native endpoint/literal distinctions as composable class members.

Control-letter escapes `\cA`–`\cZ` and `\ca`–`\cz` translate inside literals, character lists and non-capturing literal groups. As specified by [ECMAScript](https://tc39.es/ecma262/2026/multipage/text-processing.html#sec-patterns-static-semantics-character-value), each letter's ASCII value modulo 32 gives its control character; uppercase and lowercase spellings match the same value. For example, `/^\cJ{2}$/u` becomes `start`, `2 "\n"`, `end` on separate lines. Controls remain visibly escaped in rules and generated source. Non-letter forms such as `\c0` and `[\c_]` are invalid in Unicode mode and cannot be translated to editable rules.

Unicode escapes preserve regex atom boundaries. A fixed-width surrogate pair such as `\uD83D\uDE00` is one emoji atom: `/\uD83D\uDE00+/u` repeats the whole emoji, and `[\uD83D\uDE00]` matches that emoji rather than either lone surrogate. Separate code-point escapes such as `\u{D83D}\u{DE00}` remain separate atoms and must not be merged into `"😀"`. Groups containing these adjacent separate atoms become blocks with separate quoted rules, preserving their boundaries even when the entire group repeats.

Empty non-capturing groups such as `(?:)` translate to `0 any character`, generating `.{0}`. Supported greedy repetitions of an empty group also become this zero-count rule, preserving its empty match and the surrounding atom boundaries. For example, `/a(?:)+b/u` becomes `"a"`, `0 any character`, `"b"` on separate lines. An empty pattern created with `new RegExp("", "u")` translates the same way. Search mode finds its empty match at position 0 even in nonempty input; Entire string mode accepts only blank input for that standalone pattern. Lazy empty-group repetitions retain `lazy` on the zero-count rule, such as `lazy 0 any character` for `(?:)*?`; no characters are consumed in either case. Repetition limits still apply.

The empty negative class `[^]` matches any Unicode code point, including line breaks, so it becomes `any character` with the returned `s` option enabled. When the same regex also contains ordinary `.` atoms, those rules become `none of: "\\n", "\\r", "\\u2028", "\\u2029"` so they still exclude JavaScript line terminators under `s`. The empty positive class `[]`, which matches nothing, remains unsupported.

Unsupported syntax is rejected with a column diagnostic; it is never dropped or approximated. This includes forward/open references and engine-specific constructs such as atomic groups, possessive quantifiers, recursion and conditionals. The translator uses the documented u/v Unicode modes and native flag support; unsupported runtime capabilities fail explicitly. Nested groups, alternatives and assertions share the 64-level translated-block budget and the translated source/line budgets. Forward/open reference failures report `UNSUPPORTED_REGEX` at the original reference escape; they are not silently replaced by empty text.

Compiler-generated scalar wrappers around repeated literals and numeric capture references can be imported at the 64-level rule-block limit. A reference-only noncapturing group becomes a `same as capture` rule with the group's repetition; the compiler retains numeric-reference boundaries beside literal digits. Parsing permits one extra flat scalar wrapper at the depth boundary, while deeper recursion and additional structural blocks remain rejected. Separate surrogate atoms retain their group blocks and depth checks.

Top-level and grouped `|` alternatives translate to ordered `either` blocks, including alternatives inside captures. Sequence choices become noncapturing `group` blocks; empty choices become empty group blocks. For example, `/cat|dog|bird/u` becomes an `either` block with three quoted entries, while `/^a|b$/u` retains its separately anchored branches. Additional editable blocks can reach the translated-depth budget before the native group-depth budget; that error points into the original regex and names the translated limit. Escaped pipes such as `\|` and character-class pipes such as `[|]` stay literal matching data. Misplaced anchors retain their own anchor diagnostic.

Lookahead assertions `(?=AB)` / `(?!AB)` and lookbehind assertions `(?<=A)` / `(?<!A)` become the four assertion blocks above, preserving zero-width behavior, nested captures and native matching direction. Unsupported child constructs still fail at their original regex position: `/^😀(?=ab[])a/u` reports the empty class's `[` at column 9. Captures and supported composite groups translate without removing their semantics. Literal parentheses such as `\(` or `[()]` remain supported. Unsupported contents are not stripped to force conversion.

For positioned unsupported-syntax errors, the workshop's **Go to regex error** action focuses the regex field, selects the source character and brings it into view, including wrapped patterns and enlarged fields. Selection includes the opening slash and any leading whitespace when converting the pattern's UTF-16 column into the pasted field's position. Editing the field clears the stale action; a successful translation focuses the rules editor.

The regex source and the translated rules are each limited to 16,384 UTF-16 code units; translated rules also have the 200-line limit. Escaping and separate atoms can expand a short regex beyond those output limits. These errors retain `SOURCE_LIMIT` or `LINE_LIMIT`, explicitly name the translated rules and point to line 1, column 1 for the whole regex, with a simplification hint. Syntax columns refer to `regex.source`, excluding slash delimiters and flags. An oversized regex source still reports `REGEX_SOURCE_LIMIT` at its first code unit beyond the input limit. Translation errors leave existing workshop rules and options intact.

### Read a pattern as written

Use `explain(regex)` when you need the meaning of the original JavaScript pattern. Its `summary` gives the overall shape and its `fragments` contain the original spelling, a plain-English meaning, the nesting `depth` and UTF-16 `start` / `end` offsets. The end offset is exclusive. The reading keeps the original flags, so a dot in a regex without `u` or `v` counts an emoji as two characters. Translation to editable rules remains a separate call to `regexToRules(regex)`. Both use the same source and nesting budgets.

## Errors and future syntax

**Preview `0.1.0-dev.8`:** `CompileError` and `toJSON()` can also contain `endColumn`, an exclusive one-based UTF-16 column on the same logical source line. For `start -12 digits`, `column: 7, endColumn: 10` identifies exactly `-12`. Malformed/oversized numeric counts and reversed upper bounds retain the entire count token; invalid capture names and invalid/missing/forward/open references retain their original quoted name or reference token, including JSON escapes. The CLI exposes the same metadata in `--json` errors. These fields do not change existing error codes, messages, start coordinates, hints or generated regexes. Errors without a known range omit `endColumn`; consumers must retain point navigation as a fallback. The workshop underlines the complete known range and selects it with **Go to error**. These range diagnostics are included in the library, CLI and hosted workshop.

**Included in dev.9:** invalid JSON escapes such as `\q`, malformed or truncated `\u` escapes, unescaped control characters and dangling backslashes also include their exact known range. A malformed Unicode escape stops before a closing quote and never ends inside a valid surrogate pair. The syntax mirror splits quoted tokens to underline only that range while retaining all surrounding text; error navigation selects the same original UTF-16 slice. Missing closing quotes at the end of input still omit `endColumn` and use point navigation. Error codes, messages, starting coordinates and successful regex output remain unchanged. This extension follows the frozen dev.8 archive at `9cc1416`; the [distribution snapshot](DISTRIBUTION.md) records publication separately.

The dev.9 preview also supplies ranges for invalid character-list/class/sequence items and character-range endpoints, including their original quotes and JSON escapes. Unquoted list items exclude trailing separator whitespace; empty unquoted items retain point diagnostics and a visible marker on the invalid separator. Invalid Unicode property aliases select the original contents between their quotes, including escaped spelling; native semantic checks for unknown aliases or string-property restrictions use the same source range. Empty aliases retain point diagnostics. Successful AST location objects remain unchanged, as do native matching semantics and existing diagnostic start positions.

Unknown phrases, unsupported repetition forms, invalid quoted strings, duplicate or misplaced anchors, unsupported flags, excessive input and counts above 1,000 return a diagnostic with a line and column. Quoted-string errors point to invalid escapes or control characters; missing quotes point to line end. Duplicate repetition errors point to the second modifier. Overlength input points just after the 16,384-code-unit limit. Lines and columns are one-based; columns count UTF-16 code units, like JavaScript string indices. Inputs are limited to 16,384 UTF-16 code units and 200 input lines, including blank lines; a final newline does not count as another line. The compiler and reverse translator do not silently emit a partial success. General regex syntax beyond the documented reverse subset remains outside version 1. Any future syntax needs examples, counterexamples and compatibility tests before it enters this contract.
