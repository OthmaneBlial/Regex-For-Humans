# Changelog

## 0.2.0 (24 December 2026)

**Read any regex**

- Paste a pattern from Python, PHP (PCRE), Go, Java, .NET, Ruby or Rust, bare or with its whole line of code. The reader detects the language, lets you change it, and explains the traps of that engine, such as `$` before a final line break in Python. Tests run in JavaScript on an equivalent pattern, and the answer says so. A pattern that JavaScript cannot run is read and not tested.
- Readings are complete sentences for long patterns too, in English, French, Spanish and Chinese. Scoped flags such as `(?i:abc)` are part of the sentence.
- Classic mistakes are named with a text that gets through because of them and the corrected regex: a bare dot in a domain name, `^a|b$` without a group, `[A-z]`, `[1-31]` used as a number range, words inside a character class.
- A slow regex is proven with a text, timed in a process that is stopped after a limit. When a rewrite is offered, it was compared with the original on many texts first.
- Compare two regexes and see the texts on which they differ.
- A failed match names the character that broke it.
- 122 well-known regexes are regression tests, each compared with its own engine.

**In your tools**

- `npx regex-for-humans --mcp` serves the reader to Claude Code, Codex, Cursor and other MCP clients, with `explain_regex`, `test_regex` and `compare_regexes`.
- The command line takes a bare pattern, and adds `--flavor`, `--language` and `--compare`.
- The VS Code extension and the GitHub Action read eight languages and warn about slow regexes. The extension offers the tested rewrite as a quick fix.
- New library function: `read`.

**Site and workshop**

- A new identity: one color links each part of the regex, its words and the characters it matched.
- The homepage starts with the paste field. New pages cover each language, 26 common patterns and the symbols people search for, all with the live reader inside.
- The workshop is rebuilt around one regex and one test text. Every other tool opens when you need it and has its own link, such as `?tool=compare`. Old links and saved drafts still open.
- A 77-second film shows one bug, its cause and its fix.

**Compatibility.** Existing functions, options and result fields keep working. New fields are added to some results. Links that start with `#read=` can now carry a `flavor`.

## 0.1.0 (8 December 2026)

- Paste `/^\d{4}$/` into the browser or pass it to the CLI. The reading explains the original regex with its original flags. For supported patterns, open editable rules and see when Unicode mode can change the matches.
- Test a pattern against your own text. The workshop can show where an anchored match stopped and check a possible repair against the failing example. Match tests run in a time-limited worker.
- Read the whole pattern as one English sentence, such as `The whole text must be 4 digits.` Long patterns follow as an indented outline.
- See a suggestion when a rule contains a typo, and a warning for more patterns that can backtrack badly, such as `(\w+\s?)*`.
- Search 60 recipes, import supported Python named captures, preview replacements, and extract matches as CSV or JSON. Share a reading by link or download it as Markdown or PNG.
- Use `explain(regex)` to get an English summary and source positions. Build the VS Code extension to read literals where you find them, or use the GitHub Action to show changed literals in a pull request.
- Install a slimmer npm archive. Guides and translations live in the repository.

**Compatibility.** Documented, unambiguous rules keep their matching behavior on the same supported JavaScript runtime. Public ESM exports, TypeScript result shapes and CLI options keep their documented behavior. Changes to those contracts will ship with release notes and migration instructions. Compiled regex source may become shorter while preserving documented matching behavior. Native features such as scoped flags depend on the target JavaScript engine.

**One rule to update before upgrading.** An ambiguous phrase such as `optional digits` now produces a diagnostic. Use `optional digit` for zero or one, or `zero or more digits` for zero or more.

## 0.1.0-dev.13 (21 November 2026)

- Emit a numbered reference as `\1` instead of `(?:\1)` when nothing that could be a digit follows it, as in `(\w+)\s\1`. The `(?:\1)` boundary stays where a digit may follow, because `\10` would be a different reference.

- Show invisible characters as escapes in rules, regexes and explanations: zero-width spaces, byte-order marks, soft hyphens, no-break and other non-ASCII spaces, private-use and unassigned code points now read `\u200b`, `\ufeff`, `\u00ad`, `\u00a0`. Before, only controls and direction marks were escaped, so these were invisible in the output. Joiners stay as they are, so emoji sequences and Persian or Indic text still read normally. Matching is unchanged.

- Rewrite the README to fit on a few screens: one example, reading a regex back, named captures, install, a vocabulary table (each row is compiled by the tests) and six recipes. The full recipe table and the CLI reference move to `docs/RECIPES.md` and `docs/CLI.md`. A new banner, social card and an animated reel of six recipes are drawn from real compiler output by `scripts/build-readme-art.js`. All nine translations follow.

- Redesign the homepage as an interlinear gloss: each fragment of the compiled regex has its meaning, its groups and the characters it took printed underneath. Six examples cycle until the visitor interacts (never with reduced motion). Source Serif 4 and JetBrains Mono are self-hosted for the homepage and the workshop, which takes the same ink-and-blue palette.

- Generate the regex a person would write. `optional` now emits `?` (not `{0,1}`), `at least 0`/`1` emit `*`/`+`, tab, newline and carriage return appear as `\t`, `\n` and `\r`, a plain `group { }` adds no parentheses, and a choice that is the only content of a capture or group reuses its parentheses: `^(?<month>0[1-9]|1[0-2])$` instead of `^(?<month>(?:(?:0[1-9])|(?:1[0-2])))$`. Matching is unchanged; a round-trip check over 45 common regexes and 3,000 strings each finds no difference. The workshop trace shows `—` for a rule that adds no regex of its own.

- Add three recipes that validate values instead of shapes: IPv4 addresses with each number from 0 to 255, 24-hour times from `00:00` to `23:59`, and calendar dates with month 01–12 and day 01–31. The library now has 34 recipes.

- Accept every HTTP token character in the header recipe's field name, so `X-B3-TraceId` and `X_Trace` match; it previously allowed only letters and hyphens.

- Explain an existing regex on the homepage: paste `/source/flags` or a bare pattern to gloss it fragment by fragment, show it as rules, test text against it and open it in the workshop. A pattern without `u` or `v` is read with `u` when it stays valid, and the page says so; captures, groups and choices appear as brackets and `or`. The demo now tests text without `g`/`y` state.

