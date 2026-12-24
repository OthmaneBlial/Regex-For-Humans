---
title: The same regex, nine engines, five different answers
published: false
description: ^\d{4}$ looks like "exactly four digits". I ran it in JavaScript, Python, PHP, Go, Java, C#, Ruby, Rust and Perl.
tags: regex, python, javascript, programming
cover_image: https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/launch/images/engines.png
---

`^\d{4}$` is probably the first regex anyone learns. Four digits, nothing before, nothing after.

I ran it on three texts in nine engines.

| Engine | `"2026\n"` | `"٢٠٢٦"` | `"note\n2026"` |
| --- | --- | --- | --- |
| JavaScript (Node 26.15) | no | no | no |
| Python 3.15 | **match** | **match** | no |
| Go 1.22 | no | no | no |
| Rust (regex 1.13) | no | **match** | no |
| Java 17 | **match** | no | no |
| PHP (PCRE2 10.49) | **match** | no | no |
| C# (.NET 10) | **match** | **match** | no |
| Ruby 2.6 | **match** | no | **match** |
| Perl 5.34 | **match** | **match** | no |

Nobody is wrong here. Each engine does what its manual says. But if you copy a validator from one language to another, you may have changed what it accepts.

## A line break at the end

In Python, Java, PHP, C# and Perl, `$` means "the end of the text, or just before a line break that ends the text". So `"2026\n"` passes as four digits. JavaScript, Go and Rust take `$` as the very end.

If you want the very end:

- Python: `\Z`, or `re.fullmatch`
- Java, PHP, C#, Ruby, Perl: `\z`

Watch the capital letter. In Python `\Z` is the strict one. In Java, PHP, C#, Ruby and Perl, `\Z` is the relaxed one and `\z` is strict.

## Digits that are not 0 to 9

`٢٠٢٦` is 2026 in Arabic digits. Python, C#, Rust and Perl say `\d` is any decimal digit in Unicode. The others say `\d` is `0` to `9`. PHP joins the first group as soon as you add the `u` flag.

It matters when the next line of your code expects ASCII. Python's own `int("٢٠٢٦")` gives 2026, so you may never notice, until the raw text goes to something less relaxed.

If you mean 0 to 9, write `[0-9]`. It says the same thing everywhere.

## Ruby reads lines

In Ruby, `^` and `$` always work on lines. There is no flag to turn that off. `"note\n2026"` has a line that is four digits, so it matches. Turn it around and you have a classic hole: `"2026\n<script>"` matches too.

For a whole text in Ruby, use `\A` and `\z`.

## The short version

For "the whole text is four digits, 0 to 9":

| Language | Pattern |
| --- | --- |
| JavaScript, Go, Rust | `^[0-9]{4}$` |
| Python | `[0-9]{4}` with `re.fullmatch` |
| Java | `[0-9]{4}` with `matches()` |
| PHP, C#, Ruby, Perl | `\A[0-9]{4}\z` |

I work on [Regex For Humans](https://othmaneblial.github.io/Regex-For-Humans/), a free reader for regexes. You pick the language and it adds the traps above next to the pattern: paste this one as Python and it tells you about the line break and the other digits. Tests run in JavaScript on an equivalent pattern, and it says so. [Source](https://github.com/OthmaneBlial/Regex-For-Humans).

If your language is missing, run the three texts and tell me what you get.

*I used AI help to draft this article. The table is the output of small programs I ran in each engine, not something copied from manuals. PHP was tested through PCRE2, the engine it uses.*
