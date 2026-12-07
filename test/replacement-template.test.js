import assert from "node:assert/strict";
import test from "node:test";
import { compile, toRegExp } from "../index.js";
import { captureColumns } from "../web/extraction.js";
import { replacementPresets } from "../web/replacement-presets.js";
import { replacementTemplates } from "../web/replacement-template.js";

test("all five replacement presets produce their preview with the native engine", () => {
  for (const preset of replacementPresets) {
    const pattern = compile(preset.rules, { flags: "gmu" });
    const template = replacementTemplates(preset.template, captureColumns(pattern).named);
    assert.equal(
      preset.input.replace(toRegExp(pattern), template.javascript),
      preset.output,
      preset.label,
    );
  }
});

test("named parts preserve literal dollar signs and provide explicit dialect mappings", () => {
  const groups = [{ name: "part", index: 0 }];
  const template = replacementTemplates(String.raw`\${part}`, groups);
  assert.equal(template.javascript, "\\$$$<part>");
  assert.equal(template.python, "\\\\$\\g<part>");
  assert.equal(template.numbered, "\\$$$1");
  assert.equal(replacementTemplates("{part}0", groups).numbered, null);
  assert.throws(() => replacementTemplates("{other}", groups), /Unknown capture/u);
});
