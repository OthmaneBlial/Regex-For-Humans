import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("find and replace previews named fields and copies the selected format", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/?tool=rules&tool=tests");
  await page.locator("#replace-text > summary").click();
  const tool = page.locator("#replace-text");
  await tool
    .getByRole("combobox", { name: "Start from a replacement" })
    .selectOption({ label: "Swap first and last names" });
  await expect(tool.locator("#replace-before")).toHaveText("Ada Lovelace\nGrace Hopper");
  await expect(tool.locator("#replace-after")).toHaveText("Lovelace, Ada\nHopper, Grace");
  await expect(tool.locator("#replace-after mark")).toHaveText("Lovelace, Ada\nHopper, Grace");
  await expect(tool.locator("#replacement-code")).toHaveText("$<last>, $<first>");
  await tool.getByRole("combobox", { name: "Replacement format" }).selectOption("python");
  await tool.getByRole("button", { name: "Copy replacement" }).click();
  await expect(tool.getByRole("status")).toHaveText("Copied ✓");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    String.raw`\g<last>, \g<first>`,
  );
  await tool.getByRole("combobox", { name: "Replacement format" }).selectOption("numbered");
  await expect(tool.locator("#replacement-code")).toHaveText("$2, $1");
  await expect(tool.locator("#replace-pattern")).toContainText("/gmu");
  await tool.getByRole("checkbox", { name: "Replace all matches" }).uncheck();
  await expect(tool.locator("#replace-copy-result")).toBeDisabled();
  await tool.getByRole("button", { name: "Preview replacement" }).click();
  await expect(tool.locator("#replace-after")).toHaveText("Lovelace, Ada\nGrace Hopper");
  expect((await new AxeBuilder({ page }).include("#replace-text").analyze()).violations).toEqual(
    [],
  );
  await tool.getByRole("textbox", { name: "Replace with" }).fill("{unknown}");
  await tool.getByRole("button", { name: "Preview replacement" }).click();
  await expect(tool.getByRole("status")).toContainText("Unknown capture {unknown}");
});