- Remove repeated homepage sections (feature cards, the three-step journey, trust badges and the closing call to action) and slogan headings; the hero now names both directions. Compact the workshop hero, drop the decorative `{3}` and `[a]` glyphs, give every workshop hint the same 13-pixel style and keep labels at 11 pixels or more.

- Keep the workshop sidebar at its top on a normal load; a linked recipe still scrolls into view only when it is hidden.

- Run local workshop and homepage browser checks on half the CPU cores (764 checks in about 11 minutes instead of about two hours) and split the CLI checks across four files (about 44 to 17 seconds). CI keeps one browser worker.

- Open the homepage's architecture, compatibility, complex-example and language-guide links as rendered GitHub documents instead of raw Markdown text, and correct the scoped-flags anchor.

- Raise the homepage copy buttons and the narrow-screen cheat sheet from 10 to 11 pixels for easier reading.

- Keep the workshop's interface-language and theme labels at 11 pixels on narrow screens and darken the light rule-editor placeholder to 4.5:1 contrast.

- Reveal a linked recipe (`?example=`) in the recipe sidebar or mobile carousel without scrolling the page.

- Verify an existing package tarball without repacking, report its SHA-256 and retain new packs only after a successful clean consumer. Refuse overwriting a retained archive, including concurrent destination creation.

- Complete earlier closed capture names inside quoted references, including JSON escape prefixes, surrogate pairs and missing closing quotes. Preserve command/count spelling and following text, validate each whole candidate, retain case-sensitive name binding and omit literal/declaration/property/flag contexts. Show the complete proposed document and keep native history, exact expectations, fixtures and drafts intact.

- Retain existing exact/ranged/minimum/optional/sequence repetition and lazy prefixes when completing groups, captures, alternatives and native sets. Preserve prefix spelling, complete reference remapping and first-body cursor placement; deduplicate optional-group aliases and leave invalid counts, repeated assertions and nested set operands to shared parser/compiler rejection.

- Complete all six positive/negated Unicode v union, intersection and subtraction block templates, with editable operands, full-document previews and localized mode guidance. Validate the replacement before enclosing arity so nested set operands and alternative branches can complete correctly. Retain capture-reference targets, logical separators, comments, caret positions, native history and opted-in drafts; reject unsupported modes and invalid whole proposals.

- Correct CLI export guidance and native-verification reproduction instructions to agree with the recorded PHP/PCRE2 corpus evidence. Keep target-specific syntax/flag limits visible and require all seven SDKs when reproducing that gate.

- Retain native rule-editor Undo/Redo across completions, builder templates, group/reference transformations, regex and fixture imports and recipe changes. Compile after each complete action; history edits refresh the regular syntax, diagnostics, matching and opted-in draft path. Suppress intermediate history notifications from other fields so recipe changes cannot retain orphaned expectation errors. Keep flags/examples current and fall back to editable text when native insertion is unavailable.

## 0.1.0-dev.12 (11 October 2026)

- Add a local Markdown report download with build metadata, rules, exact JavaScript regex/flags, match mode, intended tests and a lossless reimportable fixture. Validate the complete snapshot without running matching or inventing test results; retain source and both saved stores. Fence user data with adaptive delimiters and expose controls in JSON. Translate controls/help/status in all four interface languages.

- Complete numeric and named references to earlier closed captures using parser/compiler metadata. Retain existing targets and native absent/empty capture behavior; exclude open/forward groups and validate the whole proposed document. Show the complete selected rule below the list for long names on mobile, without changing source or saved drafts while previewing.

- Add explicit workshop completion for parser-defined built-in character classes, including after counts and in character-class members. Validate each proposed entire document with current flags; preserve surrounding source, captures/references, examples and opted-in drafts. Provide a native keyboard/mobile list with four interface translations, reject quoted/comment/selected text and stale proposals, retain native Enter/Tab and avoid completion during input-method composition. Block/name/property completion remains follow-up.

## 0.1.0-dev.11 (11 October 2026)

- Add optional group-edit comparisons of the validated readable rules and JavaScript regex before application. Retain original tests, exports and saved drafts while previewing, show reference renaming/renumbering, clear stale comparisons after source/options/group-field changes and preserve direct application. Text-only rendering exposes controls and keeps astral characters intact; labels use all four UI languages and both themes.

- Add optional browser draft recovery, separate from manually saved regression fixtures. Preserve rules, flags, match mode, example text and raw unfinished expectation JSON plus pasted reverse input. Keep storage bounded, report failed writes, restore before asynchronous recipes, retain incoming-link/current-edit precedence and pause after another tab changes storage. Turning recovery off removes its draft. Matching and compiler budgets stay unchanged.

- Disable implicit form-option restoration so Firefox's persisted checked flags cannot be mistaken for edits made before app initialization and overwrite a recovered draft with empty initial fields. Actual early user edits remain preserved.

## 0.1.0-dev.10 (11 October 2026)

- Apply the scoped-runtime guard to `toRegExp({ source, flags })` so cached native source cannot bypass compatibility checks on the receiving runtime. Read each field once, ignore unused segments, preserve native syntax errors and distinguish actual modifier groups from escaped text and nested v-mode classes. Unsupported behavior reports the opener's native-source line and UTF-16 column.

- Add native `group with flags "im-s"` scopes with positioned validation, lexical options, backward imports and typed effective flags. Preserve input/line anchor intent, scope restoration, captures, reference-site folding and budgets. Carry local semantics into explanations, analysis, diagrams, failure proofs, group conversion and localized workshop notes; reject unsupported foreign profiles. Probe actual Unicode/cursor modes and guard the observed warmed Node/V8 defect instead of claiming syntax availability proves correct matching.

- Reverse-translate compiler-generated wrappers around repeated literals and numeric capture references at the 64-level rule-block limit. Normalize reference-only noncapturing groups while preserving repetition, numeric-reference boundaries and original reference diagnostic positions. Keep structural groups and recursive parsing bounded.

## 0.1.0-dev.9 (11 October 2026)

- Share a workshop snapshot through a validated, bounded URL fragment containing rules, flags, match mode, examples and exact capture/span/replacement expectations. Restore it before asynchronous recipes load, preserve newer edits on in-page navigation, offer explicit loading, and retain manual clipboard recovery and JSON export for larger suites. Localize controls/status in all four interface languages; keep matching in the existing isolated worker.

