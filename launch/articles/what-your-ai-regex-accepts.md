# What your AI-written regex actually accepts

Suppose you ask for a regex that checks a decimal price. You get `/^\d+.\d{2}$/`. A few familiar prices pass. The first useful test is `12x34`, which also passes.

The dot in the middle consumes almost any character. Escape it as `\.` to require a literal period. You can learn more from this one wrong character than from ten successful prices. Both patterns in this article are hand-written teaching examples, so they say nothing about how often a model makes a given mistake.

## Change one assumption per input

| Intended format | Pattern | Try | Actual result |
| --- | --- | --- | --- |
| Decimal with a point | `/^\d+.\d{2}$/` | `12x34` | Match |
| Date written as year-month-day | `/^\d{4}-\d{2}-\d{2}$/` | `2026-99-42` | Match |
| Entire identifier containing four digits | `/^\d{4}$/m` | `"abc\n1234\nxyz"` | Match inside the text |
| ASCII identifier written as letters, digits or underscores | `/^\w+$/` | `café` | No match |

Each example isolates a different requirement. The date pattern describes a shape. If you also need a real calendar date, parse the numeric fields and check them against the calendar, including the leap-year rule. In multiline mode, JavaScript treats the anchors as line boundaries too. For identifiers that allow letters with accents, define how the application handles Unicode letters, marks and normalization before changing the pattern. [Input boundaries](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Input_boundary_assertion) · [Character classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions/Character_classes)

## Test the code path, including the second call

```js
const pin = /^\d{4}$/g;
console.log(pin.test("1234")); // true
console.log(pin.test("1234")); // false
```

Global regular expressions carry a cursor in `lastIndex`. After the first match, the second test starts at index four. A validator that uses the same object for separate inputs normally wants a pattern without `g` or `y`. [JavaScript lastIndex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/lastIndex)

For a new pattern, keep the target engine, flags and caller with the test. Write one input you want to pass, one you expect to reject, and a boundary that isolates the weakest assumption. With an extraction, compare the exact captured fields. With a replacement, compare the whole resulting string.

The [reader](https://othmaneblial.github.io/Regex-For-Humans/#playground) makes the decimal example visible. Put `12x34` next to the unescaped dot, make the edit, and rerun both examples. Save the two inputs beside the code when you copy the fix.
