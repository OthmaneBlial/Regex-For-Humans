import { findCalls } from "../src/unwrap.js";
import { javascriptFile, regexLiterals, SOURCE_LIMIT } from "./javascript-regex.js";

const FLAVORS = {
  py: "python",
  pyi: "python",
  php: "php",
  go: "go",
  java: "java",
  cs: "csharp",
  rb: "ruby",
  rs: "rust",
};

/** The regex engine a source file uses, from its name. */
export function flavorOf(path) {
  if (javascriptFile(path)) return "javascript";
  const extension = /\.(\w+)$/u.exec(path)?.[1] ?? "";
  return Object.hasOwn(FLAVORS, extension) ? FLAVORS[extension] : undefined;
}

/** Every regex written in a source file. `code` can be read on its own; start and end mark the pattern. */
export function regexesIn(path, text) {
  const flavor = flavorOf(path);
  if (!flavor || text.length > SOURCE_LIMIT) return [];
  if (flavor === "javascript")
    return regexLiterals(path, text).map(({ literal, ...place }) => ({
      ...place,
      code: literal,
      flavor,
    }));
  let line = 1;
  let counted = 0;
  return findCalls(text, flavor)
    .sort((left, right) => left.start - right.start)
    .map((found) => {
      line += text.slice(counted, found.start).split("\n").length - 1;
      counted = found.start;
      return { ...found, line, flavor };
    });
}
