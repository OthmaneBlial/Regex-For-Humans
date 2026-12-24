import { expect, test } from "@playwright/test";

test("the first screen routes a recipe, editable rules, and an original regex", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests&tool=recipes");
  const input = page.getByLabel("Your regex", { exact: true });
  const kind = page.locator("#workspace-kind");
  const status = page.locator("#workspace-entry-status");
  const open = page.locator("#workspace-open");
  const editor = page.locator("#rules-input");
  await expect(input).toBeInViewport();
  await expect(page.locator("#example-list button").first()).toBeEnabled();

  const initial = await editor.inputValue();
  await input.fill("email");
  await expect(status).toHaveText("This may be the name of a recipe.");
  await expect(editor).toHaveValue(initial);
  await open.click();
  await expect(page.locator("#recipe-note")).toContainText("Only a confirmation message");
  await expect(page.locator("#test-summary")).toHaveText("6 of 6 examples behave as expected");

  await input.fill("start\n4 digits\nend");
  await expect(status).toHaveText("These are English rules.");
  await input.press("Control+Enter");
  await expect(editor).toHaveValue("start\n4 digits\nend");
  await expect(page.locator("#regex-output")).toHaveText("/^\\d{4}$/u");
  await expect(editor).toBeFocused();

  await input.fill(String.raw`/^\141$/`);
  await expect(page.locator(".sentence")).toContainText('"a"');
  await expect(editor).toHaveValue("");

  await input.fill("hello");
  await expect(status).toHaveText("This may be the name of a recipe.");
  await kind.selectOption("javascript");
  await open.click();
  await expect(page.locator(".sentence")).toContainText('"hello"');
});

test("tools open from a link or a click and close again", async ({ page }) => {
  await page.goto("/?tool=export&tool=share");
  await expect(page.locator("#language-export")).toHaveAttribute("open", "");
  await expect(page.locator("#test-fixtures")).toHaveAttribute("open", "");
  await expect(page.locator("#rules-tool")).not.toHaveAttribute("open", "");
  await page.locator("#recipe-drawer > summary").click();
  await expect(page.locator("#recipe-search")).toBeVisible();
  await page.locator("#recipe-drawer > summary").click();
  await expect(page.locator("#recipe-search")).toBeHidden();
});

test("rules written behind a closed tool never land in the field being used", async ({ page }) => {
  await page.goto("/?tool=compare");
  await page.locator("#workspace-input").fill(String.raw`^\d+.\d{2}$`);
  const other = page.locator("#compare-input");
  await other.fill(String.raw`^\d+\.\d{2}$`);
  await expect(page.locator("#rules-input")).toHaveValue(/^start\n/u);
  await expect(other).toHaveValue(String.raw`^\d+\.\d{2}$`);
});

test("rules that arrive late leave the selection of the field alone", async ({ page }) => {
  await page.goto("/?tool=rules");
  const field = page.locator("#workspace-input");
  await field.click();
  await field.press("ControlOrMeta+a");
  await page.keyboard.insertText(String.raw`/^\d{4}$/`);
  await field.press("ControlOrMeta+a");
  await expect(page.locator("#rules-input")).toHaveValue("start\n4 digit\nend");
  await page.keyboard.insertText("/^a$/");
  await expect(field).toHaveValue("/^a$/");
});
