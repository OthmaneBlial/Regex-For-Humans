# How to prove two regexes mean the same thing, and when you can't

Someone changes `/^(?:a|ab)$/` to `/^(?:ab|a)$/`. Both validators accept exactly `a` and `ab`. Remove the end anchor and test a different question: what does each pattern extract from `ab`? One returns `a` and the other returns `ab`. Comparing the accepted strings is useful only after choosing the right observable.

```js
console.log(/^(?:a|ab)$/.test("ab"));   // true
console.log(/^(?:ab|a)$/.test("ab"));   // true
console.log(/a|ab/.exec("ab")[0]);      // a
console.log(/ab|a/.exec("ab")[0]);      // ab
```

## When you can prove language equality

For two classical regular expressions, convert each into a finite automaton. In the product of those two automata, mark a pair as accepting when exactly one side accepts. Search from the initial pair. Reaching an accepting pair gives you a counterexample, and a breadth-first search produces a shortest one under the chosen alphabet. If every reachable pair agrees, the two expressions accept the same strings. An implementation for Unicode can partition the code points into ranges whose transitions agree rather than expanding every character.

This proof works for a particular interpretation of the syntax, alphabet and anchors. It proves language equality. If a replacement uses capture groups, language equality leaves the actual replacement output unanswered. JavaScript backreferences can also express languages outside the regular class. An expression like `/^([ab]+)\1$/` asks the engine to remember an arbitrary captured string. [Finite automata and practical regex engines](https://swtch.com/~rsc/regexp/regexp1.html)

## What you can still check

Freeze the target engine and flags. Write down what the caller observes. For a validator, start with the boolean result. For extraction, compare the whole match, its index, every capture, named groups and indices where enabled. For repeated searches, also compare the cursor after each call. Consider resetting it between independent inputs.

```js
import assert from "node:assert/strict";

const patterns = [/(?<id>[0-9]+)/dg, /(?<id>\d+)/dg];
for (const text of ["", "id=12 id=4", "٢٠٢٦", "😀12"]) {
  const [a, b] = patterns.map(pattern => new RegExp(pattern));
  for (let step = 0; step < 3; step++) {
    assert.deepEqual(a.exec(text), b.exec(text));
    assert.equal(a.lastIndex, b.lastIndex);
  }
}
```

The binding constraint is often a tiny witness: an empty alternative, a missing capture, an astral character, a line separator, or a call starting with a nonzero cursor. Put those examples in the test. When exact equality is outside the proof you can do, report the observations you checked and keep the first failing witness in the suite.

The Regex For Humans corpus uses this approach for editable round trips. It includes original flags, capture values and several starting positions. Finite coverage makes regressions easier to catch and explain. Only a separate proof with a stated model would establish equivalence for every possible input. [Corpus and observations](../../test/everyday.test.js)