- Explain failed examples when mandatory literal text occurs at the wrong absolute input edge. Derive bounded prefix/suffix requirements structurally through groups, alternatives and repetition, preserving Unicode pairs; retain conservative fallbacks for line anchors, case folding and variable consumption. Localize both reasons in all four workshop languages without changing native matching, expectation checks or worker limits.

- Retain original ranges for invalid character-list items, class members, string-code-point items, range endpoints and Unicode property aliases. Preserve JSON-escaped spelling and existing start positions in parser and native-property diagnostics; keep successful AST locations and regex output unchanged. Empty property aliases and empty unquoted list items retain point diagnostics.

- Give malformed JSON escapes, incomplete Unicode escapes, unescaped control characters and dangling backslashes precise source ranges. Split workshop highlighting inside quoted values so only the diagnosed range is underlined and selected, preserving surrounding text, Unicode pairs and existing start positions. Missing closing quotes retain point diagnostics at the end of input. This source extension follows the frozen dev.8 candidate.

## 0.1.0-dev.8 (11 October 2026)

- Ignore duplicate rule-input events for the exact text already rendered. A native Chromium multiline paste could otherwise compile the same completed value hundreds of times, repeatedly replace the worker and delay its reply past the unchanged 1,200 ms deadline. Preserve pending native matching, real rule/example edits and flag changes; retain the aggregate output limits and existing recovery assertions.

- Verify generated PHP code natively on PHP 8.5.11 / PCRE2 10.44, closing the unavailable-runtime gate. Require all seven foreign runtimes for the recorded 8,782 span/capture comparisons, add literal template-data coverage and report the actual PHP/PCRE2 editions without loading user INI files. Update the API requirement, workshop label, homepage and all ten README guides with the tested editions and corpus limits; preserve generated regex semantics and explicit unsupported-profile diagnostics.

- Bound complete native worker result batches to 1,000 match records, 20,000 capture records and 1,048,576 UTF-16 units across values, escaped details and replacements. Reserve before building match/capture records, revalidate in the controller, reject oversized output atomically and retain fresh-worker recovery. Translate the actionable error in all four workshop languages without changing native matching, original replacement flags or the existing deadline.

- Keep requested instant scrolling stable by removing document-wide smooth scrolling, which could resume a pending native scroll after returning to the top. Retain explicit source navigation and verify the position across three rendered frames in both themes without changing browser assertions or deadlines.

- Retain precise same-line diagnostic ranges for malformed/oversized repetition counts, reversed bounds, invalid capture names and invalid/missing/forward/open capture references. Add optional exclusive UTF-16 `endColumn` metadata to `CompileError`, typed JSON and CLI JSON while preserving existing start positions and point-only errors. Highlight the complete diagnosed token and select it through workshop error navigation in all interface languages.

## 0.1.0-dev.7 (11 October 2026)

- Reserve stable space for the source-rule preview so hovering explanations cannot repeatedly shift the editor or interrupt native flag clicks and scrolling. Keep long preview text in the accessible DOM while visually shortening it to one line.
- Add beginner, intermediate and expert workshop explanation levels using typed compiler segments. Keep canonical meanings unchanged; explain unfamiliar terms or expose original source locations, generated-regex UTF-16 ranges, capture identities, resolved reference numbers and flags. Localize controls and notes in all four interface languages, associate notes with keyboard buttons and preserve selected work without rerunning matches.
- Explain unexpected and partial matches using validated native ranges. For native failures, prove conservative minimum consuming lengths or missing mandatory case-sensitive literals when possible, and explicitly admit unknown failing steps. Handle optional branches, assertions, references, string-valued sets and case folding without inventing a runtime backtracking trace.
- Expand the shared gallery to 31 recipes across all 24 requested categories and three difficulty levels. Add literal search across English/current-language titles, scope notes, rules and labels, combined category/level filters, empty-result feedback and clearing without changing the workspace. Translate controls, titles and limitations in all four interface languages and retain complete Arabic/Urdu RTL README coverage.
- Add separate SemVer 2.0 syntax, Unicode letters/marks, URL/header/Markdown fragments, named log extraction, adjacent duplicate references and exact replacement examples with explicit scope limits. Preserve single-block alternatives during reverse translation without accumulating redundant noncapturing groups.

- Add per-example exact UTF-16 spans, ordered capture values, absent/empty capture expectations and JavaScript string replacement results. Validate the whole batch before native matching, snapshot expectations, verify reply comparisons and reject exact expectations on truncated match lists. Bound native replacement execution inside the existing worker deadline, retaining original flags and native string token semantics.
- Add versioned test fixture JSON import/export and manual local save/restore for regression preservation. Validate files before applying, retain malformed editable expectation drafts, preserve imported example CR/CRLF until actual field editing, and cancel stale file reads after newer changes. Recover from corrupt files, denied storage and quota errors without changing current work; translate controls through all four interface languages.

- Add six native workshop construction actions for captures, optional sections, alternatives, repetition, character classes and assertions. Insert validated editable templates at logical line boundaries inside outer anchors; retain existing rules, indentation, separators, flags, examples and reference targets, updating numbered references when needed. Reject invalid or oversized candidates before changing the editor, and keep delayed recipe loading from overwriting actual insertions. Translate controls and feedback in all four interface languages.
- Add structured syntax colors to the native rule editor for keywords, strings, captures, quantifiers, assertions, alternatives and comments, with compiler-linked invalid-token markers. Mirror native wrapping, scrolling and selection; keep contrast in both palettes and plain native editing for forced colors or inputs beyond budgets. Render user text through text nodes without HTML interpretation.
- Accept whole-line `#` comments in the shared parser, including nested blocks and Unicode-set operands. Ignore quotes and braces in comments while preserving subsequent locations, group edits and unchanged source/line budgets. Quoted hashes remain literals; inline comments remain unsupported.

## 0.1.0-dev.6 (11 October 2026)

- Add light/dark workshop themes and a system option with live OS appearance changes. Remember the choice locally when possible, recover from denied/invalid storage, and apply appearance before compiler startup. Preserve rules, examples, selections, scroll positions, open panels and generated code without recompilation; translate the native controls through the existing four-language catalog.

- Load shared frozen budgets directly in the match worker, avoiding parser/AST/diagnostic startup dependencies while preserving source limits, cancellation, validation and the 1,200 ms deadline.

- Keep long literal explanations within WebKit's narrow trace panel by disabling kerning there, preserving full text and keyboard source selection.

