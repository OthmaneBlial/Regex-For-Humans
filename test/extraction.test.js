import assert from "node:assert/strict";
import test from "node:test";
import { compile } from "../index.js";
import { captureColumns, extractionCSV } from "../web/extraction.js";

test("export uses native capture indices even when unnamed groups precede named groups", () => {
  const pattern = compile('capture {\n"A"\n}\ncapture "value" {\ndigits\n}');
  assert.deepEqual(captureColumns(pattern), { count: 2, named: [{ name: "value", index: 1 }] });
});

test("CSV preserves quotes and lines while neutralizing formulas", () => {
  assert.equal(
    extractionCSV(
      ["field", "kind"],
      [
        ['a,"b"\nc', null],
        [" =SUM(1,2)", "-1"],
        ["\ttext", "@anything"],
      ],
    ),
    `"field","kind"\r\n"a,""b""\nc",""\r\n"' =SUM(1,2)","'-1"\r\n"'\ttext","'@anything"`,
  );
});
