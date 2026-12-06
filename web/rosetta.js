// Rosetta colors: one hue per consuming rule, shared by the regex fragment, its rule and its trace row.
// The homepage playground uses the same keys, so a recipe looks the same in both places.

const STRUCTURE = new Set(["group", "alternation", "assertion"]);

/**
 * Color key per segment: "a" for anchors and boundaries, "s" for brackets and separators,
 * and "1"–"8" in turn for every rule that consumes text.
 * @param {readonly {kind: string}[]} segments
 * @returns {string[]}
 */
export function colorKeys(segments) {
  let next = 0;
  return segments.map((segment) => {
    if (segment.kind === "anchor" || segment.kind === "boundary") return "a";
    if (STRUCTURE.has(segment.kind)) return "s";
    next += 1;
    return String(((next - 1) % 8) + 1);
  });
}
