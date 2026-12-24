import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (/** @type {string} */ file) => fileURLToPath(new URL(file, import.meta.url));

/** How to start each engine. */
export const ENGINES = {
  python: ["python3", here("engine.py")],
  php: ["python3", here("pcre.py")],
  java: ["java", here("Engine.java")],
  go: ["go", "run", here("engine.go")],
  csharp: ["dotnet", "run", here("engine.cs")],
  ruby: ["ruby", here("engine.rb")],
  rust: ["cargo", "run", "--quiet", "--manifest-path", here("rust/Cargo.toml")],
};

/** Run patterns in the engine they were written for.
 * @param {keyof typeof ENGINES} flavor @param {{pattern: string, options: string, text: string}[]} cases
 * @returns {({groups: (string|null)[]|null}|{error: string})[]}
 */
export function runEngine(flavor, cases) {
  const encode = (/** @type {string} */ text) => Buffer.from(text).toString("base64");
  const decode = (/** @type {string} */ text) => Buffer.from(text, "base64").toString();
  const [command, ...args] = ENGINES[flavor];
  const result = spawnSync(command, args, {
    input: cases
      .map(({ pattern, options, text }) => `${encode(pattern)}\t${options}\t${encode(text)}\n`)
      .join(""),
    encoding: "utf8",
    maxBuffer: 1 << 26,
    env: { ...process.env, CARGO_TARGET_DIR: join(tmpdir(), "regex-for-humans-engine") },
  });
  if (result.error || result.status !== 0)
    throw new Error(`${flavor}: ${result.error?.message ?? result.stderr}`);
  return result.stdout
    .trimEnd()
    .split("\n")
    .slice(-cases.length) // dotnet may print build messages first
    .map((line) => {
      if (line.startsWith("!")) return { error: decode(line.slice(1)) };
      if (line === "-") return { groups: null };
      return { groups: line.split(",").map((group) => (group === "~" ? null : decode(group))) };
    });
}
