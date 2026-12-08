import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { exportRegex } from "../../index.js";
import { readFixtureLink, readingFragment, readReadingLink } from "../../web/fixtures.js";

const stylesheetVersion = createHash("sha256")
  .update(readFileSync(new URL("../../site/styles.css", import.meta.url)))
  .digest("hex")
  .slice(0, 12);
const workshopPreview = readFileSync(
  new URL("../../site/assets/workshop-preview.png", import.meta.url),
);
const workshopPreviewVersion = createHash("sha256")
  .update(workshopPreview)
  .digest("hex")
  .slice(0, 12);
const workshopPreviewWidth = workshopPreview.readUInt32BE(16);
const workshopPreviewHeight = workshopPreview.readUInt32BE(20);

const recipes = JSON.parse(
  readFileSync(new URL("../fixtures/product-scenarios.json", import.meta.url), "utf8"),
);

test("homepage links the npm package with its default install command and Node requirement", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#install-command")).toHaveText("npm install regex-for-humans");
  await expect(page.locator("#install-hint")).toContainText("Node.js 22+");
  await expect(
    page.locator("#install-hint").getByRole("link", { name: "npm package ↗" }),
  ).toHaveAttribute("href", "https://www.npmjs.com/package/regex-for-humans");
});

test("homepage points readers to the complete complex examples included in the workshop", async ({
  page,
}) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: "Explore four complex examples ↗", exact: true });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute(
    "href",
    "https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md",
  );
  const response = await page.request.get("/workshop/docs/COMPLEX-EXAMPLES.md");
  expect(response.status()).toBe(200);
  expect(await response.text()).toBe(
    readFileSync(new URL("../../docs/COMPLEX-EXAMPLES.md", import.meta.url), "utf8"),
  );
});

test("homepage requests its current stylesheet and bypasses an obsolete cached style", async ({
  page,
}) => {
  const stylesheets = [];
  await page.route("**/styles.css*", async (route) => {
    const url = new URL(route.request().url());
    stylesheets.push(url);
    if (url.searchParams.get("v") === stylesheetVersion) await route.continue();
    else
      await route.fulfill({ contentType: "text/css", body: "body { background: rgb(1, 2, 3); }" });
  });
  await page.goto("/");
  await expect(page.locator("#pg-text")).toBeEnabled();
  expect(stylesheets).toHaveLength(1);
  expect(stylesheets[0].searchParams.get("v")).toBe(stylesheetVersion);
  await expect(page.locator("body")).not.toHaveCSS("background-color", "rgb(1, 2, 3)");
});

test("the reading is visible immediately when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("#pg-text")).toBeEnabled();
  await expect(page.locator("#pg-fragments .frag-text").first()).toBeVisible();
  const motion = await page.evaluate(() => ({
    fragment: getComputedStyle(document.querySelector("#pg-fragments li")).animationName,
    card: getComputedStyle(document.querySelector(".pg-examples .chip")).transitionDuration,
  }));
  expect(motion).toEqual({ fragment: "none", card: "0s" });
});

