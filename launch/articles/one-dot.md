---
title: One dot in an allow-list lets another site in
published: false
description: The regex looked right and its tests passed. Now try a lookalike domain.
tags: regex, security, webdev, python
cover_image: https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/launch/github-social-preview.png
---

Here is a check that decides who gets a login token.

```python
import re

ALLOWED = r"^https://app.example\.com$"

def send_token(origin):
    print(f"login token sent to {origin}")
    return True

def answer(origin):
    if re.match(ALLOWED, origin):
        return send_token(origin)
    return False
```

It has a start, it has an end, somebody even remembered to escape a dot. It also has two tests, and they pass: `https://app.example.com` gets the token, `https://evil.example` does not.

Now ask it about `https://app-example.com`.

```text
login token sent to https://app.example.com
login token sent to https://app-example.com
```

The second address is a different domain. Anyone can register that kind of name.

## Where the hole is

There are two dots in the pattern and only the second one has a backslash. In a regex, a bare dot means "any character except a line break". So the first dot accepts a real dot, a hyphen, an `x`, anything.

I made this example for the article, but the mistake is an old one. Your eye reads `app.example` as a domain name because that is what it looks like, and you never see the dot as an operator. The tests don't help either. Whoever writes them thinks of a completely different site, and a completely different site fails for the boring reason that the letters differ.

The test that finds the bug changes one character:

```python
def test_a_lookalike_is_refused(self):
    self.assertFalse(answer("https://app-example.com"))
```

And the fix is one backslash:

```python
ALLOWED = r"^https://app\.example\.com$"
```

One more thing if you are in Python. `$` also matches just before a final line break, so `"https://app.example.com\n"` still passes. Use `re.fullmatch`, or end the pattern with `\Z`.

Better still, for a fixed list of origins, skip the regex:

```python
ALLOWED = {"https://app.example.com"}

def allowed(origin):
    return origin in ALLOWED
```

A set has no operators in it. I'd keep the regex for the day you really need "any subdomain".

## Checking the ones you already have

The giveaway is a line where one dot is escaped and another one is not. This finds those:

```sh
grep -rnE '[a-z0-9]\.[a-z0-9-]+\\\.[a-z]' --include='*.py' --include='*.js' .
```

It is noisy. Read each hit and ask what the dot is allowed to be.

I build a free tool that does the reading part: [Regex For Humans](https://othmaneblial.github.io/Regex-For-Humans/). You paste the pattern, it says it in plain words, and for this one it answers "This dot matches any character, not only a dot" and shows `https://app-example.com` as a text that gets in. It is a parser with fixed rules, no AI, and the pattern stays in your browser. The code is [on GitHub](https://github.com/OthmaneBlial/Regex-For-Humans).

If you find one of these in your own code, I'd like to hear what the lookalike was. Change the domain before you post it.

*I used AI help to draft this article. The code and its output come from a real run on Python 3.15.*