- Share plain-arrow scrolling between generated-regex and source-export regions, retaining modifier shortcuts and keyboard copy/navigation in desktop and mobile contexts.

- Add a four-language workshop interface (English, Simplified Chinese, Spanish and French), including recipes, status feedback, accessible labels and navigation. Change language in place while retaining rules, examples, selections, open panels, capture data and exported code. Remember the choice locally when storage is available and handle denied storage. Keep the controlled English grammar and English compiler/engine technical detail separate from translated UI.

- Add `exportRegex`, typed export metadata, CLI `--target` and an on-demand workshop panel with code/JSON downloads for JavaScript, TypeScript, Python, Rust, Go, Java, C#, PHP and Ruby. Translate supported AST semantics separately from source-code quoting; expose mapped capture names and positioned diagnostics for unsupported flags, properties, assertions, repetition and capture lifetimes. Check generated code against six installed native runtimes; PHP parity remains unverified. Exported snippets do not inherit the workshop matching sandbox.

- Add structural risk review through the typed public `analyze` API and an on-demand workshop panel. Inspect nested/adjacent variable repetition, overlapping alternatives and selected character witnesses; surface wildcard, line-anchor and generated-size notes with source navigation and explicit limitations. Unknown witness sets do not certify disjointness, and no findings does not prove performance safety. Preserve isolated matching, deadlines and compiler diagnostics.

- Add AST-driven structural railroad diagrams through the public `toSVG` API and an on-demand workshop panel. Show nested group boundaries, ordered alternatives, repetition bounds/lazy preference, anchors and separate zero-width lookaround checks. Keep set operations as semantic leaves instead of pretending they are ordered paths.
- Synchronize diagram hover/keyboard selection, source cursor, generated-regex selection and explanation rows using compiler spans. Highlight native-wrapped source rows without moving the caret on hover; preserve selected generated text. Offer actual-size scrolling, an explicit fit overview and standalone escaped SVG export.

- Add group editing through the shared AST and `editGroup` API. Rename named captures, change named/numbered/noncapturing forms, preserve resolved reference targets during renumbering, and reject removal of referenced captures without returning partial rules. Keep other literals, indentation, line endings and repetition modifiers intact; validate the whole edited document against the existing grammar and limits.
- Add a keyboard-accessible workshop group editor with capture numbering, reference navigation and explicit rejected-edit feedback. Highlight native capture ranges, including empty captures and lookaround values outside the consumed match; absent captures and unavailable indices have no guessed highlight.

## 0.1.0-dev.5 (10 October 2026)

- Compile and reverse-translate nested native v-mode set union, intersection and subtraction through typed character-set blocks. Preserve native strings, empty sets, structural complement restrictions, lazy whole-block repetition, captures, indices and cursors. Expose recursive member spans and closing locations through API types, CLI JSON and explanations; share the group/set depth budget and positioned mode, operand, arity and capability diagnostics.

- Compile and reverse-translate native v-mode finite string sets and all seven ECMAScript Unicode properties of strings. Preserve longest-first set matching, shorter-member backtracking, empty members, captures, indices and cursor state; expose typed string/property metadata and positioned mode, capability and structural-complement diagnostics through the shared CLI and isolated workshop. Retain separate surrogate code-point sequences rather than coalescing them into literal emoji.

- Accept all eight native JavaScript flags through compile options, reverse translation, CLI `--flags` and workshop controls. Preserve d/g/y match indices and cursor state, select native u/v character-class modes, validate duplicate/u-v conflicts and runtime capabilities, and retain absolute input anchors when mixed with multiline anchors. Reset both worker matchers for every example and combine internal g/d flags without duplicates.

- Support native u-mode composable character classes and inclusive Unicode code-point ranges in both directions, combining single-point literals, ranges, singular shorthands and property escapes. Preserve property complements separately from outer negation, class-context escaping, captures, flags and repetition. Add positioned member/range diagnostics and typed `CharacterClassSegment`/`CharacterClassMember` source metadata through the shared CLI and isolated workshop.

- Compile and reverse-translate standalone native Unicode character properties and complements, preserving case-sensitive aliases, counts/lazy preference, flags, capture values/indices and native u/i complement behavior. Add positioned alias/capability diagnostics and typed `UnicodePropertySegment` metadata through the shared CLI and workshop.

- Support `word boundary` and `not word boundary` in both translation directions, including groups, captures, alternatives and assertions. Preserve native zero-width behavior, ASCII word status, Unicode case folding, input-edge semantics and literal/class backspace distinctions. Add typed `BoundarySegment` source metadata and positioned direct-repetition errors.

- Support positive/negative lookahead and lookbehind blocks in both translation directions, including nesting, native capture values outside the consumed match, backwards lookbehind semantics and exact source trace segments. Probe native lookbehind support with a positioned capability error; retain source-order reference policies and bounded parsing. Add typed `AssertionSegment` metadata and shared CLI/workshop support.
- Support `lazy` on every existing repetition and implicit sequence, including entire groups, captures, alternatives and references. Import native lazy quantifiers without changing capture values, participation, indices, Unicode boundaries or supported flags. Keep greedy defaults and add optional typed `lazy` metadata, precise modifier diagnostics and shortest-count-first explanations through the shared API, CLI and workshop.

## 0.1.0-dev.4 (10 October 2026)

- Compile ordered `either` choices, including nested/sequence/empty branches, alternatives inside captures and whole-choice repetition. Preserve precedence, capture opening order, absent/final-iteration values and references. Reverse-translate native disjunctions into editable blocks, retain Unicode atom boundaries and positioned output budgets, and expose typed start/branch/end trace segments through the same API, CLI and workshop.

- Inspect numbered/named/nested captures in the workshop, distinguishing absent and empty values and preserving final repeated captures. List up to 100 nonoverlapping search matches, advance empty matches by Unicode code point, use native indices when available, validate nested worker replies and keep matching inside the existing deadline. Capture tables are created on demand and link to opening rules; the date recipe now exposes year/month/day.

- Expand the README and homepage guides, with nine complete README translations alongside English. Arabic and Urdu use RTL prose, right-aligned tables and explicitly isolated LTR code/commands; code blocks and recipe coverage are checked against the canonical README.

