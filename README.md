# Regex For Humans

Paste a JavaScript regex and read what each part does in plain English. Test it on your text or edit supported patterns as rules.

[![A hex-color regex with its meaning and matched characters under each fragment](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

**[Try it in your browser](https://othmaneblial.github.io/Regex-For-Humans/)** · [Workshop](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [npm](https://www.npmjs.com/package/regex-for-humans)

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

The pattern reads as two uppercase ASCII letters, a dash and four digits, covering the whole string.

[English](README.md) · [简体中文](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.zh-CN.md) · [Español](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.es.md) · [Français](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.fr.md) · [Português do Brasil](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.pt-BR.md) · [日本語](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ja.md) · [Deutsch](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.de.md) · [हिन्दी](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.hi.md) · [العربية](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ar.md) · [اردو](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ur.md)

## Read one

On a string of digits, `/\B(?=(\d{3})+(?!\d))/g` finds the places to insert thousands separators. Replacing those empty matches with commas changes `1234567` into `1,234,567`.

[Watch a six-second reading and edit](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/launch/reader-demo.gif).

Use `regexToRules` when you want to edit the pattern after reading it.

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

The source checkout also exposes `explain()` for reading a pattern with its original flags. `regexToRules()` returns the editable flags and warns about possible Unicode differences in matching.

## Write one

<table>
<tr><th>Rules</th><th>JavaScript regex</th></tr>
<tr><td>

```text
start "#"
6 hex digits
end
```

</td><td>

```js
/^#[0-9A-Fa-f]{6}$/u
```

✅ `#12aBcF` · `#000000`<br>
❌ `#123` · `#G00000`

</td></tr>
</table>

Each line has one documented meaning and adds one fragment to the regex, in order. An unknown phrase shows its location and offers a repair when it can.

## Fix a failed match

`INV-20A7` stops after `INV-20` when the pattern requires at least five digits after `INV-`. The mismatch checker marks the `A` and tests changes against the example before offering them. [See the failure explanations](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/FAILURE_EXPLANATIONS.md).

## Name the parts you capture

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

Captures are native JavaScript groups. Write `same as capture "year"` to require the same text again.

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

Node.js 22+, no runtime dependencies, ESM with TypeScript declarations. The library, the [command line](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md) and the workshop share one compiler. The [workshop](https://othmaneblial.github.io/Regex-For-Humans/workshop/) needs no install.

From a source checkout, `node bin/regex-for-humans.js '/^[A-Z]{2}-\d{4}$/' AB-2026` reads the original regex and tests the string.

For code you’re reading, build the [VS Code hover extension](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode). To review changes on a pull request, use the [GitHub Action](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md).

## The vocabulary at a glance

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

Blocks such as `either { … }` put one rule per line inside the braces. The [language guide](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md) covers every rule, flag, Unicode class, lookaround and limit.

## Recipes to try

| Recipe | What it checks |
| --- | --- |
| [Validate a calendar date](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Month 01–12, day 01–31, captured as year, month and day |
| [Validate an IPv4 address](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Four numbers from 0 to 255, no leading zeros |
| [Validate a 24-hour time](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` to `23:59` |
| [Validate SemVer 2.0 syntax](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Core, prerelease and build parts |
| [Extract named fields from a log fragment](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Level and code, by name |
| [Match two repeated words](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | A word, then the same word again |

Every recipe comes with examples that must and must not match, and a note on what it does not check. See [the recipe catalog](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/RECIPES.md) and four [complex examples](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md) with **35 accepted/rejected cases**.

## Why use it

Paste an AI-written regex here to see what it matches on your examples. Your test strings stay in your browser. This tool reads the pattern in words and lets you edit supported patterns as rules. For testing in multiple regex engines and tracing PCRE2 matches, see [regex101](https://regex101.com/).

- **Deterministic.** The same rules give the same regex. Matching runs locally without telemetry.
- **Native.** The output is an ordinary `RegExp`; nothing runs at match time but the engine. [Exports](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md#engine-exports) to Python, Rust, Go, Java, C#, PHP and Ruby are compared against those engines.
- **Honest about limits.** Recipes say what they do not check. The workshop runs your examples in a time-limited worker; a copied regex needs its own safeguards ([security model](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)).
- **Tested.** Every recipe and every example in this README is recompiled by the test suite ([testing](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/TESTING.md)).

To contribute, open a recipe in the workshop and add an example that exposes an edge case. The contributing guide explains how to add it to the shared catalog.

[Architecture](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md) · [Compatibility](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [Contributing](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [MIT](LICENSE)

<div align="center">

If a rule here saved you some squinting, a ⭐ helps other developers find it.

</div>
