import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const svg = await readFile(new URL("../site/assets/social-card.svg", import.meta.url), "utf8");
const browser = await chromium.launch({ channel: process.env.CI ? "chromium" : "chrome" });

try {
  await mkdir(new URL("../launch/", import.meta.url), { recursive: true });
  for (const [file, width, height] of [
    ["site/assets/social-card.png", 1200, 630],
    ["launch/github-social-preview.png", 1280, 640],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      colorScheme: "dark",
      deviceScaleFactor: 1,
    });
    await page.setContent(
      `<style>html,body{margin:0;background:#0a0b10;overflow:hidden}svg{display:block;width:${width}px;height:${height}px}</style>${svg}`,
    );
    const card = page.locator("svg");
    const bounds = await card.boundingBox();
    if (bounds?.width !== width || bounds.height !== height) {
      throw new Error(`The social card must render at exactly ${width} × ${height} pixels.`);
    }
    await writeFile(new URL(`../${file}`, import.meta.url), await card.screenshot());
    await page.close();
    process.stdout.write(`Built ${file} at ${width} × ${height}.\n`);
  }
} finally {
  await browser.close();
}