- Reverse-translate numbered/named captures, composite and nested groups, and backward named/numbered references without losing capture names, values, opening order or Unicode atom boundaries. Keep compact literal-only noncapturing imports; decode escaped Unicode capture names, normalize nested dot/all-character combinations, bound recursion and map unsupported reference diagnostics to their original regex positions.

- Add named/numbered `same as capture` references, including repetitions, nested targets, case folding and native absent/final-capture behavior. Diagnose missing, forward and open/self targets at the reference; protect numeric references from adjoining literal digits and expose resolved capture indices in typed trace segments.

- Compile numbered and named captures, noncapturing groups, nested blocks and repetition of whole blocks. Preserve capture opening order, Unicode identifier names, empty/absent capture semantics, positioned brace/name diagnostics and exact source trace spans, with a 64-level nesting limit. CLI JSON/explanations and the workshop use the same group compiler; reverse translation supports the documented group subset.

## 0.1.0-dev.3 (2 October 2026)

- Show escaped context around partial workshop matches, highlight the matched text and mark empty matches with a caret. Whole-input and absent matches keep the existing compact feedback.

## 0.1.0-dev.2 (2 October 2026)

- Reverse-translate JavaScript's empty negative class `[^]` as any character, including line breaks. Preserve ordinary dot behavior when both appear by keeping dots non-matching for JavaScript line terminators under the translated `s` flag.

## 0.1.0-dev.1 (2 October 2026)

- Add a UUID shape recipe with five fixed hexadecimal groups, mixed-case examples, explicit semantic limits and a homepage deep link. Check every hex position, separator and group boundary in both translation directions without changing the grammar.

- Match worker results to the sent case count, identities and expectations. Reject missing, extra or unrelated results and contradictory boolean pass flags before rendering; preserve caller edits after sending, reordered valid replies, boundaries and recovery without rerunning regexes on the main thread.

- Correct the security policy's published npm preview status and distinguish it from stable support and current fixes on `main`.

- Preserve the focused example's reading position after removing an adjacent row, even when its caret is outside the visible textarea. Keep normal focus and page navigation in every browser engine.

- Keep surviving example selections, selection direction and scroll positions when adding or removing rows, alongside their existing resize heights. Preserve example identity, removal focus and fresh views for new rows or recipes.

- Validate worker reply envelopes and result fields before resolving example tests. Malformed current replies report a stable error and retire the worker immediately; valid results, old request IDs, idle messages and recovery keep their existing behavior.

- Accept explicit `undefined` compiler flags in TypeScript with `exactOptionalPropertyTypes`, matching the existing default behavior. Check readonly defaults, inline options and forwarded optional flags in the installed-package consumer; native regex metadata still requires string flags.

- Align `toRegExp()` TypeScript and JSDoc inputs with the existing runtime: accept string source/flags metadata without explanation segments, while retaining complete compile-result support and rejecting missing or non-string fields.

- Reverse complete ASCII word classes into the existing `word` / `not word` rules. All range/underscore orders and duplicate parts preserve flags and matching; incomplete or extended range classes remain rejected with positioned diagnostics.

- Validate the workshop recipe catalogue before assigning it or showing buttons. Invalid JSON data, duplicate IDs, malformed examples or rules leave manual editing, matching and copying usable; late failures preserve existing edits, and valid reloads recover.

- Handle worker message-decoding errors through the existing failure path: stop pending testing immediately, retire idle or failed workers, and allow a fresh run without late events cancelling it.

- Validate and compile the homepage's three extra demo recipes before enabling any recipe button. Malformed or missing data keeps the original hex demo, copying and workshop link available, with the existing load-error notice and reload recovery.

- Return the existing validation error for null or undefined example-worker messages instead of throwing before validation; the same worker remains available for a valid request.

- Full-mode example feedback now reports the zero-based UTF-16 position of a rejected partial or empty match, consistent with Search mode.

- Skip rule counting for oversized workshop input and bound source-error navigation to the source budget plus its first excess code unit. Show “Over limit”, keep the entire input and options, and retain exact-boundary compilation and matching recovery.

- Construct native regexes from the same source and flags validated by `toRegExp()`, reading each field once. Preserve source-before-flags validation, the metadata `TypeError` and native syntax errors.

- Describe malformed UTF-8 repairs for both rules and reverse-mode regex input. Preserve strict decoding, exit status, empty stdout and the JSON `CLI_ERROR` code; share the file/stdin regression cases across both modes.

- State the complete 16,392-unit UTF-16 literal budget in workshop and CLI errors, including delimiters, flags and outer whitespace. Preserve the limits, error codes and existing rules on rejection.

- Count outer whitespace toward the shared workshop/CLI regex-literal input budget before trimming. Show the whole-input limit beside the reverse field, preserve current rules on oversized input and retain boundary-sized translation.

- Validate compiler option flags against their five exact allowed values, avoiding scans and temporary sets for oversized invalid strings while preserving normalization, matching and diagnostics.

- Read native regex metadata without cloning the supplied pattern before validation. Preserve foreign-context inputs, overridden-property bypass, diagnostic priority and `lastIndex`.

- Validate the entire example batch before constructing or running worker regexes. Reject malformed later entries and sparse arrays with the existing error, so expensive earlier examples cannot hide invalid input behind a timeout.

- Add CLI `--reverse` for the existing regex-to-rules translator, with file/stdin input, JSON `{ rules, flags }`, plain-output flag guidance, positioned errors and bounded UTF-8 reads. The CLI and workshop share literal parsing; the original `0.1.0-dev` npm preview did not include this command.

- Reuse a completed workshop example worker across edits, option changes and recipes, while pending checks, errors and timeouts still terminate it; preserve the 1,200 ms deadline and fresh per-request regex state.

## 0.1.0-dev (1 October 2026)

- Prepare the first npm development preview with library, CLI and TypeScript installation examples, an explicit `preview` distribution tag and local publication checks.

- Show the beginning of the generated regex when loading a recipe or successfully translating a pattern, preserving its horizontal reading position during valid rule edits, option changes and failed translations.

- Start the explanation list at the first rule when loading a recipe or successfully translating a regex, while keeping its scroll position during valid rule edits, option changes and failed translations.

- Load the complete access-log and telemetry examples as workshop recipes, with all 81 rules, their explanations, 17 accepted/rejected inputs and direct README, guide and website links.

- Clear the workshop's translation confirmation when rules, regex options or recipes change, retaining feedback while testing examples and keeping errors attached to the pasted regex.

