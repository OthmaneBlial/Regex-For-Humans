# Product

<!-- impeccable:product-schema 1 -->

Facts marked *(inferred)* come from the owner's written brief in chat (20 November 2026) and the repository, not from a separate interview.

## Platform

web

## Users

Developers who meet a regex they cannot read: in a review, in old code, in an answer from a coding agent, in a config file. They write JavaScript, TypeScript, Python, PHP, Go, Java, C#, Ruby or Rust. They want to know what it says, whether it is right, and whether it can hang. They find the project through a search, GitHub, npm or a coworker's link.

## Product Purpose

Regex For Humans reads a regex written for any of eight engines and says it in one sentence, shows what it matches, names the classic mistakes and finds a text that makes it hang. It also compiles short English rules into a regex. Success is a visitor who understands their own pattern in seconds, then installs it where they meet the next one.

## Positioning

A parser and fixed rules, not a language model: the same regex always gives the same reading. It runs locally (library, command line, MCP server, editor, browser) with no service, no telemetry and no dependency. When tests run on another engine than the one the pattern was written for, it says so.

## Operating Context

Used on the site, in the workshop at `/workshop/`, in a terminal (`npx regex-for-humans`), in VS Code, in a coding agent (`--mcp`) and in pull requests. The homepage and README are where people decide whether to try it.

## Capabilities and Constraints

- Library `read()`, `compile()`, `toRegExp()`, `explain()`, `regexToRules()`, `analyze()`, `exportRegex()`, `toSVG()`; The command line reads a regex in one command. The workshop includes recipe search, mismatch checks, verified pattern review, sharing, captures, replacement and four interface languages.
- Reverse translation accepts common JavaScript patterns as pasted. Editable rules use Unicode mode and flag possible differences from legacy matching.
- The [recipe catalog](docs/RECIPES.md) includes shape checks and range-checked versions for IPv4, 24-hour time and calendar dates. The IPv4 shape accepts `999.999.999.999`.
- See [npm versions](https://www.npmjs.com/package/regex-for-humans?activeTab=versions) for the published package. GitHub Pages site is published from the `OthmaneBlial.github.io` repository under `Regex-For-Humans/`.

## Brand Commitments

- Name: Regex For Humans.
- Rejected directions: a transit/metro map metaphor, a cream-paper look *(owner feedback, 20 November 2026)*.
- The owner wants visitors to be dazzled and to understand the product at once, with SVGs that explain how it works *(inferred)*.

## Evidence on Hand

Real compiler output for every recipe, workshop screenshots and a verified npm preview. The [goal tracker](docs/THOUSAND_STARS.md) records download and repository baselines, plus the Everyday 100 results. First-use sessions with outside developers are pending.

## Product Principles

1. Show the translation, do not describe it: every claim on a page is a real rule and its real compiled regex.
2. Both directions matter equally: writing a regex and reading one.
3. Honest limits: say what a pattern does not check.
4. Local and deterministic: no AI claims, no network.
