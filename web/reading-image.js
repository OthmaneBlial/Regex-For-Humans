import { escapeControls } from "../src/display.js";
import { paintKeys, patternStretches } from "./paint.js";

const FIELDS = {
  1: "#5aa5ff",
  2: "#ffd21f",
  3: "#ff7557",
  4: "#43cf7c",
  5: "#ff93cb",
  6: "#2ccbdc",
  7: "#ffa53a",
  8: "#b09bff",
};
const CODE = "'Recursive Mono', ui-monospace, Menlo, Consolas, monospace";
const WORDS = "Recursive, ui-sans-serif, system-ui, sans-serif";

/** The reading as a picture: the regex in its color fields, the sentence, then each part.
 * @param {import('../index.d.ts').RegexExplanation} reading @param {boolean} dark @returns {Promise<Blob>}
 */
export async function readingImage(reading, dark) {
  await Promise.all([
    document.fonts.load(`600 40px ${CODE}`),
    document.fonts.load(`40px ${WORDS}`),
  ]);
  const colors = dark
    ? { page: "#15161a", ink: "#f3f4f6", soft: "#a9aeb9", band: "#1e2025", group: "#8d95a3" }
    : { page: "#ffffff", ink: "#101114", soft: "#545963", band: "#f2f3f5", group: "#ccd1d8" };
  const width = 1200;
  const edge = 56;
  const inner = width - 2 * edge;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not draw the reading image.");

  /** @param {string|undefined} key @returns {[string, string]} field and ink */
  const paint = (key) =>
    key === "a"
      ? [colors.ink, colors.page]
      : key === "s"
        ? [colors.group, "#101114"]
        : key && key in FIELDS
          ? [FIELDS[/** @type {keyof typeof FIELDS} */ (Number(key))], "#101114"]
          : [colors.band, colors.ink];
  /** @param {string} text @param {string} font @param {number} limit */
  const wrap = (text, font, limit) => {
    context.font = font;
    const lines = [""];
    for (const word of text.split(" ")) {
      const last = lines[lines.length - 1];
      const next = last ? `${last} ${word}` : word;
      if (last && context.measureText(next).width > limit) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    return lines;
  };

  const characters = patternStretches(reading).flatMap(({ text, color }) =>
    Array.from(escapeControls(text), (character) => ({ character, color })),
  );
  const size = Math.max(26, Math.min(76, inner / (characters.length * 0.6)));
  const step = size * 0.6;
  const perLine = Math.floor(inner / step);
  const bandLines = Math.ceil(characters.length / perLine);
  const row = bandLines === 1 ? Math.max(150, size * 2.2) : size * 1.7;
  const sentenceFont = `500 30px ${WORDS}`;
  const sentence = wrap(escapeControls(reading.summary), sentenceFont, inner);
  const partFont = `22px ${WORDS}`;
  const keys = paintKeys(reading);
  const parts = reading.fragments.map(({ source, meaning, depth }, index) => {
    const code = Array.from(escapeControls(source));
    return {
      key: keys[index],
      code: code.length > 26 ? [...code.slice(0, 25), "…"] : code,
      meaning: wrap(escapeControls(meaning), partFont, inner - 420),
      depth: Math.min(depth, 6),
    };
  });
  const top = 40 + bandLines * row;
  const rowsAt = top + 40 + sentence.length * 44 + 28;
  const heights = parts.map(({ meaning }) => Math.max(1, meaning.length) * 30 + 14);
  const height = Math.ceil(rowsAt + heights.reduce((sum, value) => sum + value, 0) + 84);
  if (height > 4000)
    throw new RangeError(
      "This reading is too long to save as one image. Copy the Markdown reading instead.",
    );
  canvas.width = width * 2;
  canvas.height = height * 2;
  context.scale(2, 2);
  context.fillStyle = colors.page;
  context.fillRect(0, 0, width, height);
  context.textBaseline = "middle";

  context.fillStyle = colors.band;
  context.fillRect(0, 40, width, bandLines * row);
  const whole = bandLines === 1;
  if (whole && characters[0]?.color === "a") {
    context.fillStyle = colors.ink;
    context.fillRect(0, 40, edge, row);
  }
  if (whole && characters.at(-1)?.color === "a") {
    context.fillStyle = colors.ink;
    context.fillRect(edge + characters.length * step, 40, width, row);
  }
  characters.forEach(({ character, color }, index) => {
    const x = edge + (index % perLine) * step;
    const y = 40 + Math.floor(index / perLine) * row;
    const [field, ink] = paint(color);
    context.fillStyle = field;
    context.fillRect(x, y, step + 0.5, row);
    context.fillStyle = ink;
    context.font = `600 ${size}px ${CODE}`;
    context.textAlign = "center";
    context.fillText(character, x + step / 2, y + row / 2);
  });

  context.textAlign = "left";
  context.fillStyle = colors.ink;
  context.font = sentenceFont;
  sentence.forEach((line, index) => {
    context.fillText(line, edge, top + 40 + index * 44 + 22);
  });
  let y = rowsAt;
  parts.forEach(({ key, code, meaning, depth }, index) => {
    const x = edge + depth * 16;
    const [field, ink] = paint(key);
    context.fillStyle = field;
    context.fillRect(x, y, code.length * 13.2 + 12, 32);
    context.fillStyle = ink;
    context.font = `600 22px ${CODE}`;
    context.textAlign = "center";
    code.forEach((character, place) => {
      context.fillText(character, x + 6 + place * 13.2 + 6.6, y + 17);
    });
    context.textAlign = "left";
    context.fillStyle = colors.ink;
    context.font = partFont;
    meaning.forEach((line, place) => {
      context.fillText(line, edge + 420, y + 17 + place * 30);
    });
    y += heights[index];
  });

  const foot = height - 44;
  for (const [x, wide, color] of /** @type {const} */ ([
    [0, 5, colors.ink],
    [5, 8, FIELDS[1]],
    [13, 4, FIELDS[2]],
    [17, 7, FIELDS[3]],
  ])) {
    context.fillStyle = color;
    context.fillRect(edge + x, foot - 12, wide, 24);
  }
  context.fillStyle = colors.soft;
  context.font = `18px ${WORDS}`;
  context.fillText("Regex For Humans", edge + 36, foot);
  context.textAlign = "right";
  context.fillText("othmaneblial.github.io/Regex-For-Humans", width - edge, foot);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("This browser could not save the reading image.")),
      "image/png",
    );
  });
}
