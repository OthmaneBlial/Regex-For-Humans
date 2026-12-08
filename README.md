<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="Regex For Humans. Read between the slashes. The ZIP code regex is labelled in English: the whole text must be 5 digits, then optionally a dash and 4 digits.">
</picture>
</a>

# Regex For Humans

**Paste a regex. Read it in plain English.**<br>
Then test it, fix it, or write a new one in words.

**[Try it in your browser →](https://othmaneblial.github.io/Regex-For-Humans/)**

[Watch the video](https://othmaneblial.github.io/Regex-For-Humans/assets/explainer.mp4) · [Workshop](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 recipes](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Cheat sheet](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>Free and open source. Nothing to install. Your pattern never leaves your device.</sub>

<a href="https://othmaneblial.github.io/Regex-For-Humans/assets/explainer.mp4"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/video.jpg" width="880" alt="Play the video: Regex For Humans explained in 98 seconds, with sound"></a>

</div>

## Catch the bug you can't see

Did an AI write your regex? Read it before you ship it. The price pattern `/^\d+.\d{2}$/u` accepts `12x34`, because its dot means "any character".

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/bug-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/bug-light.png" width="880" alt="With a bare dot, the price pattern matches both 12.34 and 12x34. With an escaped dot, it matches 12.34 and rejects 12x34.">
</picture>
</a>

## Read any pattern

<!-- readings -->
| You see | It says |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit. |
| `/^\d{5}(?:-\d{4})?$/` | The whole text must be 5 digits, then optionally ("-", then 4 digits). |
| `/^\s+\|\s+$/g` | Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text. |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case. |

Got a nastier one? Try `/\B(?=(\d{3})+(?!\d))/g`. It finds where the commas go, so `1234567` becomes `1,234,567`.

<details>
<summary><b>Do it from the terminal or your code</b></summary>

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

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

## Write one from words

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/write-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/write-light.png" width="880" alt="You write three lines: start INV-, between 2 and 6 digits, end. You get the regex ^INV-\d{2,6}$ with the u flag.">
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

## When it fails

Test `INV-1` and the workshop points at the part that stopped: `INV-` matched, then the digits ran out. It can suggest a repair and check it against your examples. [See more failures explained](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/FAILURE_EXPLANATIONS.md)

## Use it anywhere

```sh
npm install regex-for-humans
```

```js
import { compile, toRegExp } from 'regex-for-humans';

const result = compile('start\n3 digits\nend');
console.log(result.source);                 // ^\d{3}$
console.log(toRegExp(result).test('123'));  // true
```

```sh
printf 'start "ABC"\n3 digits\nend\n' | npx --yes regex-for-humans --explain
```

| Where | What you get |
| --- | --- |
| **[Browser](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | Read, test, edit, replace, extract, and export to Python, Go, Rust, Java and more |
| **[Terminal](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | Compile and translate from a file or a pipe |
| **[JavaScript & TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | An ESM library for Node.js 22+ with zero dependencies |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | Hover a regex to read it (build from source) |
| **[Pull requests](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | An action that explains every changed JavaScript regex |

## Keep the parts you capture

<details>
<summary><b>Pull the year, month and day out of a date</b></summary>

Give each date field a name and use the groups from the native match result. This checks the date’s shape. Use the calendar recipe for range checks.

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

## The syntax at a glance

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

Put each rule in a block on its own line. [Full syntax and flags](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

## Recipes you can run

| Recipe | Checks |
| --- | --- |
| [Calendar date](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Month and day ranges with named date fields |
| [IPv4 address](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Four fields from 0 to 255 without leading zeros |
| [24-hour time](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` through `23:59` |
| [Semantic version](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Core, prerelease and build syntax |
| [Log fields](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Named level and code captures |
| [Repeated word](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | A word followed by the same word |

Recipes include passing and failing strings and say what falls outside their checks. Four complex examples include **35 accepted/rejected cases**. [All 60 recipes](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Complex examples](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## What the tool checks

- **The same answer every time.** A parser reads your regex, so the explanation never changes between runs. Let a chatbot write the pattern, then check it here.
- **Your flags stay put.** Reading keeps them. Editable rules use Unicode mode, and you're told when that could change a match. Some patterns are read-only.
- **No frozen tabs.** Browser tests run in a time-limited worker. A copied regex runs under your own app's limits.

Need a PCRE2 debugger? [Regex101](https://regex101.com/) is great at that. [Compatibility](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [Security model](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**Did it save you some squinting? [Leave a star](https://github.com/OthmaneBlial/Regex-For-Humans) so the next person finds it.**

[Contributing guide](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [MIT](LICENSE)

[English](README.md) · [简体中文](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.zh-CN.md) · [Español](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.es.md) · [Français](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.fr.md) · [Português do Brasil](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.pt-BR.md) · [日本語](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ja.md) · [Deutsch](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.de.md) · [हिन्दी](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.hi.md) · [العربية](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ar.md) · [اردو](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ur.md)

</div>