test("the first screen is ready to read and handles a long pattern pasted outside a field", async ({
  page,
  viewport,
}) => {
  await page.goto("/");
  await expect(page.locator("#mode-read")).toHaveAttribute("aria-selected", "true");
  const field = page.getByRole("textbox", { name: "Paste a regex", exact: true });
  await expect(field).toBeInViewport();
  if (viewport.width >= 760) await expect(field).toBeFocused();
  const pattern = String.raw`/^([A-Z]{3})-([0-9]{5,})\/(?:[a-z][a-z0-9_-]{1,14})(?:\.[A-Z]{2,6})?(?:@[A-Z]{2})?$/i`;
  await page.evaluate((value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    document.body.dispatchEvent(
      new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }),
    );
  }, pattern);
  await expect(field).toHaveValue(pattern);
  await page.locator("#pg-text").fill("ABC-12345/mode.TXT@EU");
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the starter regex reveals why a dot accepts x and tests the literal-dot edit", async ({
  page,
}) => {
  await page.goto("/");
  const text = page.locator("#pg-text");
  await expect(page.locator("#pg-regex-input")).toHaveValue(String.raw`/^\d+.\d{2}$/u`);
  await expect(text).toBeInViewport();
  await expect(text).toHaveValue("12x34");
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
  const workshopCases = () =>
    page
      .locator("#pg-open")
      .evaluate((link) => new URL(link.href).hash)
      .then((hash) => readFixtureLink(hash)?.cases);
  expect(await workshopCases()).toEqual([{ text: "12x34", expected: true }]);
  const link = await page.locator("#pg-reading-link").inputValue();
  expect(readReadingLink(new URL(link).hash)).toEqual({
    pattern: String.raw`/^\d+.\d{2}$/u`,
    text: "12x34",
  });
  await page.getByRole("button", { name: "Require a decimal point", exact: true }).click();
  await expect(page.locator("#pg-rules")).toBeFocused();
  await expect(page.locator("#pg-regex-text")).toHaveText(String.raw`^\d+\.\d{2}$`);
  await expect(page.locator("#pg-verdict")).toHaveText("× No match");
  await expect(page.locator("#pg-trace")).toContainText("matched “12”");
  expect(await workshopCases()).toEqual([{ text: "12x34", expected: false }]);
  await expect(page.getByRole("button", { name: "Try 12x34 (expected no match)" })).toBeVisible();
  await text.fill("12.34");
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
  expect(await workshopCases()).toEqual([{ text: "12.34", expected: true }]);
  await expect(page.locator("#how .proof-pattern")).toHaveText([
    String.raw`/^\d+.\d{2}$/u`,
    String.raw`/^\d+\.\d{2}$/u`,
  ]);
});

test("reader and export tabs work with arrow keys", async ({ page }) => {
  await page.goto("/");
  const read = page.getByRole("tab", { name: "Read regex" });
  const write = page.getByRole("tab", { name: "Edit rules" });
  await expect(read).toHaveAttribute("aria-selected", "true");
  await read.focus();
  await read.press("ArrowRight");
  await expect(write).toBeFocused();
  await expect(write).toHaveAttribute("aria-selected", "true");
  await write.press("ArrowLeft");
  await expect(read).toBeFocused();
  await expect(read).toHaveAttribute("aria-selected", "true");

  const python = page.getByRole("tab", { name: "Python", exact: true });
  await python.focus();
  await python.press("ArrowLeft");
  const typescript = page.getByRole("tab", { name: "TypeScript", exact: true });
  await expect(typescript).toBeFocused();
  await expect(page.locator("#export-output")).toHaveAccessibleName("TypeScript");
});

test("homepage exposes a working, dimensioned social preview", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://othmaneblial.github.io/Regex-For-Humans/",
  );
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    "https://othmaneblial.github.io/Regex-For-Humans/",
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://othmaneblial.github.io/Regex-For-Humans/assets/social-card.png",
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    "https://othmaneblial.github.io/Regex-For-Humans/assets/social-card.png",
  );
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
  const imageResponse = await page.request.get(new URL("/assets/social-card.png", page.url()).href);
  expect(imageResponse.status()).toBe(200);
  expect(imageResponse.headers()["content-type"]).toContain("image/png");
  const bytes = await imageResponse.body();
  expect(bytes.readUInt32BE(16)).toBe(1200);
  expect(bytes.readUInt32BE(20)).toBe(630);
});

test("homepage uses the current, dimensioned workshop screenshot", async ({ page }) => {
  await page.goto("/");
  const image = page.locator(".workshop-shot img");
  await expect(image).toHaveAttribute(
    "src",
    `./assets/workshop-preview.png?v=${workshopPreviewVersion}`,
  );
  await expect(image).toHaveAttribute("width", String(workshopPreviewWidth));
  await expect(image).toHaveAttribute("height", String(workshopPreviewHeight));
  await expect(image).toHaveAttribute("alt", /paste field.*generated regex/u);
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() => image.evaluate((element) => element.naturalWidth))
    .toBe(workshopPreviewWidth);
  await expect
    .poll(() => image.evaluate((element) => element.naturalHeight))
    .toBe(workshopPreviewHeight);
});

test("workshop and syntax guide expose their own canonical social previews", async ({ page }) => {
  for (const [path, canonical, title] of [
    [
      "/workshop/",
      "https://othmaneblial.github.io/Regex-For-Humans/workshop/",
      "Regex For Humans — Workshop",
    ],
    [
      "/workshop/web/language.html",
      "https://othmaneblial.github.io/Regex-For-Humans/workshop/web/language.html",
      "Language guide — Regex For Humans",
    ],
  ]) {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", title);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://othmaneblial.github.io/Regex-For-Humans/assets/social-card.png",
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
  }
});

