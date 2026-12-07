---
name: verify-regex
description: Check, explain, or revise a regular expression using Regex For Humans and examples from the requested regex engine. Use after writing or reviewing a regex where its exact matches or captures matter.
---

# Verify a regex

Keep the original pattern, flags and engine. Establish whether the job is a whole-input check, a search, a capture or a replacement. For JavaScript, the current Regex For Humans CLI can read the original and test a sample in one command. Use the installed CLI if it has `--regex`, or run from a source checkout:

```sh
node bin/regex-for-humans.js --regex '/^[A-Z]{2}-\d{4}$/' 'AB-2026'
node bin/regex-for-humans.js --regex '/^[A-Z]{2}-\d{4}$/' 'ab-2026'
```

A successful command means the test ran. Read its match result to see whether the input actually matched. Use `--json` for a scripted check. Pass patterns and inputs as data arguments without shell interpolation. Use synthetic samples if the source text is private.

Add a case that should match, a near miss, and the boundary most likely to go wrong. For a validator, try an extra prefix or suffix. For a capture, check the exact captured text. For a replacement, test the actual replacement string in the target engine. Run non-JavaScript examples in the requested engine and keep its syntax and flags.

Report what the pattern does in plain words and the actual result of the examples. If you change the pattern, show the behavior change and rerun the boundary cases. Finite tests leave other inputs untested. The tool can report structural risk and enforce its own test deadline. Deployed matching needs its own limits.

The npm preview `0.1.0-dev.13` accepts `--reverse -` for supported Unicode-flagged JavaScript literals. Use the current source checkout for the separate original-source reader and the `--regex` form. See the [CLI guide](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md).
