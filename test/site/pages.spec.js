import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const base = "https://othmaneblial.github.io/Regex-For-Humans/";
const local = (url) => url.replace(base, "/");
const routes = async (request) =>
  [...(await (await request.get("/sitemap.xml")).text()).matchAll(/<loc>([^<]+)<\/loc>/gu)].map(
    ([, url]) => local(url),
  );
/** Runs once: the same files answer both sizes. */
const once = ({ project }) => test.skip(project.name !== "desktop", "The files are the same.");

test("each page has its own title, description, address and one heading, and every link works", async ({
  request,
}, info) => {
  once(info);
  test.setTimeout(120_000);
  const pages = await routes(request);
  expect(pages.length).toBeGreaterThan(60);
  const seen = { title: new Set(), description: new Set() };
  const wanted = new Map();
  const ids = new Map();
  for (const path of [...pages, "/404.html"]) {
    const response = await request.get(path);
    if (path === "/404.html" && !response.ok()) continue;
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    ids.set(path, new Set([...html.matchAll(/\sid="([^"]+)"/gu)].map(([, id]) => id)));
    if (!path.startsWith("/workshop")) {
      const title = /<title>([^<]+)</u.exec(html)[1];
      const description = /name="description" content="([^"]+)"/u.exec(html)[1];
      expect(title.length, title).toBeLessThan(80);
      expect(description.length, path).toBeGreaterThan(60);
      expect(seen.title.has(title), title).toBe(false);
      expect(seen.description.has(description), description).toBe(false);
      seen.title.add(title);
      seen.description.add(description);
      expect(html.match(/<h1[ >]/gu), path).toHaveLength(1);
      expect(html).toContain(`<link rel="canonical" href="${base}${path.slice(1)}">`);
      for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([^<]+)</gu))
        expect(JSON.parse(json)["@context"]).toBe("https://schema.org");
    }
    for (const [, link] of html.matchAll(/\s(?:href|src|poster)="([^"]+)"/gu)) {
      if (/^(?:https?:|data:|mailto:)/u.test(link)) continue;
      const url = new URL(link.replaceAll("&amp;", "&"), `http://site${path}`);
      wanted.set(url.pathname + url.search, path);
      if (url.hash && !/^#(?:read|tests)=/u.test(url.hash) && ids.has(url.pathname))
        expect(ids.get(url.pathname).has(url.hash.slice(1)), `${path} to ${link}`).toBe(true);
    }
  }
  for (const [link, from] of wanted)
    expect((await request.get(link)).status(), `${from} links to ${link}`).toBe(200);
});

for (const path of [
  "/",
  "/recipes.html",
  "/cheat-sheet/",
  "/syntax/dot/",
  "/regex/email/",
  "/python-regex-tester/",
  "/regex-visualizer/",
  "/regex101-alternative/",
]) {
  test(`${path} fits, reads well and passes the accessibility rules in both themes`, async ({
    page,
  }) => {
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id, nodes }) => [id, nodes[0].html, nodes[0].failureSummary]),
      ).toEqual([]);
    }
    for (const width of [320, 768, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        String(width),
      ).toBeLessThanOrEqual(0);
    }
  });
}

test("the theme button changes the theme and the next page keeps it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/cheat-sheet/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("recipes can be searched and filtered, and open in the workshop", async ({ page }) => {
  await page.goto("/recipes.html");
  const shown = page.locator("#recipe-list > li:visible");
  await expect(shown).toHaveCount(60);
  await page.getByRole("searchbox", { name: "Search recipes" }).fill("uuid");
  await expect(page.locator("#catalog-results")).toHaveText(/ of 60 recipes$/u);
  await expect(shown.first()).toContainText("UUID");
  await page.getByRole("searchbox", { name: "Search recipes" }).fill("");
  await page.getByRole("button", { name: "Captures and logs" }).click();
  expect(await shown.count()).toBeLessThan(60);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(shown.first().locator(".example")).toHaveAttribute("href", /workshop\/\?example=/u);
});

test("the page explains itself without scripts", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator(".sentence")).toContainText("https://app");
  await expect(page.locator(".noscript")).toContainText("Reading your own regex needs JavaScript");
  await expect(page.locator("#regex")).toBeDisabled();
  await context.close();
});

test("the social image is real and has its announced size", async ({ page, request }) => {
  await page.goto("/");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  const bytes = await (await request.get(local(image))).body();
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
});