test("homepage waits for its app before enabling controls or claiming a match", async ({
  page,
}) => {
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  let requested;
  const started = new Promise((resolve) => {
    requested = resolve;
  });
  await page.route("**/app.js*", async (route) => {
    requested();
    await pending;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    await started;
    await expect(page.locator("#pg-text")).toBeDisabled();
    await expect(page.locator("#pg-verdict")).toHaveText("Not checked");
    const exportTabs = page.locator("#export-tabs").getByRole("tab");
    for (const tab of await exportTabs.all()) await expect(tab).toBeDisabled();
    for (const button of await page.locator("[data-copy]").all())
      await expect(button).toBeDisabled();
    await expect(page.locator("#pg-open")).toBeVisible();
    release();
    await expect(page.locator("#pg-text")).toBeEnabled();
    for (const tab of await exportTabs.all()) await expect(tab).toBeEnabled();
    await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
  } finally {
    release();
  }
});

test("a failed homepage compiler keeps copy and workshop navigation available and recovers on reload", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/workshop/index.js*", (route) => route.abort());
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
  await expect(page.locator("#pg-text")).toBeDisabled();
  await expect(page.locator("#pg-verdict")).toHaveText("Demo unavailable");
  await expect(page.locator("#pg-trace")).toContainText("The live compiler could not load");
  await expect(page.locator('[data-example="hex-color"]')).toBeDisabled();
  await expect(page.locator("#pg-read-status")).toContainText("The whole text must be");
  const copy = page.locator('[data-copy="pg-regex-text"]');
  await copy.click();
  await expect(copy).toHaveText("Copied ✓");
  await expect(page.locator("#pg-open")).toHaveAttribute("href", "./workshop/");
  expect(errors).toEqual([]);
  await page.unroute("**/workshop/index.js*");
  await page.reload();
  await expect(page.locator("#pg-text")).toBeEnabled();
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
  await expect(page.locator('[data-example="hex-color"]')).toBeEnabled();
});

