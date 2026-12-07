import { escapeControls } from "../src/display.js";

/** @param {string} value @param {number} width @param {boolean} code */
function wrap(value, width, code) {
  const lines = [];
  let line = "";
  for (const word of code ? Array.from(value) : value.split(/\s+/u)) {
    const joiner = line && !code ? " " : "";
    if (line && line.length + joiner.length + word.length > width) {
      lines.push(line);
      line = word;
    } else line += joiner + word;
  }
  if (line) lines.push(line);
  return lines;
}

/** @param {import('../index.d.ts').RegexExplanation} reading @param {boolean} dark @returns {Promise<Blob>} */
export async function readingImage(reading, dark) {
  await document.fonts.ready;
  const width = 960;
  const padding = 44;
  const bodyWidth = width - padding * 2;
  const leftWidth = 270;
  const pattern = wrap(escapeControls(`/${reading.source}/${reading.flags}`), 56, true);
  const summary = wrap(escapeControls(reading.summary), 79, false);
  const rows = reading.fragments.map(({ source, meaning }) => ({
    fragment: wrap(escapeControls(source), 23, true),
    meaning: wrap(escapeControls(meaning), 63, false),
  }));
  const heights = rows.map((row) => Math.max(row.fragment.length, row.meaning.length, 1) * 24 + 18);
  const height =
    145 + pattern.length * 38 + summary.length * 28 + heights.reduce((sum, size) => sum + size, 0);
  if (height > 4000)
    throw new RangeError(
      "This reading is too long to save as one image. Copy the Markdown reading instead.",
    );
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not draw the reading image.");
  const colors = dark
    ? {
        background: "#0c0e16",
        ink: "#eef0f6",
        note: "#b0b6c6",
        line: "#323748",
        fragments: ["#7db5ff", "#ffb26b", "#7fe3a9", "#ff93b8", "#c8a6ff"],
      }
    : {
        background: "#ffffff",
        ink: "#0c0e16",
        note: "#444b5f",
        line: "#d6dae6",
        fragments: ["#1a56bd", "#924600", "#0b693e", "#aa2059", "#652ec4"],
      };
  context.scale(2, 2);
  context.fillStyle = colors.background;
  context.fillRect(0, 0, width, height);
  context.textBaseline = "top";
  let y = padding;
  const draw = (
    /** @type {string[]} */ lines,
    /** @type {number} */ x,
    /** @type {number} */ step,
    /** @type {number} */ max,
  ) => {
    lines.forEach((line, index) => {
      context.fillText(line, x, y + index * step, max);
    });
  };
  context.fillStyle = colors.ink;
  context.font = "650 30px 'JetBrains Mono', monospace";
  draw(pattern, padding, 38, bodyWidth);
  y += pattern.length * 38 + 12;
  context.font = "18px Inter, sans-serif";
  draw(summary, padding, 28, bodyWidth);
  y += summary.length * 28 + 10;
  rows.forEach((row, index) => {
    context.fillStyle = colors.line;
    context.fillRect(padding, y, bodyWidth, 1);
    y += 9;
    context.fillStyle = colors.fragments[index % colors.fragments.length];
    context.font = "600 17px 'JetBrains Mono', monospace";
    draw(row.fragment, padding, 24, leftWidth - 16);
    context.fillStyle = colors.ink;
    context.font = "17px Inter, sans-serif";
    draw(row.meaning, padding + leftWidth, 24, bodyWidth - leftWidth);
    y += heights[index] - 9;
  });
  context.fillStyle = colors.note;
  context.font = "14px Inter, sans-serif";
  context.textAlign = "right";
  context.fillText("Regex For Humans", width - padding, height - 33);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("This browser could not save the reading image.")),
      "image/png",
    );
  });
}
