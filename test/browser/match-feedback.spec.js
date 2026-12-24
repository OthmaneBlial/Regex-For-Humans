import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the workshop compares the regex before and after a rule or flag edit", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/?example=prefixed-identifier&tool=rules&tool=tests&tool=recipes");
  const editor = page.locator("#rules-input");
  const comparison = page.locator("#pattern-change");
  const before = comparison.locator("#pattern-change-before");
  const after = comparison.locator("#pattern-change-after");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  await expect(comparison).toBeHidden();

  await editor.fill('start "ABC"\nbetween 4 and 6 digits\nend');
  await expect(comparison).toBeVisible({ timeout: 3000 });
  await expect(before).toHaveText(String.raw`/^ABC\d{3}$/u`);
  await expect(before.locator("del")).toHaveText("3");
  await expect(after).toHaveText(String.raw`/^ABC\d{4,6}$/u`);
  await expect(after.locator("ins")).toHaveText("4,6");
  await expect(page.locator("#regex-output")).toHaveText(String.raw`/^ABC\d{4,6}$/u`);

  await editor.fill("unrecognizable rule");
  await expect(comparison).toBeHidden();
  await editor.fill('start "ABC"\n4 digits\nend');
  await expect(before).toHaveText(String.raw`/^ABC\d{4,6}$/u`);
  await expect(before.locator("del")).toHaveText(",6");
  await expect(after).toHaveText(String.raw`/^ABC\d{4}$/u`);

  await page.locator("#ignore-case").check();
  await expect(before).toHaveText(String.raw`/^ABC\d{4}$/u`);
  await expect(after.locator("ins")).toHaveText("i");
  await expect(after).toHaveText(String.raw`/^ABC\d{4}$/iu`);
  await page.locator("#interface-language").selectOption("fr");
  await expect(comparison).toHaveAccessibleName("Dernière modification de la regex");
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 320);
  expect((await new AxeBuilder({ page }).include("#pattern-change").analyze()).violations).toEqual(
    [],
  );

  await page.locator('[data-scenario="four-digit-pin"]').click();
  await expect(comparison).toBeHidden();
  await expect(page.locator("#regex-output")).toHaveText(String.raw`/^\d{4}$/u`);
});

test("rule edits identify examples that start or stop matching", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/?example=prefixed-identifier&tool=rules&tool=tests&tool=recipes");
  const summary = page.locator("#test-summary");
  const changes = page.locator("#match-change-summary");
  const editor = page.locator("#rules-input");
  const rows = page.locator("#test-list .test-row");
  const field = page.getByRole("textbox", { name: "Example 1 string", exact: true });
  const badges = rows.locator(".match-change");
  await expect(summary).toHaveText("4 of 4 examples behave as expected");
  await editor.fill('start "ABC"\n2 digits\nend');
  await expect(summary).toHaveText("2 of 4 examples behave as expected");
  await expect(changes).toHaveText("Match changed for 2 examples.", { timeout: 3000 });
  await expect(changes).toHaveAttribute("role", "status");
  await expect(badges).toHaveText(["No longer matches", "Now matches", "", ""]);
  await expect(field).toHaveAccessibleDescription(/No longer matches/u);

  await page.locator("#interface-language").selectOption("fr");
  await expect(badges).toHaveText(["Ne correspond plus", "Correspond désormais", "", ""]);
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 320);
  await page.locator("#interface-language").selectOption("en");

  await rows.first().locator("select").selectOption("false");
  await expect(rows.first().locator(".test-result")).toHaveText("✓ No match");
  await expect(changes).toBeEmpty();
  await field.fill("ABC25");
  await expect(rows.first().locator(".test-result")).toHaveText('! Matched "ABC25" at 0');
  await expect(badges).toHaveText(["", "", "", ""]);

  await editor.fill('"ABC"\n2 digits');
  await field.fill("prefix ABC25");
  await expect(rows.first().locator(".test-result")).toContainText("not the entire string");
  await page.locator("#match-mode").selectOption("search");
  await expect(rows.first().locator(".test-result")).toHaveText('! Matched "ABC25" at 7');
  await expect(changes).toBeEmpty();

  await editor.fill('"ABC"\n3 digits');
  await expect(changes).toHaveText("Match changed for 2 examples.");
  await expect(badges).toHaveText(["No longer matches", "No longer matches", "", ""]);
});

