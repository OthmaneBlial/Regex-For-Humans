# Command line

With Node.js 22+, install the preview globally if you want the command on your PATH:

```sh
npm install --global regex-for-humans@preview
printf 'start "ABC"\n3 digits\nend\n' | regex-for-humans
```

Or run directly from a clone:

```sh
git clone https://github.com/OthmaneBlial/Regex-For-Humans.git
cd Regex-For-Humans
printf 'start "ABC"\n3 digits\nend\n' | node bin/regex-for-humans.js
```

```text
/^ABC\d{3}$/u
```

✅ `ABC123` &nbsp; ❌ `ABC12`, `ABC1234`, `abc123`

| Option | What it does |
| --- | --- |
| `--explain` | Show each rule's fragment and meaning |
| `--json` | Structured results on stdout; errors on stderr |
| `--ignore-case` | Add flag `i` |
| `--dot-all` | Add flag `s` |
| `--flags` | Select native JavaScript flags; u/v are exclusive |
| `--flags FLAGS` | Select unique `d`, `g`, `i`, `m`, `s`, `u`, `v`, `y` flags |
| `--help` | Show usage |
| `--target` | export supported semantics to the named language; see [profiles](LANGUAGE.md#engine-exports) |
| `--reverse` | Translate a JavaScript regex literal into rules |
| `--regex` | Read a regex argument explicitly, including a bare pattern or quoted constructor |
| `--version` | Show the package version |

Read UTF-8 rules from a file or stdin. Use `--` before a filename starting with `-`.

`--help` includes a runnable POSIX-shell example. Exit codes are `0` for success/help/version, `1` for invalid rules or input/output failures, and `2` for invalid command arguments.

<details>
<summary>🔧 CLI error contract</summary>

Malformed UTF-8 is rejected with a message to save the input as UTF-8 and try again; invalid bytes are never replaced silently. This applies to both rules and reverse-mode regex literals. In JSON mode, rule diagnostics retain their codes, invalid arguments use `CLI_USAGE`, and file/runtime failures use `CLI_ERROR`, including invalid UTF-8 and stdout write failures. If stderr also fails, the CLI exits nonzero without a diagnostic.

JSON diagnostics can include `endColumn`, an exclusive one-based UTF-16 column on the same line. The workshop highlights and selects the complete known token; errors without a range retain point navigation.

Control characters and Unicode line separators from rules, arguments and filenames appear as visible escapes in CLI output. JSON decoding restores the original data; displayed regexes still match the original characters.

</details>

## Translate a regex back into rules

The `0.1.0-dev.13` preview includes `--reverse` for slash-delimited JavaScript regexes with `u` or `v`:

```sh
printf '%s\n' '/^[A-Z]{2}-[0-9]{4}$/u' | npx --yes --package=regex-for-humans@preview regex-for-humans --reverse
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


## Read and test a pattern from a source checkout

```sh
node bin/regex-for-humans.js '/^\d{4}$/'
node bin/regex-for-humans.js '/^\d{4}$/' 2026
node bin/regex-for-humans.js --regex 'const pin = new RegExp("^\\d{4}$");'
```

A slash-delimited argument opens the reader when there is no file at that path. Use `--regex` for a bare pattern, a quoted constructor, or a Python raw string interpreted with JavaScript matching. Use `--` before a file path to skip automatic detection. The optional second argument is tested in a separate worker, with a 2,048-unit input limit and a 1.2-second deadline. A completed test reports its result with exit code 0, including when there was no match. `--json` returns the summary, fragment offsets and test result. Piped output and terminals with `NO_COLOR` use plain text.


### Read a Python named capture

From the source checkout, use the same reader for Python patterns that contain `(?P<name>…)`:

```sh
node bin/regex-for-humans.js --regex '(?P<year>\d{4})' '٢٠٢٦'
```

The reader translates default Python named groups, Unicode decimal digits, dots and input boundaries into JavaScript. The CLI and workshop label the import and run tests in JavaScript. Import supports this subset with default Python options. Use Python for patterns with inline flags, named backreferences or Unicode word boundaries. [Python regular expression reference](https://docs.python.org/3/library/re.html)

## Use the verification skill

Copy the [verify-regex skill](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/skills/verify-regex) into your assistant's skills folder. In Codex, run this from a clone of the project:

```sh
mkdir -p ~/.agents/skills
cp -R skills/verify-regex ~/.agents/skills/
```

Ask the assistant to use `verify-regex` after writing or reviewing a pattern. The skill uses the CLI to check the original flags and report what the examples actually match.
