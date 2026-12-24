<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**Paste a regex. Read what it says**<br>
See what it matches, the mistake it hides, and the text that makes it hang.

**[Paste yours →](https://othmaneblial.github.io/Regex-For-Humans/)**

[Workshop](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 recipes](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Cheat sheet](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>For JavaScript, Python, PHP, Go, Java, C#, Ruby and Rust. No AI, no account, no tracking. Your pattern stays on your device.</sub>

</div>

## See the mistake it hides

The pattern `^https://app.example\.com$` looks like it lets one address in. It also lets in `https://app-example.com`, because the first dot has no backslash and means "any character".

The reader marks that dot, shows the address that slips through, and writes the fixed regex. [Try it](https://othmaneblial.github.io/Regex-For-Humans/) · [Watch the film, 1 min 17 s](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## Read any pattern

<!-- readings -->
| You see | It says |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit. |
| `/^\d{5}(?:-\d{4})?$/` | The whole text must be 5 digits, then optionally ("-", then 4 digits). |
| `/^\s+\|\s+$/g` | Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text. |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case. |

Paste the pattern, the `/literal/flags`, or the whole line of code. `re.compile(r"(?P<year>\d{4})\Z")` is recognized as Python and read with Python's rules.

A nastier one: `/\B(?=(\d{3})+(?!\d))/g` finds where the commas go, so `1234567` becomes `1,234,567`.

## Find the text that hangs it

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

It does not guess from the shape of the pattern. It builds a text, runs the regex on it with a time limit, and shows you that text. When it can write a faster version, it checks that both find the same thing before it offers it.

## Give it to your coding agent

Claude Code, Codex and Cursor write regexes that look right. Let them check first:

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

They get three tools: explain a regex, test it on texts, and compare two of them. The server runs on your computer and has no network access. [Setup for Codex, Cursor and others](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## Write one from words

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>Copy this example</b></summary>

<!-- example:invoice -->
```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

Matches `INV-12` and `INV-123456`. Rejects `INV-1` and `INV-1234567`.

Change `between 2 and 6 digits` to `between 4 and 6 digits`. The resulting regex contains `\d{4,6}`. [Open the invoice recipe](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>Turn a regex back into rules</b></summary>

```js
import { regexToRules } from 'regex-for-humans';

regexToRules(/^[A-Z]{2}-\d{4}$/u).rules;
```

```text
start
2 uppercase letter
"-"
4 digit
end
```

</details>

<details>
<summary><b>Name the parts you want to keep</b></summary>

This checks the shape of a date and names its fields. Use the calendar recipe to check the ranges too.

<!-- captures:date -->
```text
start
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
end
```

```js
toRegExp(compile(rules)).exec('2026-10-10').groups;
// { year: '2026', month: '10', day: '10' }
```

</details>

<details>
<summary><b>The words at a glance</b></summary>

| Say this | Get this |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Put each rule in a block on its own line. [Every word and flag](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## Use it where you meet regexes

```sh
npm install regex-for-humans
```

```js
import { compile, read, toRegExp } from 'regex-for-humans';

read(String.raw`^\d+$`).summary;
// The whole text must be one or more digits.
read(String.raw`^\d+$`, { flavor: 'ruby' }).summary;
// Finds a whole line of: one or more digits.

toRegExp(compile('start\n3 digits\nend')).test('123');
// true
```

| Where | What you get |
| --- | --- |
| **[Browser](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | Read, test, replace, extract, compare, draw, and export to nine languages |
| **[Terminal](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | `npx regex-for-humans` with a pattern, and a text if you have one |
| **[Coding agents](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | A local MCP server |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | Hover a regex in eight languages to read it (build it from source for now) |
| **[Pull requests](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | An action that explains each changed regex and reports the slow ones |
| **[JavaScript and TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | An ESM library for Node.js 22 or later, with no dependency |

## Start from a tested recipe

| Recipe | Checks |
| --- | --- |
| [Calendar date](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Month and day ranges with named date fields |
| [IPv4 address](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Four fields from 0 to 255 without leading zeros |
| [24-hour time](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` through `23:59` |
| [Semantic version](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Core, prerelease and build syntax |
| [Log fields](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Named level and code captures |
| [Repeated word](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | A word followed by the same word |

Each recipe comes with texts that pass and texts that fail, and says what it does not check. Four long examples add **35 accepted/rejected cases**. [All 60 recipes](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Long examples](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## What it cannot tell you

- **"No slow text found" is not a proof.** It means that the texts it built ran fast enough here.
- **Tests run in JavaScript.** For the seven other languages, it runs an equivalent pattern and says so. When JavaScript cannot run a pattern, you still get the reading.
- **It does not know what you meant.** It says what the regex does. You decide if that is right.

Need to step through PCRE2? [Regex101](https://regex101.com/) does that well. [A fair comparison](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [Compatibility](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [Security model](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**Did it explain a regex you were stuck on? [Leave a star](https://github.com/OthmaneBlial/Regex-For-Humans) so the next person finds it.**

[Contributing guide](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [MIT](LICENSE)

[English](README.md) · [简体中文](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.zh-CN.md) · [Español](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.es.md) · [Français](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.fr.md) · [Português do Brasil](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.pt-BR.md) · [日本語](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ja.md) · [Deutsch](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.de.md) · [हिन्दी](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.hi.md) · [العربية](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ar.md) · [اردو](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ur.md)

</div>