test("both match modes report zero-based UTF-16 positions for complete, partial and empty matches", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests&tool=recipes");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const mode = page.getByRole("combobox", { name: "Match mode", exact: true });
  const help =
    "Entire string requires a match covering the whole example. Search anywhere lists up to 100 nonoverlapping matches, including empty matches. Positions start at 0 and count UTF-16 code units; an emoji such as 😀 counts as two. Open a match to inspect its captures.";
  await expect(mode).toHaveAccessibleDescription(help);
  await mode.focus();
  await expect(mode).toBeFocused();
  const editor = page.locator("#rules-input");
  const field = page.locator("#test-list textarea").first();
  const expected = page.locator("#test-list select").first();
  const result = page.locator("#test-list .test-result").first();
  const limits = await page.locator("#example-limits").textContent();
  await editor.fill('"A"');
  for (const [text, index] of [
    ["😀A", 2],
    ["e\u0301A", 2],
    ["😀\nA", 3],
    ["\u202eA", 1],
    ["xyzA", 3],
    ["Atail", 0],
  ]) {
    await mode.selectOption("full");
    await field.fill(text);
    const feedback = `! Found "A" at ${index}, not the entire string`;
    const reason = `The native match covers [${index}, ${index + 1}); full-input mode requires [0, ${text.length}).`;
    await expect(result).toHaveText(feedback);
    await expect(field).toHaveAccessibleDescription(`${limits} ${feedback} ${reason}`);
    await expect(expected).toHaveAccessibleDescription(`${feedback} ${reason}`);
    await mode.selectOption("search");
    await expect(result).toHaveText(`✓ Matched "A" at ${index}`);
  }
  await mode.selectOption("full");
  await field.fill("😀A");
  await expected.selectOption("false");
  await expect(result).toHaveText('✓ Found "A" at 2, not the entire string');
  await expected.selectOption("true");
  await field.fill("A");
  await expect(result).toHaveText('✓ Matched "A" at 0');
  await field.fill("😀B");
  await expect(result).toHaveText("! No match");
  await mode.selectOption("search");
  await expect(result).toHaveText("! No match");
  await editor.fill('line start "A"\nline end');
  await field.fill("😀\nA\n");
  await mode.selectOption("full");
  await expect(result).toHaveText('! Found "A" at 3, not the entire string');
  await mode.selectOption("search");
  await expect(result).toHaveText('✓ Matched "A" at 3');
  await editor.fill(JSON.stringify("A\nB"));
  await field.fill("😀A\nBtail");
  await mode.selectOption("full");
  await expect(result).toHaveText('! Found "A\\nB" at 2, not the entire string');
  await mode.selectOption("search");
  await expect(result).toHaveText('✓ Matched "A\\nB" at 2');
  await editor.fill('between 0 and 1 "A"');
  await field.fill("😀");
  await expect(result).toHaveText('✓ Matched "" at 0');
  await mode.selectOption("full");
  await expect(result).toHaveText('! Found "" at 0, not the entire string');
  await field.fill("");
  await expect(result).toHaveText('✓ Matched "" at 0');
  await editor.fill('between 0 and 2 "ab"\nbetween 0 and 2 "abc"');
  await field.fill("ababc");
  await expect(result).toHaveText('✓ Matched "ababc" at 0');
  const regex = page.locator("#regex-output");
  const pattern = await regex.innerText();
  await mode.selectOption("search");
  await expect(result).toHaveText('✓ Matched "abab" at 0');
  await expect(regex).toHaveText(pattern);
  await mode.selectOption("full");
  await expect(result).toHaveText('✓ Matched "ababc" at 0');
  await expect(regex).toHaveText(pattern);
  await expect(mode).toHaveAccessibleDescription(help);
});

test("partial matches show a safe highlighted context while full and absent matches do not", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/?tool=rules&tool=tests&tool=recipes");
  // The first example arrives after the page has loaded.
  await expect(page.locator("#test-list .test-row").first()).toBeVisible();
  await page.locator("#rules-input").fill('"A"');
  const field = page.locator("#test-list textarea").first();
  const mode = page.locator("#match-mode");
  const preview = page.locator("#test-list .match-preview").first();

  await field.fill("before 😀A after");
  await expect(preview).toBeVisible();
  await expect(preview.locator("mark")).toHaveText("A");
  await expect(preview).toContainText("before 😀");
  await expect(preview).toContainText("after");
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 320);

  await mode.selectOption("search");
  await expect(preview).toBeVisible();
  await field.fill("x\u202eA");
  await expect(preview).toContainText(String.raw`\u202e`);

  await field.fill('<img src=x onerror="alert(1)">A');
  await expect(preview.locator("img")).toHaveCount(0);
  await expect(preview.locator("mark")).toHaveText("A");

  await field.fill("A");
  await expect(preview).toBeHidden();
  await field.fill("B");
  await expect(preview).toBeHidden();

  await mode.selectOption("full");
  await page.locator("#rules-input").fill('between 0 and 1 "A"');
  await field.fill("abc");
  await expect(preview).toBeVisible();
  await expect(preview.locator(".match-caret")).toHaveText("|");
  await field.fill("");
  await expect(preview).toBeHidden();
});
