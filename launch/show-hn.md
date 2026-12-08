# Show HN briefing

Use the [interactive reader](https://othmaneblial.github.io/Regex-For-Humans/#playground). The current Pages build passed its live checks. A visitor can paste a regex straight away without an account or download. In your own title, describe reading a JavaScript regex in plain English. Lead with the task and keep the name, version and grammar jargon optional.

Write the submission and every reply in your own words. Plan for a weekday US morning when you can spend several hours with the thread. Ask for no votes or comments in advance. If someone finds a bug, get a short public example, turn it into a test, and link to the fix after it reaches the live tool. [Show HN guidelines](https://news.ycombinator.com/showhn.html) · [HN guidelines](https://news.ycombinator.com/newsguidelines.html)

| Likely question | Facts to draw on |
| --- | --- |
| What can I try in ten seconds? | The reader opens with `/^\d+.\d{2}$/u` and `12x34`. The unescaped dot accepts the `x`. Select **Require a decimal point** to reject that input, then try `12.34`. |
| How does it compare with regex101? | regex101 has several native flavors, token explanations, diagrams, code export and a PCRE2 debugger. Our narrower path starts with an existing JavaScript pattern and lets you edit supported parts as executable English rules. [regex101](https://regex101.com/) |
| Why use this alongside an LLM? | The parser produces repeatable fragments with source positions. Tests run on the device in the native JavaScript engine. Use the actual match and capture results to check any generated suggestion. |
| Why not verbose mode or comments? | Both work well when supported and maintained. JavaScript has no native free-spacing `x` flag. Here, words compile to a native JavaScript regex and stay tied to their output fragments. [JavaScript flags](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions) |
| Is the English a DSL? | Yes. It is an optional, documented grammar for editing. Reading or testing an existing regex requires zero new commands or keywords in the browser. |
| Can I read `^\d{4}$` myself? | Many people can. Use `/\B(?=(\d{3})+(?!\d))/g` to show a more useful read. On a digit-only string it finds the empty positions for thousands separators. |
| What happens with backtracking? | Browser matching runs in a time-limited worker. Structural warnings can point to nested repetition. A copied regex runs with the receiving application's own resource limits. |
| Why does editing add `u`? | Reading and testing a JavaScript import preserve its flags. Editable rules compile in `u` or `v` mode. Dot can change from one UTF-16 code unit to one code point, and Unicode case folding can change results. The reader surfaces known differences. [Unicode mode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/unicode) |
| What does round-trip verification cover? | The Everyday set has 50 reading, 35 writing and 15 mismatch cases. 42 readings have an editable form checked against native match, capture and cursor observations. Eight are readable with inspected original-source spans and need manual care before editing. [The score and evidence](../docs/THOUSAND_STARS.md) |

Keep the limits on hand. Editing supports a subset of JavaScript. Python named capture imports use a documented subset and test in JavaScript. Foreign exports can refuse patterns with unsupported semantics. Finite tests leave other strings untested. Mismatch diagnosis can cover an anchored prefix or an observed boundary. The project still needs first-use feedback and independently exercised integrations in other repositories.
