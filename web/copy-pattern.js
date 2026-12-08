import { exportRegex } from "../index.js";

/** @param {{source: string, flags: string}} compiled @param {string} rules @param {string} form */
export function copyPatternInForm({ source, flags }, rules, form) {
  if (form === "constructor")
    return `new RegExp(${JSON.stringify(source)}, ${JSON.stringify(flags)})`;
  if (!form.startsWith("python")) return `/${source}/${flags}`;

  try {
    const output = exportRegex(rules, { target: "python", flags });
    // A standalone pattern would hide the export's capture-name mapping.
    if (output.captures.length === 0)
      return /^regex = re\.compile\((.*)\)$/m.exec(output.code)?.[1];
  } catch {
    // The export panel explains the unsupported construct.
  }
}
