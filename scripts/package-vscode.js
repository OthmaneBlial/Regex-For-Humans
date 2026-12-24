import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = join(root, "editors", "vscode");
const manifest = JSON.parse(readFileSync(join(source, "package.json"), "utf8"));
const out = resolve(
  process.argv[2] ?? join(root, "artifacts", `${manifest.name}-${manifest.version}.vsix`),
);
if (existsSync(out)) throw new Error(`Choose a new VSIX path. ${out} already exists.`);
const ts = join(root, "integrations", "node_modules", "typescript");
if (!existsSync(ts)) throw new Error("Run npm --prefix integrations ci --ignore-scripts first.");
mkdirSync(dirname(out), { recursive: true });
const stage = mkdtempSync(join(tmpdir(), "regex-vscode-package-"));

function run(name, args, cwd) {
  const child = spawnSync(name, args, { cwd, stdio: "inherit" });
  if (child.error) throw child.error;
  if (child.status !== 0) throw new Error(`${name} exited with ${child.status}.`);
}

try {
  for (const file of ["package.json", "README.md", "icon.png"])
    copyFileSync(join(source, file), join(stage, file));
  copyFileSync(join(root, "LICENSE"), join(stage, "LICENSE"));
  copyFileSync(join(ts, "LICENSE.txt"), join(stage, "TypeScript-LICENSE.txt"));
  copyFileSync(
    join(ts, "ThirdPartyNoticeText.txt"),
    join(stage, "TypeScript-ThirdPartyNotice.txt"),
  );
  for (const [entry, output] of [
    [join(source, "extension.cjs"), "extension.cjs"],
    [join(root, "bin", "race-worker.js"), "race-worker.cjs"],
  ])
    run(
      "npm",
      [
        "exec",
        "--yes",
        "--package=esbuild@0.28.2",
        "--",
        "esbuild",
        entry,
        "--bundle",
        "--minify",
        "--platform=node",
        "--format=cjs",
        "--target=node22",
        "--external:vscode",
        `--outfile=${join(stage, output)}`,
      ],
      root,
    );
  run(
    "npm",
    [
      "exec",
      "--yes",
      "--package=@vscode/vsce@4.1.1",
      "--",
      "vsce",
      "package",
      "--no-dependencies",
      "--out",
      out,
    ],
    stage,
  );
} finally {
  // The staging directory holds only copies and the generated extension bundle.
  rmSync(stage, { recursive: true, force: true });
}
