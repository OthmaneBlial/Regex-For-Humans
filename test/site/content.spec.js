import { expect, test } from "@playwright/test";
import { compile, toRegExp } from "../../index.js";

test("capture, vocabulary, developer snippets copy cleanly and expose all README languages", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedText = text;
        },
      },
    });
  });
  await page.goto("/");
  await page.getByText("Extract named fields from a date", { exact: true }).click();
  const rules = await page.locator("#capture-rules").textContent();
  const compiled = compile(rules);
  await expect(page.locator("#capture-regex")).toHaveText(`/${compiled.source}/${compiled.flags}`);
  const match = toRegExp(compiled).exec("2026-10-10");
  expect({ ...match.groups }).toEqual({ year: "2026", month: "10", day: "10" });
  await expect(page.locator(".capture-fields dd")).toHaveText(match.slice(1));
  for (const id of ["capture-rules", "capture-regex", "library-code", "terminal-code"]) {
    const text = (await page.locator(`#${id}`).textContent()).trim();
    const copy = page.locator(`[data-copy="${id}"]`);
    await expect(copy).toBeEnabled();
    await copy.click();
    await expect.poll(() => page.evaluate(() => window.copiedText)).toBe(text);
  }
  const languages = page.getByRole("navigation", { name: "README languages" }).getByRole("link");
  await expect(languages).toHaveCount(10);
  for (const locale of ["ar", "ur"]) {
    const link = page.locator(`.language-links a[lang="${locale}"]`);
    await expect(link).toHaveAttribute("dir", "rtl");
    await expect(link.locator("span")).toHaveAttribute("dir", "ltr");
  }
  for (const link of await languages.all()) await expect(link).toBeVisible();
  await page.locator("#questions details").first().locator("summary").press("Enter");
  await expect(page.locator("#questions details").first()).toHaveAttribute("open", "");
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto("/recipes.html#language");
  await expect(page.locator(".vocab tbody tr")).toHaveCount(20);
  await expect(page.locator(".vocab")).toContainText("between 2 and 4 letters");
  await expect(page.locator(".vocab")).toContainText("6 hex digits");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
