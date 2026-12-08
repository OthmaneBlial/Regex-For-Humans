# Regex For Humans

Read a JavaScript regex in plain English. See which part matches your text, then edit the pattern by changing the words.

**[Try the live reader](https://othmaneblial.github.io/Regex-For-Humans/)** · [Open the workshop](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [npm](https://www.npmjs.com/package/regex-for-humans)

[![An invoice regex with its anchors, prefix and digit count annotated. INV-12 matches. INV-1 does not.](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

That reads as two uppercase ASCII letters, a dash and four digits across the entire string.

[English](README.md) · [简体中文](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.zh-CN.md) · [Español](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.es.md) · [Français](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.fr.md) · [Português do Brasil](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.pt-BR.md) · [日本語](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ja.md) · [Deutsch](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.de.md) · [हिन्दी](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.hi.md) · [العربية](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ar.md) · [اردو](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/i18n/README.ur.md)

## Read a pattern you already have

Try `/\B(?=(\d{3})+(?!\d))/g`. The lookahead finds groups of three digits that reach the end of a run of digits. The leading boundary check skips the start of the number. The matches are positions between characters, so replacing them with commas turns `1234567` into `1,234,567`.

For supported patterns, `regexToRules()` gives you the rules and flags needed to build an editable version.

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

## Change the words

An invoice ID starts with `INV-` and ends after two to six ASCII digits. Three rules capture that shape.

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

Change `between 2 and 6 digits` to `between 4 and 6 digits`. The resulting regex contains `\d{4,6}`. In the workshop, you can see both patterns and which examples changed result. [Open the invoice recipe](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

## See where a match stops

Try `INV-1`. The prefix matches. The digit rule still needs a second digit. For failures it can prove, the workshop marks where matching stopped and explains the rule it was trying. It tests a proposed repair against your examples before offering it. [Match failure examples](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/FAILURE_EXPLANATIONS.md)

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

| Where | What to open |
| --- | --- |
| Browser | Read, test, edit, replace, extract or export in the [workshop](https://othmaneblial.github.io/Regex-For-Humans/workshop/). |
| Terminal | Compile and translate from stdin or a file. The source checkout also reads a pasted regex directly. [CLI guide](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md) |
| JavaScript or TypeScript | Import the library on Node.js 22+. It uses ESM and has no runtime dependencies. [API reference](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md) |
| VS Code | Build the extension to read regexes on hover. [Extension source](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode) |
| Pull request | Set up the review action to see changed JavaScript regexes with examples. [Review action](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md) |

## Keep the parts you capture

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

Use a chatbot to suggest a regex if you like. Paste its output here to get a reproducible reading and test it against the strings that matter to you. Regex101 is useful when you need an engine-specific debugger, including PCRE2. [Regex101](https://regex101.com/)

The reader keeps the original flags. Editable rules use Unicode mode and flag possible differences. Some patterns are readable only. The workshop runs examples inside a time-limited worker in your browser. Copied regexes run under your application’s own runtime limits. [Compatibility](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [Security model](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

To contribute, open a recipe and find one input worth adding to its tests. [Contributing guide](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [MIT](LICENSE)

If a rule here saved you some squinting, a star helps other developers find it.