- Show the first rule when loading a recipe or translating a long regex, preserving recipe-button keyboard focus and focusing the beginning of successfully translated rules.

- Load the complete 19-rule artifact manifest as a workshop recipe, with all nine accepted/rejected inputs, the readable path rule and direct README, guide and website links.

- Redirect encoded forward slashes in existing preview URLs to literal path separators, keeping relative assets in their directory, queries and Unicode escapes intact, same-origin locations and outside-target rejection.

- Add explicit `word character` / `word characters` names with ordinary count overrides, preserving the existing `word` rule, Unicode case-folding behavior and reverse output; simplify identifier examples with the readable wording.

- Recognize equivalent path-segment exclusion classes by decoded membership, so reordered, duplicate and differently escaped exclusions produce the same readable reverse translation while different sets remain explicit.

- Add countable `path segment character(s)` rules to replace long separator/control exclusion lists, with the same Unicode matching, friendly explanations and canonical reverse translation.

- Add four substantial executable format examples, two complete README patterns, and website links to their complete explanations and accepted/rejected cases. Document capture and nesting limits with real diagnostics.

- Translate a pasted workshop regex with Ctrl/Cmd + Enter, reusing the existing action while preserving normal Enter, extra modifiers and IME composition.

- Return `404` for local preview URLs that try to enter a file as a directory, while retaining `400` for malformed URL escapes and normal asset serving after an error.

- Translate valid Unicode code-point escapes with extra leading zeros in literals, character lists and literal groups while preserving the existing source-size limit.

- Copy native regex data without invoking custom matching-protocol getters during reverse translation, preserving flags, diagnostics and input state.

- Serve local preview assets with their known content types regardless of extension case, so uppercase JavaScript modules and mixed-case stylesheets load correctly.

- Redirect local preview directory links back to the selected root, preserving encoded paths and queries while continuing to reject outside targets.

- Translate the stored native regex pattern and flags even when subclasses or own properties override metadata, preserving input state and unsupported-feature diagnostics.

- Accept genuine regexes created in another JavaScript context through the reverse API, preserving flags, diagnostics and state while rejecting lookalike objects without executing the input pattern.

- Add keyboard navigation from reverse-translation syntax errors to the source character, preserving edits and revealing selections in wrapped or enlarged regex fields through the existing editor-scrolling helper.

- Consume complete Markdown link titles when checking documentation, preserving quoted parentheses, escaped delimiters and adjacent links without interpreting title text as another destination.

- Identify unsupported capturing groups, lookahead and lookbehind with distinct reverse-translation messages at their opening parenthesis, preserving error codes, source columns and existing workshop data.

- Translate empty non-capturing groups and their supported greedy repetitions into zero-count rules, preserving empty matches, flags and surrounding atom boundaries.

- Preserve balanced and nested parentheses and Markdown punctuation escapes in documentation link destinations, keeping complete filenames and error reports.

- Recognize uppercase and mixed-case HTTP, HTTPS and mailto schemes in local Markdown checks, while retaining errors for Unicode lookalikes.

- Resolve angle-bracket Markdown link destinations in local documentation checks, including spaces, parentheses, optional titles and external URLs.

- Explain positive character lists repeated with `*` as membership instead of exclusion across the library, CLI and workshop, including reverse-translated rules.

- Report unsupported alternation at its pipe operator with a separate-alternative hint, including inside literal groups, while preserving literal pipes and anchor diagnostics.

- Translate literal hyphens at either end of simple character lists, preserving negation, repetition and matching while continuing to reject unsupported ranges.

- Translate ASCII control-letter escapes in literals, character lists and literal groups, preserving matching while displaying the controls as visible escapes.

- Extend the seeded Unicode corpus to verify deterministic reverse translation, matching, positions, flags and UTF-8 preservation across all supported flag combinations.

- Translate both ASCII letter range orders and all six hex range orders into the existing rules, preserving repetition, flags and matching while generating canonical class order.

- Expose reverse-translation errors through the regex field's invalid state, clearing stale validation feedback on edits and successful retries.

- Enable workshop reverse translation only after its handler loads, preserving pasted regexes and translated rules while startup and recipe requests finish.

- Reject physical line breaks inside workshop regex literals with an escape hint, preserving escaped newline matching and current editor data on failure.

- Distinguish oversized translated rules from oversized regex input, preserve limit codes and report the global translation error at the start of the regex with a repair hint.

- Diagnose incomplete unbounded repetition modifiers at their source position, with repair examples shared by the library, CLI and workshop.

- Bring the rendered syntax guide and architecture reference in line with reverse translation and all supported repetition forms.

- Preserve Unicode surrogate-pair atoms when reverse-translating repetition and character classes; keep separate surrogate atoms separate and reject literal groups whose boundaries cannot be expressed.

- Translate supported Unicode JavaScript regexes into editable rules in the library and workshop; add `zero or more`, `one or more` and `at least N` rule forms, and reject syntax that cannot be preserved.

- Add an IPv4 address-shape recipe with bounded ASCII octets and a visible 0–255 validation caveat.

- Add a branded 1200 × 630 share image and page-specific sharing metadata to the homepage, workshop and syntax guide.

- Add a shape-only MAC-address recipe that teaches exact hex pairs and literal separators.

- Add explicit ASCII lowercase and uppercase letter rules, with case-folding behavior explained when `i` is enabled.

- Reject noncanonical worker flags and malformed example IDs with stable errors before matching.

- Add `optional <item>` as a zero-to-one repetition modifier, with positioned diagnostics and phone-shape coverage.

- Tell users a blank example field tests an empty string, as visible guidance and in each field's accessible description.

- Traverse linked directories when scanning static-build assets, producing independent output copies without rewriting original files or changing versions for identical content.

- Locate trailing character-list comma errors at the separator itself so workshop error navigation selects the character to remove.

- Check documentation link destinations independently of optional titles, keeping query handling, encoded filenames and actionable missing-link diagnostics.

- Redirect local preview directory URLs to their trailing-slash form, preserving encoded paths and query strings while retaining symlink confinement and missing-file behavior.

- Explain match modes, empty search matches and zero-based UTF-16 result positions beside the workshop examples and in the mode selector’s accessible description.

- Suggest countable character rules when a count or range is applied to an existing text sequence, preserving its diagnostic code and location.

