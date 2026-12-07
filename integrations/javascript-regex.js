import ts from "typescript";
import { analyze, explain, regexToRules } from "../index.js";
import { parseRegexLiteral, REGEX_LITERAL_INPUT_LIMIT } from "../src/regex-literal.js";

export const SOURCE_LIMIT = 256 * 1024;

export function javascriptFile(path) {
  return /\.(?:[cm]?js|jsx|[cm]?ts|tsx)$/u.test(path);
}

export function regexLiterals(path, text) {
  if (!javascriptFile(path) || text.length > SOURCE_LIMIT || !text.includes("/")) return [];
  let file;
  try {
    file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  } catch (error) {
    if (error instanceof RangeError) return [];
    throw error;
  }
  if (file.parseDiagnostics.length) return [];
  const results = [];
  const pending = [file];
  while (pending.length) {
    const node = pending.pop();
    if (ts.isRegularExpressionLiteral(node)) {
      const start = node.getStart(file);
      if (node.end - start <= REGEX_LITERAL_INPUT_LIMIT) {
        results.push({
          start,
          end: node.end,
          line: file.getLineAndCharacterOfPosition(start).line + 1,
          literal: text.slice(start, node.end),
        });
      }
    } else {
      ts.forEachChild(node, (child) => {
        pending.push(child);
      });
    }
  }
  return results.sort((left, right) => left.start - right.start);
}

export function inspectLiteral(literal) {
  let regex;
  try {
    regex = parseRegexLiteral(literal);
  } catch {
    return undefined;
  }
  const reading = explain(regex);
  let editable;
  try {
    editable = regexToRules(regex);
  } catch (error) {
    if (error.name !== "CompileError") throw error;
  }
  const findings = editable ? analyze(editable.rules, { flags: editable.flags }).warnings : [];
  return { regex, reading, editable, findings };
}
