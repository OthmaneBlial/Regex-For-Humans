import { parse } from "../src/parser.js";

const MAX_LENGTH = 72;
const representative = {
  "\\d": "9",
  "\\s": " ",
  "[a-z]": "z",
  "[A-Z]": "Z",
  "[0-9A-Fa-f]": "F",
};

/** @param {import("../src/ast.js").RuleNode[]} nodes */
function seed(nodes) {
  let text = "";
  for (const node of nodes) {
    if (node.kind === "anchor" || node.kind === "boundary" || node.kind === "assertion") continue;
    const repetition = node.repetition;
    const count =
      repetition?.kind === "zeroOrMore"
        ? 0
        : repetition && "min" in repetition
          ? repetition.min
          : 1;
    if (count === 0) continue;
    /** @type {string|null} */
    let unit = "A";
    if (node.kind === "group") unit = seed(node.nodes);
    if (node.kind === "alternation") unit = seed(node.branches[0]);
    if (node.kind === "atom" && !node.negative) {
      switch (node.atomType) {
        case "literal":
          unit = node.value;
          break;
        case "shorthand":
          unit = representative[/** @type {keyof typeof representative} */ (node.value)] ?? "A";
          break;
        case "charSet":
          unit = node.value[0] ?? "A";
          break;
        case "characterClass": {
          const member = node.members[0];
          if (member?.kind === "literal") unit = member.value;
          if (member?.kind === "range") unit = member.to;
          break;
        }
      }
    }
    if (unit === null || text.length + unit.length * count > MAX_LENGTH) return null;
    text += unit.repeat(count);
  }
  return text;
}

/** These are proposals; display only after classifying them in the native matching worker.
 * @param {string} rules @param {import("./worker-protocol.d.ts").TestCase[]} cases
 * @returns {import("./worker-protocol.d.ts").TestCase[]}
 */
export function reviewExamples(rules, cases) {
  const shape = seed(parse(rules).nodes);
  const preferred = [
    ...new Set([shape, ...cases.filter((sample) => sample.expected).map((sample) => sample.text)]),
  ]
    .filter((text) => typeof text === "string" && text.length <= MAX_LENGTH)
    .slice(0, 4);
  const samples = new Set([""]);
  for (const text of preferred) {
    if (!text) continue;
    for (const input of [
      text.replaceAll(".", "-"),
      text,
      `!${text}!`,
      `${text}\n`,
      text.replace(/[0-9]/gu, "0"),
      text.slice(0, -1),
    ])
      samples.add(input);
  }
  return [...samples].map((text, id) => ({ id, text, expected: true }));
}