- Suggest compatible input or line anchor pairs when mixed anchors are rejected, preserving the diagnostic code and end-anchor location.

- Explain how to repair malformed UTF-8 in CLI file and stdin input, preserving `CLI_ERROR`, exit status and rejection of invalid bytes.

- Keep example data synchronized with native textarea newline normalization so the worker tests the text actually displayed, including after recipe and row changes.

- Check local documentation links against their file path without query strings or fragments, while preserving encoded filename characters and complete failure messages.

- Add `spaces` for one or more JavaScript whitespace characters, with count overrides, explicit line-break explanations and positioned unsupported-syntax diagnostics.

- Add a text-filename shape recipe teaching bounded Unicode character exclusions and an editable extension, with explicit filesystem-validation limits.

- Report malformed URL escapes alongside missing documentation links instead of stopping the local documentation check with an uncaught error.

- Suggest whole-input anchors when an empty literal is rejected, preserving its error code and quote location; verify repair through the parser, CLI and workshop.

- Describe each example's match feedback on its expected-result selector, including focused expectation changes, rule repairs and input-length errors.

- Align the release preflight with local artifact verification and the existing owner Pages deployment, keeping source-repository GitHub Actions disabled.

- Add a runnable first-use example and exit-code meanings to CLI help, with a regression that compiles the displayed rules.

- Add seeded valid-data checks for literal and character-list escaping, bounded literal repetition and exact matching after UTF-8 transport; document how joining lone surrogates changes Unicode repetition boundaries.

- Include each example's current match feedback in its accessible description, alongside input limits, including after edits, rule repairs and row changes.

- Add a phone-number shape recipe teaching an optional plus and 7–15 ASCII digits, with explicit limits on what matching proves.

- Preserve each example field's native resized height when adding or removing other examples; fresh examples and recipes use their default heights.

- Allow native rule-editor enlargement by retaining its requested height in the flex layout, including after edits and recipe changes.

- Reveal error and trace destinations in the page viewport as well as inside the workshop editor, including stacked mobile layouts and editors taller than the window.

- Add an HH:MM time-shape recipe with ASCII digits, whole-input anchors and explicit examples of out-of-range clock values that still match.

- Scroll the workshop editor to the selected start when navigating to an error or trace rule, including wrapped literals and a caret moved elsewhere.

- Suggest JSON double quotes for unsupported single, backtick and smart quote delimiters in literals and character lists, preserving error codes, locations and valid quote characters used as matching data.

- Validate quoted values against their original source line so trailing whitespace does not hide control characters or move missing-quote diagnostics away from the actual line end.

- Preserve newly focused inputs and selected text when a delayed homepage or workshop clipboard request fails or times out.

- Select the requested homepage snippet for keyboard copying when clipboard access is missing, blocked or stalled, while retaining button focus and ignoring outdated requests.

- Preserve oversized homepage demo input and report its visible 80-unit limit before matching, instead of testing a silently truncated prefix.

- Preserve oversized workshop examples instead of truncating pasted text; show accessible field errors and stop matching until they are shortened or removed, while retaining the worker's input limit.

- Expose C1 controls in compiled regex source and show controls and line separators in explanations, diagnostics, trace text and match feedback, using the same display policy as the CLI.

- Keep each trace button's accessible name consistent with the compiler's explanation, without adding duplicate punctuation.

- Escape terminal control characters and Unicode line separators in CLI results, explanations and errors while preserving matching, JSON data and diagnostic formatting.

- Show Unicode direction controls as visible escapes in generated regexes, explanations, diagnostics, trace text, CLI output and match feedback while preserving matching and original rule data.

- Show example count and length limits, including input truncation, and describe them for every example field.

- Keep result panel keyboard focus visible with brighter outlines and prevent clipping around trace buttons.

- Give the generated regex a named keyboard stop with visible focus and native horizontal scrolling.

- Wrap long literal explanations inside the trace viewport while keeping source selection available.

- Request literal text entry without spelling checks, completion, automatic capitalization or autocorrection in rules, examples and the homepage demo.

- Make the accessible-label regression wait for recipe rendering instead of racing its asynchronous response.

- Copy linked files into independent static-build outputs before versioning them, so building the workshop leaves their original targets unchanged.

- Reject local-server symlinks whose resolved targets escape the selected static root, while keeping in-root links and a symlinked root usable.

- Report the actual local development server port when port `0` lets the operating system choose one.

- Explain why the workshop cannot compile or test with JavaScript disabled, and link to its static syntax guide.

- Preserve workshop rules and options entered before its app loads, compile that initial content even if recipes fail, and enable adding examples only after the handler is ready.

- Add a shared username-shape recipe with an ASCII letter first and 3–16 total word characters; link it from the README and homepage, with explicit availability, service-policy and ignore-case limits.

- Add `letter` and `letters` for ASCII alphabetic characters, with exact/bounded counts, shared explanations and repair hints. Document and test JavaScript's Unicode case-folding equivalents when `i` is enabled.

- Version the homepage stylesheet from its content during Pages builds so visual changes bypass cached CSS automatically; reject a build whose stylesheet reference is missing.

- Report malformed numeric exact counts and counts without an item as positioned `INVALID_REPETITION` errors with repair hints; recognize malformed second count tokens as `DUPLICATE_REPETITION`. Valid count syntax and matching stay unchanged.

- Show honest homepage loading and failure states, enable matching only after the compiler is ready, and keep static pattern copying available while the compiler loads or fails.

- Keep workshop copy feedback tied to the latest request even when the rules are unchanged, clear old confirmation on retry, and cancel clipboard timeout timers after completion.

- Report worker construction failures as rejected `WORKER_ERROR` promises, retain cancellation and recovery, and prevent extra payload fields from replacing the controller's request ID.

- Bound homepage clipboard requests to one second, clear previous confirmation when copying again, and ignore older copy results for the same recipe so they cannot replace newer feedback.

- Fix Entire string mode rejecting valid examples when a greedy count first returns a partial match; preserve first-match search results, partial-match explanations and worker timeouts.

- Version the homepage app, compiler entry and recipe request from the current app source and workshop build, so returning visitors receive compiler updates without a manual cache-version bump.

- Add an invoice ID shape recipe using `between 2 and 6 digits`, with accepted bounds, leading zeros and rejected case, Unicode digits and trailing text; link all seven recipes from the README and homepage.