test("homepage without JavaScript keeps readable patterns and explains the inactive playground", async ({
  browser,
  baseURL,
  viewport,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport });
  try {
    const page = await context.newPage();
    await page.goto(baseURL);
    await expect(page.locator("#pg-text")).toBeDisabled();
    await expect(page.locator("#pg-verdict")).toHaveText("Not checked");
    await expect(page.locator("noscript p")).toContainText("The playground needs JavaScript");
    await expect(page.locator("#pg-regex")).toHaveText(String.raw`/^\d+.\d{2}$/u`);
    for (const button of await page.locator("[data-copy]").all())
      await expect(button).toBeDisabled();
    await expect(page.locator("#pg-open")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("playground examples, live editing, fragment trace, and reverse Regex -> English mode all work", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#pg-text")).toBeEnabled();

  for (const id of [
    "hex-color",
    "calendar-date",
    "semantic-version",
    "log-fields",
    "ipv4-address",
    "repeated-word",
  ]) {
    const recipe = recipes.find((item) => item.id === id);
    const chip = page.locator(`[data-example="${id}"]`);
    await expect(chip).toBeEnabled();
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#pg-rules")).toHaveValue(recipe.rules);
    await expect(page.locator("#pg-regex-text")).toHaveText(recipe.source);
    await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
    await expect(page.locator("#pg-open")).toHaveAttribute("href", `./workshop/?example=${id}`);
    await page.locator("#pg-text").fill(recipe.negative[0]);
    await expect(page.locator("#pg-verdict")).toHaveText("× No match");
    await page.locator("#pg-text").fill(recipe.positive[0]);
    await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
  }

  // Live editing + diagnostics
  await page.locator("#pg-rules").fill('start "ORD-"\n4 digits\nend');
  await expect(page.locator("#pg-regex-text")).toHaveText("^ORD-\\d{4}$");
  await expect(page.locator("#pg-open")).toHaveAttribute("href", /\/workshop\/#tests=/u);
  await page.locator("#pg-text").fill("ORD-42");
  await expect(page.locator("#pg-verdict")).toHaveText("× No match");
  await expect(page.locator("#pg-trace")).toContainText("4 digits");

  await page.locator("#pg-rules").fill("not a valid rule");
  await expect(page.locator("#pg-error")).toBeVisible();
  await expect(page.locator("#pg-error")).toContainText("Line 1");
  await expect(page.locator("#pg-verdict")).toHaveText("Fix rule error");

  // Oversized test text limit
  await page.locator('[data-example="hex-color"]').click();
  await page.locator("#pg-text").fill("a".repeat(2005));
  await expect(page.locator("#pg-verdict")).toHaveText("Too long");
  await expect(page.locator("#pg-text")).toHaveAttribute("aria-invalid", "true");

  // Bidirectional Regex -> English mode
  await page.locator("#mode-read").click();
  await expect(page.locator("#pg-read")).toBeVisible();
  await expect(page.locator("#pg-rules")).toHaveAttribute("readonly", "");
  await page.locator("#pg-regex-input").fill(String.raw`/^\d{3}-\d{4}$/`);
  await expect(page.locator("#pg-rules")).toHaveValue('start\n3 digit\n"-"\n4 digit\nend');
  await expect(page.locator("#pg-regex-text")).toHaveText(String.raw`^\d{3}-\d{4}$`);
  await page.locator("#pg-text").fill("555-1234");
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");

  await page.locator("#pg-regex-input").fill(String.raw`/a\-b/`);
  await expect(page.locator("#pg-regex-input")).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#pg-regex-text")).toHaveText(String.raw`a\-b`);
  await expect(page.locator("#pg-rules")).toHaveValue('"a-b"');

  await page.locator("#pg-regex-input").fill("/^.$/");
  await expect(page.locator("#pg-read-status")).toContainText("emoji");
  await page.locator("#pg-text").fill("😀");
  await expect(page.locator("#pg-verdict")).toHaveText("× No match");
  await page.locator("#mode-write").click();
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
});

test("live 9-language export tabs emit readable code and honest refusals", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#pg-text")).toBeEnabled();
  const priceRules = "start\none or more digits\nany character\n2 digits\nend";

  for (const target of [
    "javascript",
    "typescript",
    "python",
    "rust",
    "go",
    "java",
    "csharp",
    "php",
    "ruby",
  ]) {
    await page.locator(`#export-tabs [data-target="${target}"]`).click();
    const exported = exportRegex(priceRules, { target });
    await expect(page.locator("#export-engine")).toHaveText(exported.engine);
    await expect(page.locator("#export-code")).toHaveText(exported.code);
    await expect(page.locator("#export-code")).not.toContainText("\\u0023");
  }

  // Repeated word contains a backreference, which Go/Rust honestly refuse.
  await page.locator('[data-example="repeated-word"]').click();
  await page.locator('#export-tabs [data-target="go"]').click();
  await expect(page.locator(".export-pre")).toHaveClass(/is-error/u);
  await expect(page.locator("#export-code")).toContainText("backreference");
});

test("recipe cards cover every shared recipe, filter by category, and open in the workshop", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Browse regex recipes ↗" }).click();
  await expect(page).toHaveURL(/\/recipes\.html$/u);
  const cards = page.locator("#recipe-grid > li");
  await expect(cards).toHaveCount(recipes.length);
  const ids = await page
    .locator(".recipe-card")
    .evaluateAll((els) => els.map((el) => new URL(el.href).searchParams.get("example")));
  expect(ids.sort()).toEqual(recipes.map((recipe) => recipe.id).sort());

  for (const group of ["ids", "dates", "text", "captures"]) {
    await page.locator(`.recipe-filter [data-group="${group}"]`).click();
    const visibleCount = await page.locator("#recipe-grid > li:not([hidden])").count();
    expect(visibleCount).toBeGreaterThan(0);
    expect(visibleCount).toBeLessThan(recipes.length);
  }
  await page.locator('.recipe-filter [data-group=""]').click();
  await expect(page.locator("#recipe-grid > li:not([hidden])")).toHaveCount(recipes.length);
  const search = page.getByRole("searchbox", { name: "Search recipes" });
  await search.fill("duplicate lines");
  await expect(page.locator("#recipe-grid > li:not([hidden])")).toHaveCount(1);
  await expect(page.locator("#recipe-grid > li:not([hidden]) a")).toHaveAttribute(
    "href",
    "./workshop/?example=duplicate-line",
  );
  await search.fill("");

  await page.locator('.recipe-card[href*="calendar-date"]').click();
  expect(new URL(page.url()).searchParams.get("example")).toBe("calendar-date");
  await expect(page.locator("#regex-output")).toHaveText(
    `/${recipes.find((r) => r.id === "calendar-date").source}/u`,
  );
});

test("homepage failure demo opens the exact mismatch in the isolated workshop tester", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try the failed test ↗" }).click();
  await expect(page.locator("#rules-input")).toHaveValue('start\n"INV-"\n5 or more digits\nend');
  const row = page.locator(".test-row").first();
  await expect(row.locator("textarea")).toHaveValue("INV-20A7");
  await row.getByRole("button", { name: "Check this mismatch" }).click();
  await expect(row.locator(".match-diagnosis")).toContainText('Got as far as "INV-20"');
});

