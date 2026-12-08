# I tested my regex tool on 100 everyday tasks. It failed every first-pass reading.

I started with `/^\d{4}$/`. Four digits, from the start of the string to the end. My tool could write it from three English lines. When I pasted it back into the reader without flags, the tool asked me to add one.

The same gate rejected every reading in the initial Everyday 100 score. The corpus contains 50 patterns to read, 35 things to write, and 15 failed matches to investigate. The first score was 0/50, 2/35 and 4/15. Putting all three parts under the same test command showed how differently they failed. [The original fixtures](../../test/fixtures/everyday.json) · [The progress record](../../docs/THOUSAND_STARS.md)

## Why the flag mattered

The reverse translator and compiler started in Unicode mode. If an imported pattern already had `u` or `v`, the editable rules could generally work under the same mode. A bare JavaScript literal had no such guarantee. One up-front flag check stopped the whole translation, including patterns made entirely of digits and ASCII punctuation.

Dropping that check for every pattern would have introduced a subtler error. Try this in JavaScript:

```js
console.log(/^.$/.test("😀"));  // false
console.log(/^.$/u.test("😀")); // true
```

The character is encoded as two UTF-16 code units. Legacy dot consumes one code unit. Unicode dot consumes one code point. Flags also affect what counts as a valid escape and how case folding treats some letters. [JavaScript Unicode mode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/unicode)

## Keep the pattern you were given

Reading and editing became separate operations. The reader identifies fragments in the original source and tests that same source and flags. The editor offers deterministic rules when it can translate them. An edit that moves into Unicode matching can carry a warning.

That distinction made a simple pattern routine. `/^\d{4}$/` means the same thing on the examples regardless of whether the editor adds `u`. With `/^.$/`, the emoji is an example of a changed result and belongs in the warning. Someone copying a fix can then decide which semantics they need.

## Give different wins different scores

On 8 December 2026, the fixture score was 50/50 for reading, 35/35 for writing and 15/15 for failed matches. The writing score includes the tested input-anchor suggestion for a four-digit PIN. “Read” counts 42 patterns that round-trip against native match arrays, capture offsets and cursor behavior on fixed inputs and derived edge cases. Eight have reviewed fragment readings with original source offsets. Some of those eight still have no equivalent rule or require attention to the flags before editing.

The fastest way to apply this to another tool is to keep a dozen ordinary examples in their original form, flags and all. Add a reference run in the target engine before testing the rewrite. Put an emoji, a line break and one malformed near miss among the examples. The shortest regex in that set may reveal the hardest product assumption.

Run `npm run everyday` from the repository to see both the score and the remaining misses. [Scoring code](../../test/everyday.test.js)
