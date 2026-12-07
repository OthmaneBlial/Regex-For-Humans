export const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"]/gu,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch],
  );

const structuralEdges = new Set(["start", "end", "branch"]);

export function colorSegments(segments) {
  let cursor = 0;
  return segments.map((segment) => {
    if (segment.kind === "anchor" || segment.kind === "boundary") return "a";
    if (
      (segment.kind === "group" ||
        segment.kind === "alternation" ||
        segment.kind === "assertion") &&
      structuralEdges.has(segment.edge)
    ) {
      return "s";
    }
    const color = String((cursor % 8) + 1);
    cursor += 1;
    return color;
  });
}

export function renderColoredRegex(compiled) {
  const colors = colorSegments(compiled.segments);
  const body = compiled.segments
    .map((segment, index) =>
      segment.source ? `<span data-c="${colors[index]}">${escapeHtml(segment.source)}</span>` : "",
    )
    .join("");
  return `<span class="slash">/</span>${body}<span class="slash">/${escapeHtml(compiled.flags)}</span>`;
}