test("homepage theme toggle, accessibility and responsiveness pass in dark and light themes at 1280px and 320px", async ({
  page,
}) => {
  const failed = [];
  const errors = [];
  page.on("response", (response) => {
    if (response.status() >= 400) failed.push(response.url());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await expect(page.locator("#pg-text")).toBeEnabled();
  const skip = page.getByRole("link", { name: "Skip to content" });
  await skip.focus();
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
  await page.locator('[data-example="calendar-date"]').click();

  for (const theme of ["dark", "light"]) {
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
    }, theme);
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(audit.violations).toEqual([]);
    }
  }

  // Verify theme toggle button persists choice across reload
  await page.setViewportSize({ width: 1280, height: 900 });
  const before = await page.locator("html").getAttribute("data-theme");
  await page.locator("#theme-toggle").click();
  const after = await page.locator("html").getAttribute("data-theme");
  expect(after).not.toBe(before);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", after);

  expect(errors).toEqual([]);
  expect(failed).toEqual([]);
});

test("the static workshop serves its README and each linked root document intact", async ({
  request,
}) => {
  for (const name of ["README.md", "CHANGELOG.md", "SECURITY.md", "LICENSE"]) {
    const response = await request.get(`/workshop/${name}`);
    expect(response.status()).toBe(200);
    expect(await response.text()).toBe(
      readFileSync(new URL(`../../${name}`, import.meta.url), "utf8"),
    );
  }
});

test("playground stops an unresponsive match worker and recovers on edit", async ({ page }) => {
  const pattern = "**/playground-worker.js*";
  const stallWorker = (route) =>
    route.fulfill({ contentType: "text/javascript", body: "self.onmessage = () => {};" });
  await page.route(pattern, stallWorker);
  await page.goto("/");
  await expect(page.locator("#pg-trace")).toHaveText("Testing stopped after 1.2 seconds.");
  await page.unroute(pattern, stallWorker);
  await page.locator("#pg-text").fill("12.34");
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
});

test("the homepage reads and tests a pattern even without editable rules", async ({ page }) => {
  await page.goto("/");
  await page.locator("#mode-read").click();
  const field = page.locator("#pg-regex-input");
  await field.fill(String.raw`const letter = new RegExp("^\\141$");`);
  await expect(field).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#pg-read-status")).toContainText('"a"');
  await expect(page.locator("#pg-fragments .frag-code")).toHaveText(["^", String.raw`\141`, "$"]);
  await expect(page.locator("#pg-rules")).toBeHidden();
  await page.locator("#pg-text").fill("a");
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
  await page.locator("#mode-write").click();
  await expect(page.locator("#pg-rules")).toBeVisible();
  await expect(page.locator("#pg-regex-text")).toHaveText(String.raw`^\d+.\d{2}$`);
});

