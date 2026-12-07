/** @param {string} template @param {Array<{name: string, index: number}>} groups */
export function replacementTemplates(template, groups) {
  const captures = new Map(groups.map(({ name, index }) => [name, index + 1]));
  let javascript = "";
  let python = "";
  /** @type {string|null} */
  let numbered = "";
  let cursor = 0;
  for (const match of template.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/gu)) {
    const [placeholder, name] = match;
    const index = captures.get(name);
    if (!index) throw new RangeError(`Unknown capture ${placeholder}.`);
    const prefix = template.slice(cursor, match.index);
    cursor = match.index + placeholder.length;
    javascript += `${prefix.replaceAll("$", "$$$$")}$<${name}>`;
    python += `${prefix.replaceAll("\\", "\\\\")}\\g<${name}>`;
    if (numbered !== null) {
      numbered =
        index > 99 || /[0-9]/u.test(template[cursor] ?? "")
          ? null
          : `${numbered}${prefix.replaceAll("$", "$$$$")}$${index}`;
    }
  }
  const suffix = template.slice(cursor);
  return {
    javascript: javascript + suffix.replaceAll("$", "$$$$"),
    python: python + suffix.replaceAll("\\", "\\\\"),
    numbered: numbered === null ? null : numbered + suffix.replaceAll("$", "$$$$"),
  };
}
