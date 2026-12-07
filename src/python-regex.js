import { LIMITS } from "./limits.js";

// This importer covers default Unicode Python patterns containing a named group.
// Flag scopes, word boundaries and references need a fuller Python parser.
const names = /^\(\?P<([A-Za-z_][A-Za-z0-9_]*)>/u;
const escapes = new Map([
  ["d", "\\p{Decimal_Number}"],
  ["D", "\\P{Decimal_Number}"],
  ["A", "^"],
  ["Z", "$"],
  ["z", "$"],
  ["a", "\\x07"],
]);

/** @param {string} source @returns {RegExp|null} */
export function importPythonNamedRegex(source) {
  const unsupported = () =>
    new Error("This Python pattern uses syntax outside the named-capture import.");
  let converted = "";
  let inClass = false;
  const named = new Set();
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (character === "\\") {
      const escaped = source[++index];
      if (!escaped || (/[A-Za-z0-9]/u.test(escaped) && !"dDAZzanrtvfxu".includes(escaped)))
        throw unsupported();
      if (escaped === "u" && source[index + 1] === "{") throw unsupported();
      if (inClass && /[AZz]/u.test(escaped)) throw unsupported();
      converted += escapes.get(escaped) ?? `\\${escaped}`;
    } else if (character === "[" && !inClass) {
      if (source[index + 1] === "]" || source.startsWith("[^]", index)) throw unsupported();
      inClass = true;
      converted += character;
    } else if (character === "]" && inClass) {
      inClass = false;
      converted += character;
    } else if (!inClass && character === "(" && source[index + 1] === "?") {
      const name = names.exec(source.slice(index));
      if (name) {
        if (named.has(name[1])) throw unsupported();
        named.add(name[1]);
        converted += `(?<${name[1]}>`;
        index += name[0].length - 1;
      } else {
        if (!/^[=:!]/u.test(source[index + 2] ?? "")) throw unsupported();
        converted += character;
      }
    } else if (!inClass && character === ".") converted += "[^\\n]";
    else if (!inClass && character === "$") converted += "(?=\\n?$)";
    else converted += character;
  }
  if (!named.size) return null;
  if (converted.length > LIMITS.sourceLength) throw unsupported();
  try {
    return new RegExp(converted, "u");
  } catch {
    throw unsupported();
  }
}
