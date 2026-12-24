import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("worked and original regex readings download as bounded PNG files", async ({
  page,
}, testInfo) => {
  await page.goto("/?example=hex-color&tool=rules&tool=review");
  await expect(page.locator("#regex-output")).toContainText("0-9A-Fa-f");
  await page
    .getByRole("combobox", { name: "Theme", exact: true })
    .selectOption(testInfo.project.name === "mobile" ? "dark" : "light");
  for (const [panel, name] of [
    ["pattern-review", "compiled"],
    ["reader", "original"],
  ]) {
    if (name === "original") {
      await page.locator("#workspace-input").fill(String.raw`/^\141$/`);
      await expect(page.locator(".sentence")).toHaveText('The whole text must be "a".');
      await page.locator("#reader").getByText("Part by part", { exact: true }).click();
    }
    const ready = page.waitForEvent("download");
    await page.locator(`#${panel}`).getByRole("button", { name: "Download reading image" }).click();
    const download = await ready;
    expect(download.suggestedFilename()).toBe("regex-reading.png");
    const destination = testInfo.outputPath(`${name}-reading.png`);
    await download.saveAs(destination);
    const bytes = await readFile(destination);
    expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(bytes.readUInt32BE(16)).toBe(2400);
    expect(bytes.readUInt32BE(20)).toBeGreaterThan(300);
    expect(bytes.readUInt32BE(20)).toBeLessThanOrEqual(8000);
  }
});
