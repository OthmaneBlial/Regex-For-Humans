self.onmessage = ({ data: { source, flags, sample, probe } }) => {
  const expression = new RegExp(source, flags);
  const firstMatch = expression.exec(sample);
  const otherMatches = [];
  if (firstMatch && expression.global) {
    for (let match = firstMatch, count = 0; match && count < 50; count++) {
      if (match !== firstMatch && match[0].length > 0) {
        otherMatches.push([match.index, match.index + match[0].length]);
      }
      if (match[0] === "") {
        const point = sample.codePointAt(expression.lastIndex);
        expression.lastIndex +=
          (expression.unicode || expression.unicodeSets) && point > 0xffff ? 2 : 1;
      }
      match = expression.exec(sample);
    }
  }

  let done = 0;
  let found = null;
  if (probe) {
    const run = (cut) => new RegExp(probe.parts.slice(0, cut).join(""), probe.flags).exec(sample);
    let reached = probe.cuts.length - 1;
    found = run(probe.cuts[reached]);
    if (probe.anchored) {
      while (!found && reached > 1) found = run(probe.cuts[--reached]);
    }
    done = probe.cuts[reached];
  }
  self.postMessage({
    firstMatch: firstMatch && [firstMatch[0], firstMatch.index, firstMatch.groups],
    otherMatches,
    done,
    found: found && [found[0], found.indices],
  });
};