- Add inclusive bounded counts with `between n and m <item>`, positioned diagnostics and explanations. New bounded instructions expose `repetition: { kind: "range", min, max }`; existing instructions retain their metadata and behavior.

- Show shared recipe notes in the workshop and homepage, including date, version and color validation limits; clarify that the line recipe accepts four or more trailing digits.

- Clear homepage copy confirmations when switching demo recipes and ignore clipboard results for a previous recipe.

- Treat an empty workshop editor as a neutral input prompt for examples, while keeping malformed and over-limit rules in the error state.

- Include the changelog, security policy and license beside the static workshop README, and verify documentation links in every web build.

- Keep homepage copy controls responsive while optional demo recipes are still downloading.

- Redesign the README, homepage and workshop with a colorful, playful visual style, a locally hosted display font, six recipe links, and a live homepage demo using the shared compiler.

- Disable repository GitHub Actions, remove automatic CI, and provide `npm run verify` for the full local quality gate.

- Added `hex digit` and `hex digits` for ASCII hexadecimal characters, with exact counts, explanations and a shorter hex-color recipe.
- Repeated copies now restart the Copied feedback timer so an older copy cannot clear a newer confirmation.
- The isolated example worker now rejects non-string flags instead of coercing an array such as `["u"]` into a valid flag string.
- The JavaScript API now rejects `flags: null` as `UNSUPPORTED_FLAGS`, consistently with other non-string flag values; omitted and undefined flags keep their defaults.
- Editing rules, changing flags or choosing a recipe now immediately clears the previous pattern's Copied feedback.
- Switching workshop recipes now starts one example-testing worker instead of briefly starting and cancelling a worker for the previous pattern.
- Package verification now runs the npm-installed CLI command shim in its clean consumer using offline `npm exec`.
- Added a hex-color recipe that teaches exact character-list repetition and accepts only six-digit `#RRGGBB` notation.
- CLI stdout write failures now use the regular diagnostic format, including JSON errors; failed stderr writes preserve a nonzero exit status.
- Long rule diagnostics now wrap within the workshop viewport.
- Workshop compilation errors now offer a Go to error button that focuses the reported source position and works from the keyboard.
- Links to screenshots, contributing instructions and the roadmap now resolve from the installed npm package. Package verification checks installed documentation links.
- Added a version-shape recipe using one-or-more digits and literal dots, with explicit examples and Semantic Versioning limits. Recipe numbering now follows the loaded fixtures.
- Recipe loading failures now appear beside the recipes without clearing compiler diagnostics or preventing manual editing and testing.
- Recipes that finish loading after editing no longer overwrite rules, flags or examples already entered.
- Clipboard fallback restores keyboard focus and still selects the generated pattern for manual copying when access is blocked.
- CLI input now requires valid UTF-8, rejecting malformed files and stdin without silently changing literal values.
- Removing an example keeps keyboard focus on the next example, the last remaining example, or the Add example button.
- Delayed clipboard results no longer clear newer compiler errors or describe an edited pattern as copied.
- Workshop rule counts and trace selection now recognize the compiler's Unicode line separators and quoted values.
- CLI diagnostics now finish writing before exit, preserving large JSON errors when piped.
- Escaped lone UTF-16 surrogates so CLI output and copied regex preserve them; separate surrogate items no longer merge inside character sets.
- Added TypeScript declarations and a strict consumer check.
- Counts before anchors now report a specific error at the anchor.
- Errors after a count now point past the count.
- Editing rules clears the selected recipe highlight.
- Simplified the pre-release grammar to short anchors, rule names, quoted literals and count-first repetition; verbose aliases and suffix counts are rejected.
- Condensed exact digit explanations to one sentence.
- Shortened unknown-rule hints and anchor errors.
- Added a deterministic, documented controlled-English compiler for JavaScript regular expressions with explicit diagnostics, source spans and explanations.
- Added compact rules such as `start`, `3 digits`, `any text`, and `text without:`.
- Rejected misleading `alphanumeric character` aliases; use `word` and `not word` for JavaScript's `\w` and `\W` classes.
- Limited `a` and `an` to quoted literals; other rules use their exact forms.
- Made CLI argument errors structured in `--json` mode with the `CLI_USAGE` code.
- Explained greedy text relative to the next rule in the workshop trace.
- Shortened trace copy while keeping flag and repetition details.
- Shortened the homepage and workshop introductions.
- Shortened wildcard, character and whitespace explanations.
- Character-set explanations now describe case-insensitive matching.
- Linked invalid rule feedback to the editor for screen readers.
- Added strict workshop UI types and a shared worker message contract; non-Error failures stay readable.
- Versioned workshop assets per build so browsers load updated recipes and explanations.
- Clarified local rule handling without implying the workshop saves edits.
- Fixed keyboard skip navigation so it focuses the workshop without resetting edited rules.
- Duplicate start anchors now report the second anchor directly.
- Rule lines and line limits now recognize all JavaScript line terminators.
- Added a compact date-shape recipe with explicit calendar-validation limits.
- Corrected the `end` explanation and docs: JavaScript `$` rejects a final line break without `m`.
- Replaced parser jargon in the syntax guide intro with plain rule wording.
- Duplicate repetition modifiers now point to the second modifier in diagnostics.
- Multi-character list items now point to the invalid item in diagnostics.
- Invalid repetition ranges now point to the upper bound that needs correction.
- Oversized repetition counts now point to the invalid number.
- Overlength rule input now points to where the limit is exceeded.
- A final newline no longer counts as an extra input line.
- Trailing text after a quoted literal points to its first unexpected character.
- In `--json` mode, CLI runtime errors now use structured output with the `CLI_ERROR` code.
- Workshop rule counter now counts instructions and ignores blank lines.
- Workshop enforces source limits on whitespace-only input.
- Malformed quoted values now point to invalid escapes, raw control characters or missing quotes.
- CLI filenames beginning with `-` can follow the standard `--` option terminator.
- Added a public project site with the hosted interactive workshop.
- Added an ESM library API, a file/stdin CLI and a local static browser workshop with positive and negative examples.
- Added worker-isolated browser matching with timeout, parser limits, security notes and automated Node/browser coverage.
- Fixed worker rejection of valid patterns whose Unicode escapes expand the compiled source.

These are features in the repository's development build. No npm version or GitHub Release has been published. Release notes and compatibility changes will be recorded here when a release is verified.
