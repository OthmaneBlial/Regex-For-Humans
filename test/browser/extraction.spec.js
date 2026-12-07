import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("extraction copies exact named fields and states the match limit", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/?example=log-fields");
  await expect(page.locator("#regex-output")).toContainText("code");
  await page.getByRole("link", { name: "Extract", exact: true }).click();
  const tool = page.locator("#extract-text");
  const input = tool.getByRole("textbox", { name: "Text to extract from" });
  await input.fill("INFO code=200\nnoise\nWARN code=404");
  await tool.getByRole("button", { name: "Extract matches" }).click();
  await expect(tool.getByRole("columnheader")).toHaveText(["level", "code"]);
  await expect(tool.getByRole("cell")).toHaveText(["INFO", "200", "WARN", "404"]);
  await tool.getByRole("button", { name: "Copy as CSV" }).click();
  await expect(tool.getByRole("status")).toHaveText("Copied ✓");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    '"level","code"\r\n"INFO","200"\r\n"WARN","404"',
  );
  await tool.getByRole("button", { name: "Copy as JSON" }).click();
  await expect
    .poll(async () => JSON.parse(await page.evaluate(() => navigator.clipboard.readText())))
    .toEqual([
      { level: "INFO", code: "200" },
      { level: "WARN", code: "404" },
    ]);
  expect((await new AxeBuilder({ page }).include("#extract-text").analyze()).violations).toEqual(
    [],
  );
  await input.fill("INFO code=200\n".repeat(101));
  await tool.getByRole("button", { name: "Extract matches" }).click();
  await expect(tool.getByRole("status")).toContainText("first 100 matches");
  await expect(tool.locator("tbody tr")).toHaveCount(100);
  await input.fill("x".repeat(2049));
  await tool.getByRole("button", { name: "Extract matches" }).click();
  await expect(tool.getByRole("status")).toContainText("exceeds 2,048");
  await expect(tool.getByRole("button", { name: "Copy as CSV" })).toBeDisabled();
});
