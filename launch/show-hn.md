# Show HN, facts only

You write the title, the text and every answer. HN's guidelines say: "Please don't put generated text in HN posts." So nothing here is a draft. [Guidelines](https://news.ycombinator.com/newsguidelines.html) · [Show HN](https://news.ycombinator.com/showhn.html)

Before you post: open the site on your phone and on a computer, and try the three examples below. If one is broken, fix it first.

## What people can do in ten seconds

- The page opens on `^https://app.example\.com$`. The first dot has no backslash. The page shows `https://app-example.com` as a text that gets in, and **Fix the regex** adds the backslash.
- `^(\w+\s?)*$` is reported as slow, with the text that shows it and a rewrite. The rewrite gave the same result as the original on 1,505 test texts.
- `(?P<year>\d{4})\Z` is recognised as Python and read as it is.

## How it works

- Your pattern is parsed, then sentences are built from the tree with fixed rules. There is no language model at runtime.
- It reads the syntax of JavaScript, Python, PHP (PCRE), Go, Java, .NET, Ruby and Rust. It guesses which one, and you can change it.
- Tests always run in JavaScript, on an equivalent pattern. If there is none, for example with recursion or conditionals, the pattern can be read but not tested, and the page says so.
- For speed, it builds hard texts from the parsed tree and runs them in a worker that is stopped after a time limit. "No slow text found" is a result of that test, not a proof.
- To compare two regexes, it generates texts from both and runs both. It can show a difference; it cannot prove there is none.
- Everything runs in the browser. No tracking, no account. The library has no runtime dependency.
- The project started in 2018. The library, the command line, the VS Code extension, the GitHub Action and the MCP server share the same reader.
- MIT license.

## What it does not do

- It is not a step-by-step debugger. regex101 has one for PCRE2, and it runs several engines natively.
- It does not run Python, Java or the others. Small differences can remain. The known ones are in the [compatibility notes](../docs/COMPATIBILITY.md).
- Some slow patterns, such as `^(a|aa)+$`, are found but get no rewrite.
- Editing with English rules covers a part of the JavaScript syntax.
- 122 well-known patterns are in the tests. What each one finds is compared with its own engine (Python, PCRE2, Go, Java, .NET, Ruby, Rust, JavaScript). Your pattern may still read badly.

## Questions you will probably get

| Question | Facts |
| --- | --- |
| Why not ask an LLM? | The same pattern always gives the same answer, each part of the sentence points at its source characters, and the slow text is measured. The MCP server lets a model use it. |
| Why not regex101? | Use it for debugging and for running a specific engine. This one starts with a sentence and with a text that gets through by mistake. [Comparison page](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) |
| Was AI used to build it? | Yes, for code and text. Say how, in your words. |
| Can I use it offline? | The command line and the MCP server work offline once installed. |
| Where can I see the tests? | [test/famous.test.js](../test/famous.test.js) for the well-known patterns, [test/fixtures](../test/fixtures) for the rest. |

Post when you can stay for a few hours. Ask nobody for votes or comments. When somebody finds a bug, make it a test, fix it, and answer with the commit.