test("the homepage and workshop name the contents of the same repeated group", async ({ page }) => {
  const pattern = "/^[a-z]+(?:-[a-z]+)*$/";
  const sequence =
    'then ("-", then one or more lowercase letters (a–z)), repeated zero or more times';
  await page.goto("/");
  await page.locator("#mode-read").click();
  await page.locator("#pg-regex-input").fill(pattern);
  await expect(page.locator("#pg-read-status")).toContainText(sequence);
  await page.locator("#pg-text").fill("red-blue");
  await expect(page.locator("#pg-verdict")).toHaveText("✓ Match");
  await page.locator("#pg-text").fill("red--blue");
  await expect(page.locator("#pg-verdict")).toHaveText("× No match");

  await page.goto(`/workshop/${readingFragment(pattern)}`);
  await expect(page.locator("#reverse-reading-summary")).toContainText(sequence);
  await expect(page.locator("#reverse-reading-fragments")).toContainText("(?:");
});

test("reading links reopen the unmodified clipboard pattern and sample in a new page", async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copiedReadingLink = text;
        },
      },
    });
  });
  await page.goto("/?private=remove");
  await page.locator("#mode-read").click();
  const pattern = String.raw`const example = new RegExp("^\\141$");`;
  await page.locator("#pg-regex-input").fill(pattern);
  await page.locator("#pg-text").fill("a");
  await page.getByRole("button", { name: "Copy reading link" }).click();
  const copied = await page.evaluate(() => window.copiedReadingLink);
  const url = new URL(copied);
  expect(url.search).toBe("");
  expect(url.hash).toMatch(/^#read=/u);
  expect(JSON.parse(decodeURIComponent(url.hash.slice(6)))).toEqual({ pattern, text: "a" });
  const reader = await context.newPage();
  await reader.goto(copied);
  await expect(reader.locator("#mode-read")).toHaveAttribute("aria-selected", "true");
  await expect(reader.locator("#pg-regex-input")).toHaveValue(pattern);
  await expect(reader.locator("#pg-text")).toHaveValue("a");
  await expect(reader.locator("#pg-verdict")).toHaveText("✓ Match");
  await expect(reader.locator("#pg-read-status")).toContainText('"a"');
});

test("workshop reading link opens exact legacy source and keeps a saved draft", async ({
  page,
}) => {
  const stored = JSON.stringify({
    format: "regex-for-humans-draft",
    version: 1,
    rules: 'start "saved" end',
    flags: "u",
    mode: "full",
    reverseRegex: "",
    example: null,
    cases: [],
  });
  await page.addInitScript(
    (draft) => localStorage.setItem("regex-for-humans:draft.v1", draft),
    stored,
  );
  const pattern = String.raw`/^\141$/`;
  const fragment = encodeURIComponent(JSON.stringify({ pattern, text: "" }));
  await page.goto(`/workshop/#read=${fragment}`);
  await expect(page.locator("#reverse-regex")).toHaveValue(pattern);
  await expect(page.locator("#reverse-reading")).toBeVisible();
  await expect(page.locator("#reverse-reading-summary")).toContainText('"a"');
  await expect(page.locator("#reverse-reading-fragments")).toContainText(String.raw`\141`);
  expect(await page.evaluate(() => localStorage.getItem("regex-for-humans:draft.v1"))).toBe(stored);
});

test("the reader imports Python named captures and tests Unicode decimal digits", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#pg-regex-input").fill(String.raw`(?P<year>\d{4})`);
  await expect(page.locator("#pg-read-status")).toContainText("Imported Python named groups");
  await page.locator("#pg-text").fill("٢٠٢٦");
  await expect(page.locator("#pg-verdict")).toContainText("Match");
  await page.goto("/workshop/");
  const entry = page.locator("#workspace-input");
  await entry.fill(String.raw`r"(?P<year>\d{4})"`);
  await page.locator("#workspace-open").click();
  await expect(page.locator("#reverse-reading-summary")).toContainText(
    "Imported Python named groups",
  );
  await expect(page.locator("#rules-input")).toHaveValue(/capture "year"/u);
});

test("export target is remembered across the homepage and workshop", async ({ page }) => {
  await page.goto("/");
  const typescript = page.getByRole("tab", { name: "TypeScript", exact: true });
  await typescript.click();
  await expect(typescript).toHaveAttribute("aria-selected", "true");
  await page.goto("/workshop/");
  await page.getByRole("link", { name: "Export", exact: true }).click();
  const target = page.locator("#export-target");
  await expect(target).toHaveValue("typescript");
  await target.selectOption("go");
  await page.goto("/");
  await expect(page.getByRole("tab", { name: "Go", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.locator("#export-output")).toHaveAccessibleName("Go");
});
