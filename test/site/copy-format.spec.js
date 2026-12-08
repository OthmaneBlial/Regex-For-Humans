import { expect, test } from "@playwright/test";

test("the reader copies original input and keeps the supported format after edits", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copiedText = text;
        },
      },
    });
  });
  const reader = page.getByRole("tab", { name: "Read regex" });
  const editor = page.getByRole("tab", { name: "Edit rules" });
  const field = page.getByRole("textbox", { name: "Paste a regex", exact: true });
  const copy = page.locator('[data-copy="pg-regex-text"]');
  async function expectCopy(expected) {
    await copy.click();
    await expect.poll(() => page.evaluate(() => window.copiedText)).toBe(expected);
  }

  await page.goto("/");
  for (const [pattern, updated] of [
    [String.raw`/^\d{2}$/`, String.raw`/^\d{4}$/u`],
    [String.raw`new RegExp("^\\d{2}$", "i")`, String.raw`new RegExp("^\\d{4}$", "iu")`],
    ['r"^[0-9]{2}$"', String.raw`r"\A[0-9]{4}\Z"`],
  ]) {
    await reader.click();
    await field.fill(pattern);
    await expectCopy(pattern);
    await editor.click();
    await page.locator("#pg-rules").fill("start\n4 digits\nend");
    await expectCopy(updated);
  }

  await reader.click();
  const named = String.raw`r"(?P<value>\d+)"`;
  await field.fill(named);
  await expectCopy(named);
  await editor.click();
  await expect(copy).toBeDisabled();
  await expect(page.locator("#pg-regex-copy-hint")).toBeVisible();
  await reader.click();
  await expectCopy(named);
});
