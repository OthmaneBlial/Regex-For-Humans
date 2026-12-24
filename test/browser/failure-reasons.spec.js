import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { translate } from "../../web/i18n.js";

test("wrong anchored literal positions explain failures in every interface language", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests");
  // The first example arrives after the page has loaded.
  await expect(page.locator("#test-list .test-row").first()).toBeVisible();
  const rules = page.locator("#rules-input");
  await rules.fill('start\n"ABC"\n1 digit\n"XYZ"\nend');
  const row = page.locator(".test-row").first();
  const input = row.locator("textarea").first();
  const reason = row.locator(".failure-reason");
  for (const locale of ["en", "zh-CN", "es", "fr"]) {
    await page.locator("#interface-language").selectOption(locale);
    for (const theme of ["light", "dark"]) {
      await page.locator("#interface-theme").selectOption(theme);
      for (const [text, key, literal] of [
        ["!ABC1XYZ", "The input must begin with {literal}.", '"ABC"'],
        ["ABC1XYZ!", "The input must end with {literal}.", '"XYZ"'],
      ]) {
        await input.fill(text);
        await expect(reason).toHaveText(translate(locale, key, { literal }));
        await expect(row).toHaveAttribute("data-result", "fail");
      }
    }
  }
  await input.fill("ABC1XYZ");
  await expect(row).toHaveAttribute("data-result", "pass");
  await expect(reason).toBeHidden();
  await expect(reason).toBeEmpty();
});

test("failure explanations prove necessary conditions and clear after edits or invalid rules", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests");
  // The first example arrives after the page has loaded.
  await expect(page.locator("#test-list .test-row").first()).toBeVisible();
  const rules = page.locator("#rules-input");
  const row = page.locator(".test-row").first();
  const input = row.locator("textarea").first();
  const reason = row.locator(".failure-reason");
  await rules.fill('start\n"widget_"\n8 digits\nend');
  await input.fill("x");
  await expect(reason).toHaveText("Any match needs at least 15 UTF-16 units; this input has 1.");
  await input.fill("123456789012345");
  await expect(reason).toHaveText('Required literal "widget_" is absent from the input.');
  await input.fill("widget_notdigits");
  await expect(reason).toHaveText(
    "The native engine found no match. A precise failing step is unavailable.",
  );
  await input.fill("widget_12345678");
  await expect(reason).toBeHidden();
  await expect(reason).toBeEmpty();
  await rules.fill("not a rule");
  await expect(rules).toHaveAttribute("aria-invalid", "true");
  await expect(row).toHaveAttribute("data-result", "pending");
  await expect(reason).toBeHidden();
  await rules.fill('start\n"A"\nend');
  await input.fill("a");
  await expect(reason).toHaveText('Required literal "A" is absent from the input.');
  await page.locator("#ignore-case").check();
  await expect(row).toHaveAttribute("data-result", "pass");
  await expect(reason).toBeHidden();
});

test("failure explanations show actual UTF-16 ranges and retain exact expectation checks", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests");
  // The first example arrives after the page has loaded.
  await expect(page.locator("#test-list .test-row").first()).toBeVisible();
  await page.locator("#rules-input").fill('"A"');
  const row = page.locator(".test-row").first();
  await row.locator("textarea").first().fill("😀A!");
  await expect(row.locator(".failure-reason")).toHaveText(
    "The native match covers [2, 3); full-input mode requires [0, 4).",
  );
  await page.locator("#match-mode").selectOption("search");
  await expect(row.locator(".failure-reason")).toBeHidden();
  await row.locator("select").selectOption("false");
  await expect(row.locator(".failure-reason")).toHaveText(
    "The native engine matched [2, 3); this example expects no match.",
  );
  await row.locator("select").selectOption("true");
  await row.locator(".expectation-editor summary").click();
  await row.locator(".expectation-input").fill('{"spans":[[0,1]]}');
  await expect(row.locator(".expectation-checks")).toContainText("! Exact spans differs");
  await expect(row.locator(".failure-reason")).toBeHidden();
});

