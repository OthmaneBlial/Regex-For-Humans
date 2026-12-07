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

const guides = JSON.parse(
  readFileSync(new URL("../../scripts/guide-pages.json", import.meta.url), "utf8"),
);

test("syntax and troubleshooting guides ship checked examples and canonical URLs", async ({
  request,
}) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const { route, before } of guides) {
    const response = await request.get(`/${route}/`);
    expect(response.ok(), route).toBe(true);
    const markup = await response.text();
    expect(markup).toContain(`<link rel="canonical" href="${base}${route}/">`);
    expect(markup).toContain("Try this example in the workshop");
    expect(sitemap).toContain(`<loc>${base}${route}/</loc>`);
    if (before) expect(markup).toContain("<h2>Before</h2>");
    else expect((await request.get(`/${route}/diagram.svg`)).ok()).toBe(true);
  }
});

test("lookahead guide opens its two exact workshop examples", async ({ page }) => {
  await page.goto("/syntax/lookahead/");
  await expect(page.getByRole("img", { name: /railroad diagram/iu })).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("link", { name: /try this example in the workshop/iu }).click();
  await expect(page.locator(".test-row textarea").first()).toHaveValue("Cost 42 USD");
  await expect(page.locator(".test-row textarea").nth(1)).toHaveValue("Cost 42 EUR");
});

test("cheat sheet opens the exact reading and replacement examples", async ({ page }) => {
  await page.goto("/cheat-sheet/");
  await expect(page.getByRole("heading", { name: "JavaScript regex cheat sheet" })).toBeVisible();
  await expect(page.locator(".reference-sheet tbody tr")).toHaveCount(36);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("link", { name: "(?=…) (?!…)", exact: true }).click();
  await expect(page.locator("#pg-regex-input")).toHaveValue(String.raw`/\d+(?= USD)/u`);
  await expect(page.locator("#pg-text")).toHaveValue("42 USD");
  await expect(page.locator("#pg-verdict")).toContainText("Match");
  await page.goto("/cheat-sheet/");
  await page.getByRole("link", { name: "$$ $&", exact: true }).click();
  await expect(page.locator(".test-row textarea").first()).toHaveValue("cat");
  await expect(page.locator("#test-summary")).toHaveAttribute("data-state", "success");
  await expect(page.locator(".replacement-result").last()).toContainText('"$:cat"');
});
