import { expect, test } from "@playwright/test";

const regex = (page) => page.getByLabel("Your regex");
const sample = (page) => page.getByLabel("Try a text");
const sentence = (page) => page.locator(".sentence");
const verdict = (page) => page.locator(".verdict");

test.beforeEach(async ({ page }) => {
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
  await expect(regex(page)).toBeEnabled();
});

test("the first example shows the hidden mistake and mends it", async ({ page }) => {
  await expect(verdict(page)).toHaveText("The whole text matches");
  await expect(page.locator(".proof .chip")).toBeVisible();
  await page.getByRole("button", { name: "Fix the regex" }).click();
  await expect(regex(page)).toHaveValue(String.raw`^https://app\.example\.com$`);
  await expect(verdict(page)).toHaveText(/^No match/u);
  await expect(page.getByRole("button", { name: "Fix the regex" })).toHaveCount(0);
});

test("a pasted line of Python is read, painted and tested", async ({ page }) => {
  await regex(page).fill(String.raw`re.compile(r"(?P<year>\d{4})-\d\d", re.I)`);
  await expect(sentence(page)).toContainText('4 digits as "year"');
  await expect(page.locator(".reader-notes")).toContainText("This is a Python pattern");
  await sample(page).fill("on 2026-10");
  await expect(verdict(page)).toHaveText("Matches inside the text, at character 4");
  await expect(page.locator(".reader-text .paint [data-c]")).not.toHaveCount(0);
  await page.getByLabel("Written for").selectOption("ruby");
  await expect(page.locator(".reader-notes")).toContainText("Ruby does not support (?P<year>");
});

test("a slow regex shows the text that hangs it and a faster version", async ({ page }) => {
  await regex(page).fill(String.raw`^(\w+\s?)*$`);
  await expect(page.locator('[data-note="speed-slow"] .attack')).toContainText("×", {
    timeout: 20_000,
  });
  await page.getByRole("button", { name: "Use the faster regex" }).click();
  await expect(regex(page)).not.toHaveValue(String.raw`^(\w+\s?)*$`);
  await expect(page.locator('[data-note="speed-slow"]')).toHaveCount(0, { timeout: 20_000 });
});

test("a copied link opens the same regex, text and language", async ({ page, context }) => {
  await regex(page).fill(String.raw`\Acat\Z`);
  await page.getByLabel("Written for").selectOption("python");
  await sample(page).fill("cat");
  await page.getByRole("button", { name: "Copy link" }).click();
  const link = await page.evaluate(() => window.copiedText);
  const other = await context.newPage();
  await other.goto(link);
  await expect(regex(other)).toHaveValue(String.raw`\Acat\Z`);
  await expect(sample(other)).toHaveValue("cat");
  await expect(other.getByLabel("Written for")).toHaveValue("python");
});

test("examples open in the reader of their own page", async ({ page }) => {
  await page.goto("/syntax/lookahead/");
  await expect(regex(page)).toBeEnabled();
  const row = page.locator(".example-list > li").first();
  const pattern = await row.locator(".example > code").innerText();
  await row.locator(".example").click();
  await expect(regex(page)).toHaveValue(pattern);
  await expect(page).toHaveURL(/syntax\/lookahead/u);
});

test("the star is asked for once, after a reading of one's own", async ({ page }) => {
  await page.clock.install();
  await page.reload();
  await expect(regex(page)).toBeEnabled();
  await page.clock.runFor(60_000);
  await expect(page.locator(".star-ask")).toHaveCount(0);
  await regex(page).fill(String.raw`^\d+$`);
  await expect(sentence(page)).toContainText("one or more digits");
  await page.clock.runFor(20_000);
  await expect(page.locator(".star-ask")).toHaveCount(1);
  await page.locator(".star-ask button").click();
  await expect(page.locator(".star-ask")).toHaveCount(0);
  await page.reload();
  await expect(regex(page)).toBeEnabled();
  await regex(page).fill(String.raw`^\d\d$`);
  await page.clock.runFor(60_000);
  await expect(page.locator(".star-ask")).toHaveCount(0);
});