const markupText = "<img onerror=alert(1)> {minimum}";
for (const [scenario, value, key] of [
  ["missing literal", "x".repeat(40), "Required literal {literal} is absent from the input."],
  ["input start", `x${markupText}`, "The input must begin with {literal}."],
  ["input end", `${markupText}x`, "The input must end with {literal}."],
])
  for (const locale of ["en", "zh-CN", "es", "fr"])
    test(`${locale} failure explanations for ${scenario} are described and accessible at 320px`, async ({
      page,
    }) => {
      await page.goto("/?tool=rules&tool=tests");
      await page.setViewportSize({ width: 320, height: 800 });
      await page.locator("#rules-input").fill(`start\n${JSON.stringify(markupText)}\nend`);
      const row = page.locator(".test-row").first();
      const input = row.locator("textarea").first();
      await input.fill(value);
      const literal = JSON.stringify(markupText);
      await page.locator("#interface-language").selectOption(locale);
      for (const theme of ["light", "dark"]) {
        await page.locator("#interface-theme").selectOption(theme);
        await expect(row.locator(".failure-reason")).toHaveText(
          translate(locale, key, { literal }),
        );
        await expect(row.locator("img")).toHaveCount(0);
        const id = await row.locator(".failure-reason").getAttribute("id");
        await expect(input).toHaveAttribute("aria-describedby", new RegExp(id));
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      }
    });

test("failed examples show verified progress and offer a change without applying it automatically", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests");
  // The first example arrives after the page has loaded.
  await expect(page.locator("#test-list .test-row").first()).toBeVisible();
  const rules = page.locator("#rules-input");
  const row = page.locator(".test-row").first();
  const input = row.locator("textarea");
  const panel = row.locator(".match-diagnosis");
  const check = panel.getByRole("button", { name: "Check this mismatch" });
  const apply = panel.getByRole("button", { name: "Apply this change" });
  await rules.fill('start\n"INV-"\n5 or more digits\nend');
  await input.fill("INV-20A7");
  await check.click();
  await expect(panel.getByRole("status")).toHaveText(
    'Got as far as "INV-20". The next check, "\\d{5,}", could not continue at "A".',
  );
  await expect(row.locator(".match-caret")).toBeVisible();
  await expect(apply).toHaveCount(0);

  await rules.fill('start\n"SKU-"\ndigits\nend');
  await input.fill("sku-2");
  await check.click();
  await expect(panel).toContainText("Verified for this example: Ignore letter case");
  await expect(page.locator("#ignore-case")).not.toBeChecked();
  await apply.click();
  await expect(page.locator("#ignore-case")).toBeChecked();
  await expect(row).toHaveAttribute("data-result", "pass");

  await rules.fill("start\n4 digits\nend");
  await input.fill("1234\n");
  await check.click();
  await expect(panel).toContainText("Remove trailing whitespace from the example");
  await expect(input).toHaveValue("1234\n");
  await apply.click();
  await expect(input).toHaveValue("1234");
  await expect(input).toBeFocused();
  await expect(row).toHaveAttribute("data-result", "pass");

  await rules.fill('start\n"example"\nany character\n"com"\nend');
  await row.locator("select").selectOption("false");
  await input.fill("example-com");
  await check.click();
  await expect(panel).toContainText("Verified for this example: Match a literal dot");
  await apply.click();
  await expect(row).toHaveAttribute("data-result", "pass");
  await expect(page.locator("#regex-output")).toContainText("/^example\\.com$/");
});

