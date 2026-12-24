# Command line

Read a regex without installing anything:

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

```text
/^(\w+\s?)*$/
The whole text must be (one or more word characters (a–z, A–Z, 0–9 or _), then an optional whitespace character), repeated zero or more times.
  ^    → the start of the text
  (    → capture as group 1:
  \w+  →   one or more word characters (a–z, A–Z, 0–9 or _)
  \s?  →   an optional whitespace character
  )*   → end of capture, repeated zero or more times
  $    → the end of the text
Slow: on a text of 27 characters, this regex was still running after 1 second.
  "a" × 26 + "!"
  The cause is (\w+\s?)*: the engine tries the same characters again and again.
  This version found the same thing in 1,505 test texts, and reads the slow text in < 1 ms.
  /^(?:\w+\s(?=\w))*(\w+\s?)?$/
```

Paste a bare pattern, a `/literal/flags`, or the whole line of code. Python, PHP, Go, Java, .NET, Ruby and Rust are recognized from the code around the pattern or from its syntax. Add a text to run the regex on it:

```sh
npx regex-for-humans 're.compile(r"(?P<year>\d{4})-(?P<month>\d\d)")' "since 2026-12"
npx regex-for-humans --flavor ruby '^\d+$'
npx regex-for-humans --language fr '/^\d{4}$/'
npx regex-for-humans --compare '/^\d+$/' '/^[0-9]*$/'
pbpaste | npx regex-for-humans --regex -
```

An argument that names a file is read as [rules](#write-a-regex-from-rules); anything else that looks like a regex opens the reader. `--regex` forces the reader and `--` forces the file. Tests run in a worker that is stopped when the regex does not come back. Patterns from other engines are tested in JavaScript on an equivalent pattern, and the output says so. `--json` returns the reading, the test result and the speed report. Piped output and terminals with `NO_COLOR` use plain text.

"No slow text found" means that every attack the reader could build ran quickly. It is a test, not a proof.

## Use it from Claude Code, Codex or Cursor

`npx -y regex-for-humans --mcp` starts a local [MCP server](MCP.md) with three tools: explain, test and compare.

## Options

| Option | What it does |
| --- | --- |
| `--flavor` | Read the regex for this engine instead of detecting it |
| `--language` | Write the reading in `en`, `fr`, `es` or `zh-CN` |
| `--compare` | Find texts on which two regexes do not agree |
| `--regex` | Treat the argument as a regex, or read one from standard input with `-` |
| `--mcp` | Serve the reader to MCP clients |
| `--explain` | Show each rule's fragment and meaning |
| `--json` | Structured results on stdout; errors on stderr |
| `--ignore-case` | Add flag `i` |
| `--dot-all` | Add flag `s` |
| `--flags` | Select native JavaScript flags; u/v are exclusive |
| `--flags FLAGS` | Select unique `d`, `g`, `i`, `m`, `s`, `u`, `v`, `y` flags |
| `--help` | Show usage |
| `--target` | export supported semantics to the named language; see [profiles](LANGUAGE.md#engine-exports) |
| `--reverse` | Translate a JavaScript regex literal into rules |
| `--version` | Show the package version |

## Write a regex from rules

With Node.js 22+, install the package globally if you want the command on your PATH:

```sh
npm install --global regex-for-humans
printf 'start "ABC"\n3 digits\nend\n' | regex-for-humans
```

```text
/^ABC\d{3}$/u
```

✅ `ABC123` &nbsp; ❌ `ABC12`, `ABC1234`, `abc123`

Read UTF-8 rules from a file or stdin. Use `--` before a filename starting with `-`.

`--help` includes a runnable POSIX-shell example. Exit codes are `0` for success/help/version, `1` for invalid rules or input/output failures, and `2` for invalid command arguments.

<details>
<summary>🔧 CLI error contract</summary>

Malformed UTF-8 is rejected with a message to save the input as UTF-8 and try again; invalid bytes are never replaced silently. This applies to both rules and reverse-mode regex literals. In JSON mode, rule diagnostics retain their codes, invalid arguments use `CLI_USAGE`, and file/runtime failures use `CLI_ERROR`, including invalid UTF-8 and stdout write failures. If stderr also fails, the CLI exits nonzero without a diagnostic.

JSON diagnostics can include `endColumn`, an exclusive one-based UTF-16 column on the same line. The workshop highlights and selects the complete known token; errors without a range retain point navigation.

Control characters and Unicode line separators from rules, arguments and filenames appear as visible escapes in CLI output. JSON decoding restores the original data; displayed regexes still match the original characters.

</details>

## Translate a regex back into rules

Use `--reverse` for slash-delimited JavaScript regexes with `u` or `v`:

```sh
printf '%s\n' '/^[A-Z]{2}-[0-9]{4}$/u' | npx --yes regex-for-humans --reverse
```

```text
start
2 uppercase letter
"-"
4 digit
end
```

From a source checkout, `node bin/regex-for-humans.js --reverse` also accepts common patterns without a flag. The editable rules use Unicode mode. If character counting or case-insensitive results can differ, plain output puts the warning on stderr and JSON adds a `warning` field.

Use `--reverse --json` for `{ rules, flags }`, matching `regexToRules()`. Pass the returned `flags` to `compile(rules, { flags })` to preserve native matching and cursor behavior. All eight flags are supported; g/y regexes remain stateful. Text output reports required options on stderr while retaining a successful exit code.


## Use the verification skill

Copy the [verify-regex skill](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/skills/verify-regex) into your assistant's skills folder. In Codex, run this from a clone of the project:

```sh
mkdir -p ~/.agents/skills
cp -R skills/verify-regex ~/.agents/skills/
```

Ask the assistant to use `verify-regex` after writing or reviewing a pattern. The skill uses the CLI to check the original flags and report what the examples actually match.
