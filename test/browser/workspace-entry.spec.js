import { expect, test } from "@playwright/test";

test("the first screen routes a recipe, editable rules, and an original regex", async ({
  page,
}) => {
  await page.goto("/");
  const input = page.getByLabel("Paste a regex, write rules, or look up a recipe");
  const kind = page.getByLabel("Use as", { exact: true });
  const status = page.locator("#workspace-entry-status");
  const open = page.getByRole("button", { name: "Open", exact: true });
  const editor = page.locator("#rules-input");
  await expect(input).toBeInViewport();
  await expect(page.locator("#example-list button").first()).toBeEnabled();

  const initial = await editor.inputValue();
  await input.fill("email");
  await expect(status).toHaveText("Search the recipes.");
  await expect(editor).toHaveValue(initial);
  await open.click();
  await expect(page.locator("#recipe-note")).toContainText("Only a confirmation message");
  await expect(page.locator("#test-summary")).toHaveText("6 of 6 examples behave as expected");

  await input.fill("start\n4 digits\nend");
  await expect(status).toHaveText("Use as English rules.");
  await input.press("Control+Enter");
  await expect(editor).toHaveValue("start\n4 digits\nend");
  await expect(page.locator("#regex-output")).toHaveText("/^\\d{4}$/u");
  await expect(editor).toBeFocused();

  await input.fill(String.raw`/^\141$/`);
  await expect(status).toHaveText("Read as a JavaScript regex.");
  await open.click();
  await expect(page.locator("#reverse-reading-summary")).toContainText('literal text "a"');
  await expect(editor).toHaveValue("start\n4 digits\nend");

  await input.fill("hello");
  await expect(status).toHaveText("Search the recipes.");
  await kind.selectOption("regex");
  await open.click();
  await expect(page.locator("#reverse-reading-summary")).toContainText('literal text "hello"');
});

test("actions open the existing panels and recipes can collapse and reopen", async ({ page }) => {
  await page.goto("/");
  const actions = page.getByRole("navigation", { name: "Workshop actions" });
  await actions.getByRole("link", { name: "Export", exact: true }).click();
  await expect(page.locator("#language-export")).toHaveAttribute("open", "");
  await actions.getByRole("link", { name: "Share", exact: true }).click();
  await expect(page.locator("#test-fixtures")).toHaveAttribute("open", "");
  await page.locator("#recipe-drawer summary").click();
  await expect(page.locator("#recipe-search")).toBeHidden();
  await actions.getByRole("link", { name: "Recipes", exact: true }).click();
  await expect(page.locator("#recipe-search")).toBeFocused();
});
