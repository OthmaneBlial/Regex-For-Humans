import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = JSON.parse(
  readFileSync(new URL("../../scripts/recipe-pages.json", import.meta.url), "utf8"),
);
const base = "https://othmaneblial.github.io/Regex-For-Humans/";

test("recipe guides have unique crawlable answers, limits and examples", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(new Set(pages.map(({ title }) => title)).size).toBe(pages.length);
  expect(new Set(pages.map(({ lead }) => lead)).size).toBe(pages.length);
  for (const { slug, title } of pages) {
    const path = `regex/${slug}/`;
    const response = await request.get(`/${path}`);
    expect(response.ok(), path).toBe(true);
    const markup = await response.text();
    expect(markup).toContain(`<h1>${title}</h1>`);
    expect(markup).toContain(`<link rel="canonical" href="${base}${path}">`);
    expect(markup).toContain("Examples and limits");
    expect(markup).toContain("<summary>Python</summary>");
    expect(sitemap).toContain(`<loc>${base}${path}</loc>`);
  }
});

test("recipe guide tests matching and rejection in the worker at narrow widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/recipes.html");
  await page.getByText("Recipe guides with live examples", { exact: true }).click();
  await page
    .getByRole("link", { name: "JavaScript regex for everything after the last slash" })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: 'Matched "example.txt" at index 7.' }),
  ).toBeVisible();
  const input = page.getByRole("textbox", { name: "Test text" });
  const output = page.locator("output");
  await input.fill("/foo/<script>");
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await expect(output).toHaveText('Matched "<script>" at index 5.');
  await input.fill("/foo/");
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await expect(output).toHaveText("No match.");
  await page.getByText("Go", { exact: true }).click();
  await expect(page.getByText(/does not support lookaround assertions/u)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