test("the workshop verifies input anchors against all examples before applying them", async ({
  page,
}) => {
  await page.goto("/?example=four-digit-pin");
  await expect(page.locator("#test-summary")).toHaveText("8 of 8 examples behave as expected");
  const editor = page.locator("#rules-input");
  const pattern = page.locator("#regex-output");
  await editor.fill("# preserve the note\nexactly 4 numbers");
  await expect(pattern).toHaveText("/\\d{4}/u");
  const row = page.locator(".test-row").nth(4);
  await expect(row.locator("textarea").first()).toHaveValue("12345");
  await expect(row.locator(".test-result")).toContainText('Found "1234" at 0');
  const panel = row.locator(".match-diagnosis");
  await expect(panel).toContainText("The copied regex matches part of this example.");
  const check = panel.getByRole("button", { name: "Check input anchors" });
  const apply = panel.getByRole("button", { name: "Add input anchors" });

  await row.locator(".expectation-editor summary").click();
  const detail = row.getByRole("textbox", { name: "Expected details for example 5" });
  await detail.fill(JSON.stringify({ replacement: { template: "?", result: "?5" } }));
  await check.click();
  await expect(panel.getByRole("status")).toHaveText(
    "At least one example would change with input anchors.",
  );
  await expect(apply).toHaveCount(0);
  await expect(pattern).toHaveText("/\\d{4}/u");

  await detail.fill("");
  await check.click();
  await expect(panel.getByRole("status")).toHaveText(
    "Verified for all 8 examples in Search anywhere mode.",
  );
  await expect(pattern).toHaveText("/\\d{4}/u");
  await apply.click();
  await expect(editor).toHaveValue("start\n# preserve the note\nexactly 4 numbers\nend");
  await expect(pattern).toHaveText("/^\\d{4}$/u");
  await page.locator("#match-mode").selectOption("search");
  await expect(page.locator("#test-summary")).toHaveText("8 of 8 examples behave as expected");
  await expect(row.locator(".test-result")).toContainText("No match");
});

test("word boundary diagnosis marks the position of a verified match without the boundary", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests");
  // The first example arrives after the page has loaded.
  await expect(page.locator("#test-list .test-row").first()).toBeVisible();
  await page.locator("#rules-input").fill('word boundary\n"éclair"\nword boundary');
  await page.locator("#match-mode").selectOption("search");
  const row = page.locator(".test-row").first();
  const input = row.locator("textarea");
  const panel = row.locator(".match-diagnosis");
  const check = panel.getByRole("button", { name: "Check this mismatch" });
  await input.fill("😺 éclair");
  await check.click();
  await expect(panel.getByRole("status")).toContainText(
    "Removing the first \\b allows a match at 3.",
  );
  await expect(row.locator(".match-caret")).toBeVisible();
  await expect(row.locator(".failure-reason")).toBeHidden();
  await expect(panel.getByRole("button", { name: "Apply this change" })).toHaveCount(0);
  await expect(row).toHaveAttribute("data-result", "fail");
  await input.fill("😺 éclairx");
  await check.click();
  await expect(panel.getByRole("status")).toHaveText(
    "No more precise explanation for this example.",
  );
  await expect(row.locator(".failure-reason")).toBeVisible();
});

test("a stalled diagnosis leaves native results usable and disappears after an edit", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      postMessage(data, ...options) {
        if (!data.diagnose) super.postMessage(data, ...options);
      }
    };
  });
  await page.goto("/?tool=rules&tool=tests");
  // The first example arrives after the page has loaded.
  await expect(page.locator("#test-list .test-row").first()).toBeVisible();
  const row = page.locator(".test-row").first();
  await page.locator("#rules-input").fill("start\n4 digits\nend");
  await row.locator("textarea").fill("123x");
  await row.getByRole("button", { name: "Check this mismatch" }).click();
  await expect(row.locator(".match-diagnosis")).toContainText(
    "This check took too long and was stopped.",
  );
  await expect(row).toHaveAttribute("data-result", "fail");
  await row.locator("textarea").fill("1234");
  await expect(row).toHaveAttribute("data-result", "pass");
  await expect(row.locator(".match-diagnosis")).toBeEmpty();
});
