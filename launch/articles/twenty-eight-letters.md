---
title: 28 letters and an exclamation mark kept Python busy for 27 seconds
published: false
description: A short regex, a short text, and a run time that doubles with every letter you add.
tags: regex, performance, security, python
cover_image: https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/launch/images/2-slow.png
---

This regex checks that a text is made of words with single spaces between them.

```python
re.match(r"^(\w+\s?)*$", text)
```

It works. Give it a sentence and it answers right away. Now give it a run of the letter `a` with a `!` at the end, which it has to refuse.

| Letters before the `!` | Python 3.15 on an Apple M2 |
| ---: | ---: |
| 16 | 0.007 s |
| 18 | 0.03 s |
| 20 | 0.11 s |
| 22 | 0.42 s |
| 24 | 1.7 s |
| 26 | 6.8 s |
| 28 | 27 s |

Two more letters, four times the wait. At that rate 40 letters would take more than a day. I did not check.

## What it is doing

`\w+` can take one letter or many. `\s?` can take nothing. And the star around them can repeat as often as it likes. So `aaaa` can be one word of four, or two of two, or four of one, and the engine doesn't know that all of these are the same thing to you.

When the `!` makes the match fail, the engine goes back and tries the next way to cut the text. Then the next. Every letter doubles the number of cuts. This is called catastrophic backtracking, and when somebody sends you the text on purpose it is called ReDoS.

Look for a repeat inside a repeat, where the inner part can match the same characters in more than one way.

## A version that doesn't do that

```python
re.match(r"^(?:\w+\s(?=\w))*(\w+\s?)?$", text)
```

Now the repeated part has to eat a real space every time. There is only one way to cut the text, so there is nothing to retry. On the 28 letters it needs about 10 microseconds.

I didn't want to trust my eyes on "it accepts the same texts", so I compared both on 200,000 random short texts made of letters, spaces, `_`, `1`, `!` and `-`. No difference. That is a test and not a proof, but it is a lot better than squinting.

If you can change the engine rather than the pattern, Go took 24 microseconds with the slow regex. Its engine never goes back, which is also why it has no lookahead and no backreferences.

## Try yours

[This page](https://othmaneblial.github.io/Regex-For-Humans/redos-checker/) builds a hard text for your regex, runs it in your browser with a time limit, and tells you what it measured. When it knows a rewrite, it tests that too and says on how many texts. When it finds nothing it says so, and also says that this is not a proof. Free, open source, and the pattern isn't sent anywhere.

It cannot fix everything. A pattern like `^(a|aa)+$` is slow for the same reason, and for that one I have no automatic rewrite yet.

*I used AI help to draft this article. The times and the comparison come from real runs.*
