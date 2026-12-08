import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { compile } from "../../index.js";

const scenarios = JSON.parse(
  readFileSync(new URL("../fixtures/product-scenarios.json", import.meta.url), "utf8"),
);

test("supported JavaScript regexes translate into editable rules and keep their flags", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#reverse-translator summary").click();
  const reverse = page.getByRole("textbox", { name: "JavaScript regex literal", exact: true });
  await reverse.fill("/^[A-Z]{2}-\\d{3,}$/isu");
  await page.getByRole("button", { name: "Translate to rules", exact: true }).click();

  await expect(page.locator("#rules-input")).toHaveValue(
    'start\n2 uppercase letter\n"-"\nat least 3 digit\nend',
  );
  await expect(page.locator("#ignore-case")).toBeChecked();
  await expect(page.locator("#dot-all")).toBeChecked();
  await expect(page.locator("#regex-output")).toHaveText("/^[A-Z]{2}-\\d{3,}$/isu");
  await expect(page.locator("#reverse-feedback")).toHaveText(
    "Translated. Review the rules and test your examples.",
  );
  await expect(page.locator("#rules-input")).toBeFocused();
});

test("reverse translation keeps empty negative classes and ordinary dots distinct", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const rules = page.locator("#rules-input");
  const example = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();

  await reverse.fill("/^.[^]$/u");
  await reverse.press("Control+Enter");
  await expect(rules).toHaveValue(
    ["start", String.raw`none of: "\n", "\r", "\u2028", "\u2029"`, "any character", "end"].join(
      "\n",
    ),
  );
  await expect(page.locator("#dot-all")).toBeChecked();
  await expect(page.locator("#regex-output")).toHaveText(
    String.raw`/^[^\n\r\u{2028}\u{2029}].$/su`,
  );
  await example.fill("A\n");
  await expect(result).toContainText("✓ Matched");
  await example.fill("\nA");
  await expect(result).toHaveText("! No match");
});

test("translation confirmation follows the current rules and options", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const feedback = page.locator("#reverse-feedback");
  for (const action of ["rules", "ignore-case", "dot-all", "recipe"]) {
    await reverse.fill("/^Hello$/u");
    await reverse.press("Control+Enter");
    await expect(feedback).toHaveText("Translated. Review the rules and test your examples.");
    await expect(feedback).toBeVisible();

    await page.locator("#test-list textarea").first().fill("Hello");
    await expect(page.locator("#test-list .test-result").first()).toHaveText(
      '✓ Matched "Hello" at 0',
    );
    await page.locator("#match-mode").selectOption("search");
    await expect(feedback).toBeVisible();

    if (action === "rules") await page.locator("#rules-input").fill('start\n"Hi"\nend');
    else if (action === "recipe")
      await page.getByRole("button", { name: "Read a complex artifact manifest" }).press("Enter");
    else await page.locator(`#${action}`).check();
    await expect(feedback).toBeHidden();
    await expect(feedback).toHaveText("");
    await expect(reverse).toHaveValue("/^Hello$/u");
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#reverse-error")).toBeHidden();
    await expect(reverse).toHaveAccessibleDescription(/Ctrl\/Cmd \+ Enter/);
    await expect(reverse).not.toHaveAccessibleDescription(/Translated/);
  }

  await reverse.fill("/^(?=ab[])Hello$/u");
  await reverse.press("Control+Enter");
  const error = await feedback.textContent();
  await page.locator("#rules-input").fill('start\n"Hi"\nend');
  await page.locator("#ignore-case").check();
  await page.locator("#dot-all").check();
  await page.getByRole("button", { name: "Read a complex artifact manifest" }).press("Enter");
  await expect(feedback).toBeVisible();
  await expect(feedback).toHaveText(error);
  await expect(reverse).toHaveAttribute("aria-invalid", "true");
  await expect(reverse).toHaveValue("/^(?=ab[])Hello$/u");
  await expect(reverse).toHaveAccessibleDescription(
    /An empty character class has no rule-language equivalent/,
  );
  await page.locator("#reverse-error").press("Enter");
  await expect(reverse).toBeFocused();
  expect(await reverse.evaluate((field) => [field.selectionStart, field.selectionEnd])).toEqual([
    7, 8,
  ]);
  await expect(page.locator('#test-list .test-row[data-result="pass"]')).toHaveCount(9);
});

test("Control and Meta Enter translate regexes without replacing edits on failure", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const rules = page.locator("#rules-input");
  const output = page.locator("#regex-output");
  for (const modifier of ["Control", "Meta"]) {
    const literal = "/^😀AB$/isu";
    await reverse.fill(literal);
    await reverse.press(`${modifier}+Enter`);
    await expect(rules).toHaveValue('start\n"😀AB"\nend');
    await expect(rules).toBeFocused();
    await expect(reverse).toHaveValue(literal);
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(output).toHaveText(literal);
    await expect(page.locator("#ignore-case")).toBeChecked();
    await expect(page.locator("#dot-all")).toBeChecked();
    await page.locator("#test-list textarea").first().fill("😀ab");
    await expect(page.locator("#test-list .test-result").first()).toHaveText(
      '✓ Matched "😀ab" at 0',
    );
    await reverse.fill("/^(?=😀ab[])😀AB$/isu");
    await reverse.press(`${modifier}+Enter`);
    await expect(reverse).toBeFocused();
    await expect(reverse).toHaveValue("/^(?=😀ab[])😀AB$/isu");
    await expect(reverse).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#reverse-feedback")).toContainText(
      "An empty character class has no rule-language equivalent",
    );
    await expect(rules).toHaveValue('start\n"😀AB"\nend');
    await expect(output).toHaveText(literal);
    await expect(page.locator("#ignore-case")).toBeChecked();
    await expect(page.locator("#dot-all")).toBeChecked();
    await expect(page.locator("#copy-button")).toBeEnabled();
  }
  await expect(page.locator("#reverse-button")).toHaveAttribute(
    "aria-keyshortcuts",
    "Control+Enter Meta+Enter",
  );
  await expect(reverse).toHaveAccessibleDescription(/Ctrl\/Cmd \+ Enter/);
});

test("ordinary Enter, extra modifiers and IME composition do not translate regexes", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const rules = await page.locator("#rules-input").inputValue();
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  await reverse.fill("/^OTHER$/u");
  const composing = await reverse.evaluate((field) => {
    const event = new KeyboardEvent("keydown", {
      key: "Enter",
      ctrlKey: true,
      isComposing: true,
      bubbles: true,
      cancelable: true,
    });
    field.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(composing).toBe(false);
  await expect(reverse).toHaveValue("/^OTHER$/u");
  for (const key of [
    "Enter",
    "Shift+Enter",
    "Control+Shift+Enter",
    "Meta+Shift+Enter",
    "Control+Alt+Enter",
  ]) {
    await reverse.press(key);
    await expect(page.locator("#rules-input")).toHaveValue(rules);
    await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
    await expect(page.locator("#reverse-feedback")).toBeHidden();
  }
  expect(await reverse.inputValue()).toContain("\n");
});

test("leading-zero code-point escapes translate and match in the workshop", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const editor = page.locator("#rules-input");
  const sample = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  for (const [literal, rules, output, mode, positive, detail, negative] of [
    [
      String.raw`/^\u{00000041}$/u`,
      'start\n"A"\nend',
      "/^A$/u",
      "full",
      "A",
      '✓ Matched "A" at 0',
      "B",
    ],
    [
      String.raw`/^[\u{00000041}X]{2}$/isu`,
      'start\n2 one of: "A", "X"\nend',
      "/^[AX]{2}$/isu",
      "full",
      "ax",
      '✓ Matched "ax" at 0',
      "AB",
    ],
    [
      String.raw`/^(?:\u{0001f600}A){2}$/imu`,
      'line start\n2 "😀A"\nline end',
      "/^(?:😀A){2}$/imu",
      "search",
      "\n😀a😀a\n",
      '✓ Matched "😀a😀a" at 1',
      "😀A",
    ],
  ]) {
    await reverse.fill(literal);
    await page.locator("#reverse-button").click();
    await expect(reverse).toHaveValue(literal);
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(editor).toHaveValue(rules);
    await expect(editor).toBeFocused();
    await expect(page.locator("#regex-output")).toHaveText(output);
    await page.locator("#match-mode").selectOption(mode);
    await sample.fill(positive);
    await expect(result).toHaveText(detail);
    await sample.fill(negative);
    await expect(result).toHaveText("! No match");
  }
});

test("the browser API accepts a genuine regex from an iframe without changing its state", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  const results = await page.evaluate(async () => {
    const { compile, regexToRules, toRegExp } = await import("/index.js");
    const frame = document.createElement("iframe");
    frame.hidden = true;
    document.body.append(frame);
    const clone = window.structuredClone;
    window.structuredClone = () => {
      throw new Error("Regex serialization must not run during translation");
    };
    try {
      const original = new frame.contentWindow.RegExp("^😀[A-Z]{2}$", "imsu");
      original.lastIndex = 7;
      const translated = regexToRules(original);
      for (const name of [
        "source",
        "flags",
        "unicode",
        "ignoreCase",
        "multiline",
        "dotAll",
        Symbol.match,
      ]) {
        Object.defineProperty(original, name, {
          get() {
            throw new Error("Overridden metadata was read");
          },
        });
      }
      Object.freeze(original);
      const translatedWithOverrides = regexToRules(original);
      const rebuilt = toRegExp(compile(translated.rules, { flags: translated.flags }));
      let rejectedLookalike = false;
      try {
        regexToRules({ source: "a", flags: "u", unicode: true, [Symbol.toStringTag]: "RegExp" });
      } catch (error) {
        rejectedLookalike = error instanceof TypeError;
      }
      return {
        localInstance: original instanceof RegExp,
        lastIndex: original.lastIndex,
        translated,
        translatedWithOverrides,
        source: rebuilt.source,
        flags: rebuilt.flags,
        positive: rebuilt.exec("\n😀ab\n")?.[0],
        negative: rebuilt.test("😀A"),
        rejectedLookalike,
      };
    } finally {
      window.structuredClone = clone;
      frame.remove();
    }
  });
  expect(results).toEqual({
    localInstance: false,
    lastIndex: 7,
    translated: { rules: 'line start\n"😀"\n2 uppercase letter\nline end', flags: "ims" },
    translatedWithOverrides: {
      rules: 'line start\n"😀"\n2 uppercase letter\nline end',
      flags: "ims",
    },
    source: "^😀[A-Z]{2}$",
    flags: "imsu",
    positive: "😀ab",
    negative: false,
    rejectedLookalike: true,
  });
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
});

test("equivalent letter and hex range orders become editable rules with the same matching", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const editor = page.locator("#rules-input");
  const sample = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  for (const [body, phrase, canonical, positive, negative] of [
    ["a-zA-Z", "letter", "A-Za-z", "Kſ", "A1"],
    ...["0-9a-fA-F", "A-F0-9a-f", "A-Fa-f0-9", "a-f0-9A-F", "a-fA-F0-9"].map((body) => [
      body,
      "hex digit",
      "0-9A-Fa-f",
      "0F",
      "G0",
    ]),
  ]) {
    const literal = `/^[${body}]{2,3}$/isu`;
    await reverse.fill(literal);
    await page.locator("#reverse-button").click();
    await expect(reverse).toHaveValue(literal);
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(editor).toHaveValue(`start\nbetween 2 and 3 ${phrase}\nend`);
    await expect(page.locator("#regex-output")).toHaveText(`/^[${canonical}]{2,3}$/isu`);
    await expect(page.locator("#ignore-case")).toBeChecked();
    await expect(page.locator("#dot-all")).toBeChecked();
    await sample.fill(positive);
    await expect(result).toHaveText(`✓ Matched "${positive}" at 0`);
    await sample.fill(negative);
    await expect(result).toHaveText("! No match");
  }
  await reverse.fill("/^[a-z0-9]{2}$/u");
  await page.locator("#reverse-button").click();
  await expect(reverse).toHaveAttribute("aria-invalid", "false");
  await expect(editor).toHaveValue(
    'start\n2 character class: range "a" to "z", range "0" to "9"\nend',
  );
  await sample.fill("a9");
  await expect(result).toHaveText('✓ Matched "a9" at 0');
  await expect(page.locator("#copy-button")).toBeEnabled();
});

test("literal edge hyphens translate and ranges preserve native classes", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const editor = page.locator("#rules-input");
  const button = page.locator("#reverse-button");
  const sample = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  for (const [literal, rules, source, positive, negative] of [
    [
      "/^[._-]{2,3}$/isu",
      'start\nbetween 2 and 3 one of: ".", "_", "-"\nend',
      String.raw`/^[._\-]{2,3}$/isu`,
      "._-",
      "----",
    ],
    [
      "/^[-._]+$/u",
      'start\none or more one of: "-", ".", "_"\nend',
      String.raw`/^[\-._]+$/u`,
      "-",
      "a",
    ],
    ["/^[^._-]*$/u", 'start\ntext without: ".", "_", "-"\nend', String.raw`/^[^._\-]*$/u`, "", "-"],
    ["/^[-]$/u", 'start\n"-"\nend', "/^-$/u", "-", "."],
    [
      "/^[😀-]+$/u",
      'start\none or more one of: "😀", "-"\nend',
      String.raw`/^[😀\-]+$/u`,
      "😀-",
      "a",
    ],
  ]) {
    await reverse.fill(literal);
    await button.press("Enter");
    await expect(reverse).toHaveValue(literal);
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(editor).toHaveValue(rules);
    await expect(editor).toBeFocused();
    await expect(page.locator("#regex-output")).toHaveText(source);
    await expect(page.locator("#ignore-case")).toBeChecked({ checked: literal.endsWith("isu") });
    await expect(page.locator("#dot-all")).toBeChecked({ checked: literal.endsWith("isu") });
    await sample.fill(positive);
    await expect(result).toHaveText(`✓ Matched ${JSON.stringify(positive)} at 0`);
    await sample.fill(negative);
    await expect(result).toHaveText("! No match");
  }
  for (const literal of ["/^[a-c-]+$/u", "/^[--a]+$/u", "/^[---]+$/u"]) {
    await reverse.fill(literal);
    await button.press("Enter");
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(editor).toHaveValue(/character class: range/u);
    await sample.fill("-");
    await expect(result).toHaveText('✓ Matched "-" at 0');
    await expect(page.locator("#copy-button")).toBeEnabled();
  }
});

test("control-letter escapes become visible rules and invalid control escapes preserve edits", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const editor = page.locator("#rules-input");
  const button = page.locator("#reverse-button");
  const original = await editor.inputValue();
  for (const literal of [String.raw`/^\c0$/u`, String.raw`/^[\c_]$/u`, String.raw`/^\cK$/u`]) {
    await reverse.fill(literal);
    await button.press("Enter");
    await expect(reverse).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#reverse-feedback")).toHaveText(
      "That is not a valid JavaScript regex literal.",
    );
    await expect(editor).toHaveValue(original);
  }
  const sample = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  for (const [literal, rules, source, positive, negative] of [
    [String.raw`/^\cJ{2}$/isu`, 'start\n2 "\\n"\nend', String.raw`/^\n{2}$/isu`, "\n\n", "JJ"],
    [
      String.raw`/^[\ciX]+$/u`,
      'start\none or more one of: "\\t", "X"\nend',
      String.raw`/^[\tX]+$/u`,
      "\tX",
      "iX",
    ],
    [
      String.raw`/^(?:\cJx){2}$/u`,
      'start\n2 "\\nx"\nend',
      String.raw`/^(?:\nx){2}$/u`,
      "\nx\nx",
      "JxJx",
    ],
  ]) {
    await reverse.fill(literal);
    await button.press("Enter");
    await expect(reverse).toHaveValue(literal);
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(editor).toHaveValue(rules);
    await expect(editor).toBeFocused();
    await expect(page.locator("#regex-output")).toHaveText(source);
    await expect(page.locator("#ignore-case")).toBeChecked({ checked: literal.endsWith("isu") });
    await expect(page.locator("#dot-all")).toBeChecked({ checked: literal.endsWith("isu") });
    await sample.fill(positive);
    await expect(result).toHaveText(`✓ Matched ${JSON.stringify(positive)} at 0`);
    await sample.fill(negative);
    await expect(result).toHaveText("! No match");
  }
});

test("alternation imports editable choices and still distinguishes a literal pipe", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  const rules = page.locator("#rules-input");
  await rules.fill("start\n3 digits\nend");
  await page.locator("#ignore-case").check();
  await page.locator("#dot-all").check();
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const button = page.locator("#reverse-button");
  for (const literal of ["/^a|b$/u", "/^(?:😀|b)$/u", String.raw`/^a\|b|c$/u`]) {
    await reverse.fill(literal);
    await button.press("Enter");
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(rules).toHaveValue(/either \{/u);
    await expect(rules).toBeFocused();
    await expect(page.locator("#ignore-case")).not.toBeChecked();
    await expect(page.locator("#dot-all")).not.toBeChecked();
    const result = compile(await rules.inputValue());
    await expect(page.locator("#regex-output")).toHaveText(`/${result.source}/${result.flags}`);
    await expect(page.locator("#copy-button")).toBeEnabled();
  }
  await reverse.fill(String.raw`/^a\|b$/u`);
  await button.press("Enter");
  await expect(reverse).toHaveAttribute("aria-invalid", "false");
  await expect(rules).toHaveValue('start\n"a|b"\nend');
  await expect(rules).toBeFocused();
  await expect(page.locator("#ignore-case")).not.toBeChecked();
  await expect(page.locator("#dot-all")).not.toBeChecked();
  await expect(page.locator("#regex-output")).toHaveText(String.raw`/^a\|b$/u`);
  const sample = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  await sample.fill("a|b");
  await expect(result).toHaveText('✓ Matched "a|b" at 0');
  await sample.fill("ab");
  await expect(result).toHaveText("! No match");
});

test("reverse output limits explain the expansion, preserve edits and recover", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const editor = page.locator("#rules-input");
  await editor.fill("start\n3 digits\nend");
  await page.locator("#ignore-case").check();
  await page.locator("#dot-all").check();
  await expect(page.locator("#regex-output")).toHaveText("/^\\d{3}$/isu");
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const feedback = page.locator("#reverse-feedback");
  for (const [source, limit] of [
    [String.raw`\d`.repeat(201), "200 lines"],
    [`${"A\u202e".repeat(2340)}BCD`, "16384 UTF-16 code units"],
  ]) {
    const literal = `/${source}/u`;
    await reverse.fill(literal);
    await expect(feedback).toBeHidden();
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await page.locator("#reverse-button").click();
    await expect(reverse).toHaveAttribute("aria-invalid", "true");
    await expect(feedback).toHaveText(
      `Column 1: Translated rules cannot exceed ${limit}. Simplify the regex so its translated rules fit these limits.`,
    );
    await expect(reverse).toHaveAccessibleDescription(
      new RegExp(`Translated rules cannot exceed ${limit}`),
    );
    await expect(reverse).toHaveValue(literal);
    await expect(editor).toHaveValue("start\n3 digits\nend");
    await expect(page.locator("#ignore-case")).toBeChecked();
    await expect(page.locator("#dot-all")).toBeChecked();
    await expect(page.locator("#regex-output")).toHaveText("/^\\d{3}$/isu");
    await expect(page.locator("#copy-button")).toBeEnabled();
  }
  await reverse.fill(String.raw`/^\d{2}$/u`);
  await page.locator("#reverse-button").click();
  await expect(feedback).toHaveText("Translated. Review the rules and test your examples.");
  await expect(reverse).toHaveAttribute("aria-invalid", "false");
  await expect(editor).toHaveValue("start\n2 digit\nend");
  await expect(editor).toBeFocused();
  await expect(page.locator("#ignore-case")).not.toBeChecked();
  await expect(page.locator("#dot-all")).not.toBeChecked();
  const example = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  await example.fill("12");
  await expect(result).toHaveText('✓ Matched "12" at 0');
  await example.fill("1");
  await expect(result).toHaveText("! No match");
});

test("regex literals require escaped line breaks and recover without losing edits", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const editor = page.locator("#rules-input");
  await editor.fill("start\n3 digits\nend");
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const feedback = page.locator("#reverse-feedback");
  const message = "Escape line breaks inside a regex literal, such as `\\n`.";
  for (const separator of ["\n", "\r", "\r\n", "\u2028", "\u2029"]) {
    for (const source of [`a${separator}b`, `[a${separator}b]`, `a\\${separator}b`]) {
      await reverse.fill(`/${source}/u`);
      const original = await reverse.inputValue();
      await page.locator("#reverse-button").click();
      await expect(feedback).toHaveText(message);
      await expect(reverse).toHaveAttribute("aria-invalid", "true");
      await expect(reverse).toHaveAccessibleDescription(
        /Escape line breaks inside a regex literal/,
      );
      await expect(reverse).toHaveValue(original);
      await expect(editor).toHaveValue("start\n3 digits\nend");
      await expect(page.locator("#regex-output")).toHaveText("/^\\d{3}$/u");
      await expect(page.locator("#copy-button")).toBeEnabled();
    }
  }
  const example = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  for (const [literal, rules, sample] of [
    [String.raw`/^a\nb$/u`, 'start\n"a\\nb"\nend', "a\nb"],
    [String.raw`/^[a\nb]$/u`, 'start\none of: "a", "\\n", "b"\nend', "\n"],
    [String.raw`/^a\u2028b$/u`, 'start\n"a\\u2028b"\nend', "a\u2028b"],
    [String.raw`/^a\u2029b$/u`, 'start\n"a\\u2029b"\nend', "a\u2029b"],
  ]) {
    await reverse.fill(`\n ${literal} \n`);
    await page.locator("#reverse-button").click();
    await expect(feedback).toHaveText("Translated. Review the rules and test your examples.");
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(editor).toHaveValue(rules);
    await example.fill(sample);
    await expect(result).toContainText("✓ Matched");
    await example.fill("ab");
    await expect(result).toHaveText("! No match");
  }
});

test("reverse translation keeps escaped emoji whole while testing examples", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  await page.locator("#reverse-translator summary").click();
  await page
    .getByRole("textbox", { name: "JavaScript regex literal", exact: true })
    .fill(String.raw`/^[\uD83D\uDE00]{2}$/u`);
  await page.getByRole("button", { name: "Translate to rules", exact: true }).click();
  await expect(page.locator("#rules-input")).toHaveValue('start\n2 "😀"\nend');
  await expect(page.locator("#regex-output")).toHaveText("/^😀{2}$/u");
  const example = page.locator("#test-list textarea").first();
  const feedback = page.locator("#test-list .test-result").first();
  await example.fill("😀😀");
  await expect(feedback).toHaveText('✓ Matched "😀😀" at 0');
  await example.fill("😀");
  await expect(feedback).toHaveText("! No match");
});

async function openBeforeWorkshopAppLoads(page) {
  let release;
  await page.route("**/web/app.js*", async (route) => {
    await new Promise((resolve) => {
      release = resolve;
    });
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  await expect.poll(() => typeof release).toBe("function");
  return release;
}

test("trailing list commas select the separator and recover without changing character data", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.locator("#rules-input");
  for (const prefix of ["one of:", "none of:", "text without:", "between 2 and 4 one of:"]) {
    const line = `  ${prefix} "😀", ",",`;
    const rules = `start\n${line}   \nend`;
    await editor.fill(rules);
    await expect(page.locator("#diagnostic")).toContainText(
      `Line 2, column ${line.lastIndexOf(",") + 1}: A character list cannot end with a comma.`,
    );
    await expect(page.locator("#copy-button")).toBeDisabled();
    await page.getByRole("button", { name: "Go to error", exact: true }).click();
    await expect(editor).toBeFocused();
    const position = rules.lastIndexOf(",");
    expect(
      await editor.evaluate((field) => [
        field.selectionStart,
        field.selectionEnd,
        field.value.slice(field.selectionStart, field.selectionEnd),
      ]),
    ).toEqual([position, position + 1, ","]);
    await editor.press("Backspace");
    await expect(editor).toHaveValue(rules.slice(0, position) + rules.slice(position + 1));
    await expect(page.locator("#diagnostic")).toBeHidden();
    await expect(editor).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#copy-button")).toBeEnabled();
    await expect(page.locator("#regex-output")).toContainText(
      prefix.includes("none") || prefix.includes("without") ? "[^😀,]" : "[😀,]",
    );
  }
});

test("counted sequences explain replacement items and recover with preserved bounds", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.locator("#rules-input");
  const first = page.locator("#test-list textarea").first();
  const feedback = page.locator("#test-list .test-result").first();
  for (const [sequence, item, hint, source] of [
    [
      "any text",
      "any character",
      "Use counts with `any character`, such as `3 any character`.",
      ".{2,4}",
    ],
    [
      "text without: a, b",
      "none of: a, b",
      "Use counts with `none of:`, such as `3 none of: a, b`.",
      "[^ab]{2,4}",
    ],
  ]) {
    await editor.fill(`start\nbetween 2 and 4 ${sequence}\nend`);
    await expect(page.locator("#diagnostic")).toContainText(
      "Line 2, column 17: This rule already matches a sequence.",
    );
    await expect(page.locator("#diagnostic")).toContainText(hint);
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#copy-button")).toBeDisabled();
    await editor.fill(`start\nbetween 2 and 4 ${item}\nend`);
    await expect(page.locator("#regex-output")).toHaveText(`/^${source}$/u`);
    await expect(page.locator("#diagnostic")).toBeHidden();
    await expect(editor).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#copy-button")).toBeEnabled();
    await first.fill("😀😀");
    await expect(feedback).toHaveText('✓ Matched "😀😀" at 0');
    await first.fill("ccccc");
    await expect(feedback).toHaveText("! No match");
    await first.fill("aba");
    await expect(feedback).toHaveText(
      sequence === "any text" ? '✓ Matched "aba" at 0' : "! No match",
    );
  }
});

test("mixed anchors preserve absolute and line boundaries and recover from duplicate anchors", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.locator("#rules-input");
  const first = page.locator("#test-list textarea").first();
  const feedback = page.locator("#test-list .test-result").first();
  await page.locator("#match-mode").selectOption("search");
  for (const [start, end, source, accepted, rejected] of [
    ["start", "line end", String.raw`^(?<![\s\S])\d{3}$`, "123\nrest", "rest\n123"],
    ["line start", "end", String.raw`^\d{3}$(?![\s\S])`, "rest\n123", "123\nrest"],
  ]) {
    const rules = `${start}\n3 digits\n${end}\n${end}`;
    await editor.fill(rules);
    await expect(page.locator("#diagnostic")).toContainText(
      "Line 4, column 1: Use only one end anchor.",
    );
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#copy-button")).toBeDisabled();
    await page.getByRole("button", { name: "Go to error", exact: true }).click();
    await expect(editor).toBeFocused();
    const position = rules.lastIndexOf(end);
    expect(await editor.evaluate((field) => [field.selectionStart, field.selectionEnd])).toEqual([
      position,
      position + 1,
    ]);
    await editor.fill(`${start}\n3 digits\n${end}`);
    await expect(page.locator("#regex-output")).toHaveText(`/${source}/mu`);
    await expect(page.locator("#diagnostic")).toBeHidden();
    await expect(editor).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#copy-button")).toBeEnabled();
    await first.fill("123");
    await expect(feedback).toHaveText('✓ Matched "123" at 0');
    await first.fill(accepted);
    await expect(feedback).toHaveText(`✓ Matched "123" at ${accepted.indexOf("123")}`);
    await first.fill(rejected);
    await expect(feedback).toHaveText("! No match");
  }
});

test("example testing uses the newline-normalized text displayed by native fields", async ({
  page,
}) => {
  await page.route("**/product-scenarios.json*", async (route) => {
    const response = await route.fetch();
    const recipes = await response.json();
    recipes.find(({ id }) => id === "filename-shape").negative.push("a\r\nb.txt");
    await route.fulfill({ response, json: recipes });
  });
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      postMessage(payload) {
        window.lastExampleTexts = payload.cases.map(({ text }) => text);
        super.postMessage(payload);
      }
    };
  });
  await page.goto("/?example=filename-shape");
  await expect(page.locator("#test-summary")).toHaveText("21 of 21 examples behave as expected");
  const inputs = page.locator("#test-list textarea");
  await expect(inputs.last()).toHaveValue("a\nb.txt");
  expect(await page.evaluate(() => window.lastExampleTexts)).toEqual(
    await inputs.evaluateAll((fields) => fields.map((field) => field.value)),
  );
  const field = page.getByRole("textbox", { name: "Example 15 string", exact: true });
  await expect(field).toHaveValue("a\nb.txt");
  await page.locator("#rules-input").fill('start\n"a\\nb.txt"\nend');
  await expect(page.locator("#test-list .test-result").nth(14)).toHaveText(
    '! Matched "a\\nb.txt" at 0',
  );
  await page
    .getByRole("combobox", { name: "Expected match result for example 15", exact: true })
    .selectOption("true");
  await expect(page.locator("#test-list .test-result").nth(14)).toHaveText(
    '✓ Matched "a\\nb.txt" at 0',
  );
  await page.locator("#add-example").click();
  await expect(page.locator("#test-list .test-result").nth(14)).toHaveText(
    '✓ Matched "a\\nb.txt" at 0',
  );
  expect(await page.evaluate(() => window.lastExampleTexts)).toEqual(
    await inputs.evaluateAll((fields) => fields.map((field) => field.value)),
  );
  await page.getByRole("button", { name: "Remove example 1", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Example 14 string", exact: true })).toHaveValue(
    "a\nb.txt",
  );
  await expect(page.locator("#test-list .test-result").nth(13)).toHaveText(
    '✓ Matched "a\\nb.txt" at 0',
  );
  expect(await page.evaluate(() => window.lastExampleTexts)).toEqual(
    await inputs.evaluateAll((fields) => fields.map((field) => field.value)),
  );
  await page.locator('[data-scenario="filename-shape"]').click();
  await expect(page.locator("#test-summary")).toHaveText("21 of 21 examples behave as expected");
  expect(await page.evaluate(() => window.lastExampleTexts)).toEqual(
    await inputs.evaluateAll((fields) => fields.map((field) => field.value)),
  );
});

test("spaces explains whitespace, supports count overrides and recovers from unsupported syntax", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedPattern = text;
        },
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.locator("#rules-input");
  const first = page.locator("#test-list textarea").first();
  const feedback = page.locator("#test-list .test-result").first();
  await editor.fill("start\nspaces\nend");
  await expect(page.locator("#regex-output")).toHaveText("/^\\s+$/u");
  await expect(page.locator("#trace-list")).toContainText(
    "One or more whitespace characters, including line breaks.",
  );
  await first.fill(" \t\n");
  await expect(feedback).toContainText("✓ Matched");
  await first.fill("");
  await expect(feedback).toHaveText("! No match");
  await editor.fill("start\nbetween 0 and 2 spaces\nend");
  await expect(page.locator("#regex-output")).toHaveText("/^\\s{0,2}$/u");
  await expect(feedback).toHaveText('✓ Matched "" at 0');
  await first.fill("\t\t\t");
  await expect(feedback).toHaveText("! No match");
  await editor.fill("spaces 3 times");
  await expect(page.locator("#diagnostic")).toContainText(
    "Use `space` for one whitespace character or `spaces` for one or more, including line breaks.",
  );
  await expect(page.locator("#copy-button")).toBeDisabled();
  await editor.fill("start\n3 spaces\nend");
  await expect(page.locator("#regex-output")).toHaveText("/^\\s{3}$/u");
  await expect(page.locator("#diagnostic")).toBeHidden();
  await expect(feedback).toContainText("✓ Matched");
  await page.locator("#copy-button").click();
  await expect(page.locator("#copy-button")).toContainText("Copied");
  expect(await page.evaluate(() => window.copiedPattern)).toBe("/^\\s{3}$/u");
  const opened = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Read the syntax ↗", exact: true }).click();
  const guide = await opened;
  await expect(guide.getByRole("row").filter({ hasText: /^spaces/u })).toContainText(
    "One or more JavaScript whitespace characters, including tabs and line breaks",
  );
});

test("filename shape teaches exclusions, Unicode bounds and editable extensions", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedPattern = text;
        },
      },
    });
  });
  await page.goto("/?example=filename-shape");
  const recipe = scenarios.find(({ id }) => id === "filename-shape");
  const editor = page.locator("#rules-input");
  await expect(editor).toHaveValue(recipe.rules);
  await expect(page.locator("#recipe-note")).toHaveText(recipe.note);
  await expect(page.locator("#trace-list")).toContainText("Between 1 and 64 times (inclusive).");
  await expect(page.locator("#test-summary")).toHaveText("20 of 20 examples behave as expected");
  const first = page.locator("#test-list textarea").first();
  await first.fill(`${"📄".repeat(64)}.txt`);
  await expect(page.locator("#test-list .test-result").first()).toContainText("✓ Matched");
  await first.fill(`${"📄".repeat(65)}.txt`);
  await expect(page.locator("#test-list .test-result").first()).toHaveText("! No match");
  await editor.fill(recipe.rules.replace('".txt"', '".md"'));
  await expect(page.locator("#recipe-note")).toBeHidden();
  await expect(page.locator("#regex-output")).toHaveText(
    `/${recipe.source.replace("txt$", "md$")}/u`,
  );
  await first.fill("report.md");
  await expect(page.locator("#test-list .test-result").first()).toHaveText(
    '✓ Matched "report.md" at 0',
  );
  await page.locator("#copy-button").click();
  await expect(page.locator("#copy-button")).toContainText("Copied");
  expect(await page.evaluate(() => window.copiedPattern)).toBe(
    `/${recipe.source.replace("txt$", "md$")}/u`,
  );
  await page.locator('[data-scenario="filename-shape"]').click();
  await expect(editor).toHaveValue(recipe.rules);
  await expect(page.locator("#recipe-note")).toBeVisible();
  await expect(page.locator("#test-summary")).toHaveText("20 of 20 examples behave as expected");
});

test("empty literals explain how to match empty input and recover", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.locator("#rules-input");
  for (const rules of ['""', '\n  start 3 ""', 'between 0 and 1 ""']) {
    await editor.fill(rules);
    await expect(page.locator("#diagnostic")).toContainText("A literal cannot be empty.");
    await expect(page.locator("#diagnostic")).toContainText(
      "Use `start` and `end` on separate lines to match an empty string.",
    );
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#copy-button")).toBeDisabled();
    await page.getByRole("button", { name: "Go to error", exact: true }).click();
    const position = rules.indexOf('""');
    expect(await editor.evaluate((input) => [input.selectionStart, input.selectionEnd])).toEqual([
      position,
      position + 1,
    ]);
  }
  await editor.fill("start\nend");
  await expect(page.locator("#regex-output")).toHaveText("/^$/u");
  await expect(page.locator("#diagnostic")).toBeHidden();
  await expect(editor).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#copy-button")).toBeEnabled();
  await page.locator("#test-list textarea").first().fill("");
  await expect(page.locator("#test-summary")).toHaveText(
    "4 of 4 examples behave as expected. Example 1 matches the expected result.",
  );
  await expect(page.locator("#test-list .test-result").first()).toHaveText('✓ Matched "" at 0');
  await page.locator("#test-list textarea").first().fill("\n");
  await expect(page.locator("#test-list .test-result").first()).toHaveText("! No match");
});

test("phone shape teaches the optional modifier and supports requiring its literal", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedPattern = text;
        },
      },
    });
  });
  await page.goto("/?example=phone-shape");
  const editor = page.locator("#rules-input");
  const rules = 'start\noptional "+"\nbetween 7 and 15 digits\nend';
  await expect(editor).toHaveValue(rules);
  await expect(page.locator("#recipe-note")).toContainText(
    "check country rules and number validity separately",
  );
  await expect(page.locator("#trace-list")).toContainText('Literal text "+". Optional.');
  await expect(page.locator("#test-summary")).toHaveText("17 of 17 examples behave as expected");
  await editor.fill(rules.replace('optional "+"\n', '"+"\n'));
  await expect(page.locator("#recipe-note")).toBeHidden();
  await expect(page.locator("#regex-output")).toHaveText("/^\\+\\d{7,15}$/u");
  await expect(page.locator("#test-summary")).toHaveText("15 of 17 examples behave as expected");
  for (const index of [1, 3]) {
    await page.locator("#test-list select").nth(index).selectOption("false");
  }
  await expect(page.locator("#test-summary")).toHaveText("17 of 17 examples behave as expected");
  await page.locator("#copy-button").click();
  await expect(page.locator("#copy-button")).toContainText("Copied");
  expect(await page.evaluate(() => window.copiedPattern)).toBe("/^\\+\\d{7,15}$/u");
  await page.locator('[data-scenario="phone-shape"]').click();
  await expect(editor).toHaveValue(rules);
  await expect(page.locator("#recipe-note")).toBeVisible();
  await expect(page.locator("#regex-output")).toHaveText("/^\\+?\\d{7,15}$/u");
  await expect(page.locator("#test-summary")).toHaveText("17 of 17 examples behave as expected");
});

for (const scenario of scenarios) {
  test(`${scenario.id} loads the same pattern and preserves every sample`, async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL).origin;
    const browserErrors = [];
    const remoteRequests = [];
    const failedResponses = [];
    const unversionedAssets = [];
    page.on("pageerror", (error) => browserErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") browserErrors.push(message.text());
    });
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.origin !== origin) remoteRequests.push(request.url());
      if (/\.(?:css|html|js|json|svg)$/u.test(url.pathname) && !url.searchParams.has("v")) {
        unversionedAssets.push(url.pathname);
      }
    });
    page.on("response", (response) => {
      if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.url()}`);
    });

    await page.goto(`/?example=${scenario.id}`);
    await expect(page.locator(".local-indicator")).toHaveText("Rules stay local");
    await expect(page.locator("noscript")).toBeHidden();
    await expect(page.locator("#rules-input")).toHaveValue(scenario.rules);
    await expect(page.locator("#recipe-note")).toBeVisible();
    await expect(page.locator("#recipe-note")).toHaveText(scenario.note);
    await expect(page.locator("#rules-input")).toHaveAccessibleDescription(
      `A controlled language, not a free-form prompt. Read the syntax ↗ · Complex examples ↗ ${scenario.note}`,
    );
    await expect(page.locator("#recipe-count")).toHaveText(
      `01—${String(scenarios.length).padStart(2, "0")}`,
    );
    const segments = compile(scenario.rules, { flags: scenario.flags }).segments;
    const trace = page.locator("#trace-list button");
    await expect(trace).toHaveCount(segments.length);
    for (const [index, segment] of segments.entries()) {
      await expect(trace.nth(index)).toHaveAccessibleName(
        `Rule on line ${segment.line}: ${segment.explanation} Select source line.`,
      );
    }
    if (scenario.id === "excluded-characters") {
      await expect(page.locator("#trace-list")).toContainText(
        'Longest text without "a", "b", "c", "d".',
      );
    }
    if (scenario.id === "line-rule") {
      await expect(page.locator("#trace-list")).toContainText(
        "Longest text up to the next rule, excluding line breaks.",
      );
      await expect(page.locator("#trace-list")).toContainText("Exactly 3 digits (0–9).");
    }
    if (scenario.id === "hex-color") {
      await expect(page.locator("#trace-list")).toContainText(
        "Exactly 6 hexadecimal digits (0–9, A–F, a–f).",
      );
    }
    if (scenario.id === "invoice-number") {
      await expect(page.locator("#trace-list")).toContainText(
        "Between 2 and 6 digits (0–9), inclusive.",
      );
    }
    if (scenario.id === "username-shape") {
      await expect(page.locator("#trace-list")).toContainText("One ASCII letter (A–Z, a–z).");
      await expect(page.locator("#trace-list")).toContainText(
        "Between 2 and 15 times (inclusive).",
      );
    }
    await expect(page.locator("#regex-output")).toHaveText(`/${scenario.source}/${scenario.flags}`);
    await expect(page.locator("#test-summary")).toHaveText(
      `${scenario.positive.length + scenario.negative.length} of ${scenario.positive.length + scenario.negative.length} examples behave as expected`,
    );
    await expect(page.locator("#match-mode")).toHaveValue(scenario.matchMode);
    const visibleSamples = await page
      .locator("#test-list textarea")
      .evaluateAll((elements) => elements.map((element) => element.value));
    // Textareas normalize CR and CRLF to LF; matching still uses the complete value.
    expect(visibleSamples).toEqual(
      [...scenario.positive, ...scenario.negative].map((sample) => sample.replace(/\r\n?/gu, "\n")),
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.setViewportSize({ width: 320, height: page.viewportSize().height });
    await expect(page.locator("#recipe-note")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    expect(browserErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
    expect(remoteRequests).toEqual([]);
    expect(unversionedAssets).toEqual([]);
  });
}

test("time shape explains its limits and supports editing, expectation changes and copying", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copiedPattern = text;
        },
      },
    });
  });
  await page.goto("/?example=time-shape");
  const scenario = scenarios.find(({ id }) => id === "time-shape");
  const count = scenario.positive.length + scenario.negative.length;
  const editor = page.locator("#rules-input");
  await expect(editor).toHaveValue(scenario.rules);
  await expect(page.locator("#recipe-note")).toHaveText(scenario.note);
  await expect(page.locator("#trace-list")).toContainText("Exactly 2 digits (0–9).");
  await page.locator("#test-list textarea").first().fill("25:99");
  await expect(page.locator("#test-summary")).toHaveText(
    `${count} of ${count} examples behave as expected. Example 1 matches the expected result.`,
  );
  await page.locator("#copy-button").click();
  await expect(page.locator("#copy-button")).toContainText("Copied");
  expect(await page.evaluate(() => window.copiedPattern)).toBe("/^\\d{2}:\\d{2}$/u");
  const edited = scenario.rules.replace("2 digits", "between 1 and 2 digits");
  await editor.fill(edited);
  await expect(page.locator("#recipe-note")).toBeHidden();
  await expect(page.locator("#regex-output")).toHaveText("/^\\d{1,2}:\\d{2}$/u");
  await expect(page.locator("#test-summary")).toHaveText(
    `${count - 1} of ${count} examples behave as expected`,
  );
  const firstNegative = scenario.positive.length;
  await expect(page.locator("#test-list textarea").nth(firstNegative)).toHaveValue("9:30");
  await page.locator("#test-list select").nth(firstNegative).selectOption("true");
  await expect(page.locator("#test-summary")).toHaveText(
    `${count} of ${count} examples behave as expected`,
  );
  await expect(editor).toHaveValue(edited);
  await page.locator("#copy-button").click();
  await expect(page.locator("#copy-button")).toContainText("Copied");
  expect(await page.evaluate(() => window.copiedPattern)).toBe("/^\\d{1,2}:\\d{2}$/u");
  await page.locator('[data-scenario="time-shape"]').click();
  await expect(editor).toHaveValue(scenario.rules);
  await expect(page.locator("#recipe-note")).toHaveText(scenario.note);
  await expect(page.locator("#test-list textarea").first()).toHaveValue("09:30");
  await expect(page.locator("#test-summary")).toHaveText(
    `${count} of ${count} examples behave as expected`,
  );
});

test("unsupported quote styles explain the required delimiters and recover after repair", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const editor = page.locator("#rules-input");
  for (const [opening, closing] of [
    ["'", "'"],
    ["`", "`"],
    ["“", "”"],
    ["‘", "’"],
  ]) {
    for (const [prefix, letter, source, selectionLength] of [
      ["start ", "A", "^ABC\\d{3}$", 1],
      ["start\none of: ", "A", "^[A]BC\\d{3}$", 3],
      ["start\nnone of: ", "B", "^[^B]BC\\d{3}$", 3],
      ["start\ntext without: ", "B", "^[^B]*BC\\d{3}$", 3],
    ]) {
      const value = opening + letter + closing;
      const rules = `${prefix}${value}\n"BC"\n3 digits\nend`;
      await editor.fill(rules);
      await expect(page.locator("#diagnostic")).toContainText(
        'Use JSON double quotes for quoted text, such as `"A"`.',
      );
      await expect(page.locator("#regex-output")).toHaveText("No pattern generated");
      await expect(page.locator("#copy-button")).toBeDisabled();
      await expect(editor).toHaveAttribute("aria-invalid", "true");
      await page.getByRole("button", { name: "Go to error", exact: true }).press("Enter");
      await expect(editor).toBeFocused();
      await expect(editor).toHaveValue(rules);
      expect(
        await editor.evaluate((element) => [element.selectionStart, element.selectionEnd]),
      ).toEqual([rules.indexOf(value), rules.indexOf(value) + selectionLength]);
      await editor.fill(rules.replace(value, JSON.stringify(letter)));
      await expect(page.locator("#regex-output")).toHaveText(`/${source}/u`);
      await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
      await expect(page.locator("#diagnostic")).toBeHidden();
      await expect(editor).toHaveAttribute("aria-invalid", "false");
      await expect(page.locator("#copy-button")).toBeEnabled();
    }
  }
});

test("editing rules reports errors without stale output and recovers", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.getByRole("textbox", { name: "Write your rules" });
  await editor.fill("alphanumeric character");
  await expect(page.locator("#diagnostic")).toContainText(
    'Unsupported rule: "alphanumeric character".',
  );
  await expect(page.locator("#diagnostic")).toContainText(
    "Try `line start`, `any text` or `3 digits`.",
  );
  await expect(page.locator("#regex-output")).toHaveText("No pattern generated");
  await editor.fill("a digit");
  await expect(page.locator("#regex-output")).toHaveText("/\\d/u");
  await expect(page.locator("#diagnostic")).toBeHidden();
  await editor.fill("digit\n  unsupported words");
  await expect(editor).toHaveAttribute("aria-invalid", "true");
  await expect(editor).toHaveAttribute("aria-describedby", "rules-help recipe-note diagnostic");
  await expect(page.locator("#diagnostic")).toContainText("Line 2, column 3");
  await expect(page.locator("#regex-output")).toHaveText("No pattern generated");
  await expect(page.getByRole("button", { name: /Copy regex/ })).toBeDisabled();
  await editor.fill("start\nstart\n3 digits");
  await expect(page.locator("#diagnostic")).toContainText(
    "Line 2, column 1: Use only one start anchor.",
  );
  await editor.fill("3 start");
  await expect(page.locator("#diagnostic")).toContainText(
    "Line 1, column 3: Repetition modifiers apply to items, not anchors.",
  );
  await expect(page.locator("#diagnostic")).toContainText(
    'Remove the modifier or apply it to an item, such as `3 digits` or `optional "-"`.',
  );
  await editor.fill('start "A" extra');
  await expect(page.locator("#diagnostic")).toContainText("Line 1, column 11");
  await editor.fill('3 "A"  extra');
  await expect(page.locator("#diagnostic")).toContainText("Line 1, column 8");
  await editor.fill("3 one of: a, bc");
  await expect(page.locator("#diagnostic")).toContainText("Line 1, column 14");
  await editor.fill("\n".repeat(201));
  await expect(page.locator("#diagnostic")).toContainText(
    "Line 201, column 1: Input cannot exceed 200 lines.",
  );
  await editor.fill(" ".repeat(16_385));
  await expect(page.locator("#diagnostic")).toContainText(
    "Line 1, column 16385: Rules cannot exceed 16384 UTF-16 code units.",
  );
  await editor.fill(String.raw`"bad\q"`);
  await expect(page.locator("#diagnostic")).toContainText("Line 1, column 5: Invalid JSON escape.");
  await editor.fill('start "ABC"\n3 digits\nend');
  await expect(editor).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  await expect(page.locator("#diagnostic")).toBeHidden();
  await page.locator("#ignore-case").check();
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/iu");
  await expect(page.locator("#test-summary")).toHaveText("3 of 4 examples behave as expected");
});

test("incomplete unbounded modifiers explain repairs and recover with correct matching", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const editor = page.locator("#rules-input");
  for (const [modifier, message, example] of [
    ["at least", "A minimum repetition needs a count and an item.", "at least 3 digits"],
    ["at least 3", "A repetition modifier needs an item.", "at least 3 digits"],
    ["zero or more", "A repetition modifier needs an item.", "zero or more digit"],
    ["one or more", "A repetition modifier needs an item.", "one or more digit"],
  ]) {
    await editor.fill(`  start ${modifier}`);
    await expect(page.locator("#diagnostic")).toContainText(`Line 1, column 9: ${message}`);
    await expect(page.locator("#diagnostic")).toContainText(`Use \`${example}\``);
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#copy-button")).toBeDisabled();
  }
  await page.getByRole("button", { name: "Go to error" }).click();
  await expect(editor).toBeFocused();
  expect(await editor.evaluate((element) => element.selectionStart)).toBe(8);
  expect(
    await editor.evaluate((element) =>
      element.value.slice(element.selectionStart, element.selectionEnd),
    ),
  ).toBe("o");
  await editor.fill("start\nat least 3 digits\nend");
  await expect(page.locator("#diagnostic")).toBeHidden();
  await expect(editor).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#regex-output")).toHaveText("/^\\d{3,}$/u");
  await expect(page.locator("#copy-button")).toBeEnabled();
  await page.locator("#test-list textarea").first().fill("1234");
  await expect(page.locator("#test-list .test-result").first()).toHaveText('✓ Matched "1234" at 0');
  await page.locator("#test-list textarea").first().fill("12");
  await expect(page.locator("#test-list .test-result").first()).toHaveText("! No match");
});

test("numeric count errors focus their token and recover after a valid edit", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const editor = page.locator("#rules-input");
  for (const token of ["-1", "1.5", "1e2", "٣"]) {
    await editor.fill(`start ${token} digits\nend`);
    await expect(page.locator("#diagnostic")).toContainText(
      "Line 1, column 7: Counts must be nonnegative integers.",
    );
    await expect(page.locator("#diagnostic")).toContainText("Write counts with digits 0–9 only");
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#copy-button")).toBeDisabled();
    await expect(page.locator("#regex-output")).toHaveText("No pattern generated");
  }
  await page.getByRole("button", { name: "Go to error" }).click();
  await expect(editor).toBeFocused();
  expect(await editor.evaluate((element) => element.selectionStart)).toBe(6);
  expect(
    await editor.evaluate((element) =>
      element.value.slice(element.selectionStart, element.selectionEnd),
    ),
  ).toBe("٣");
  await editor.fill("start 3");
  await expect(page.locator("#diagnostic")).toContainText(
    "Line 1, column 7: A count needs an item.",
  );
  await expect(page.locator("#diagnostic")).toContainText(
    "Use `3 digits`, with the count before the item.",
  );
  await editor.fill("start 3 +2 digits\nend");
  await expect(page.locator("#diagnostic")).toContainText(
    "Line 1, column 9: Put one exact count before the instruction.",
  );
  await editor.fill('start "ABC"\n3 digits\nend');
  await expect(editor).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator("#diagnostic")).toBeHidden();
  await expect(page.locator("#copy-button")).toBeEnabled();
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
});

test("manual edits clear the recipe highlight and reselecting restores its short rules", async ({
  page,
}) => {
  await page.goto("/?example=line-rule");
  const editor = page.locator("#rules-input");
  const recipe = page.locator('[data-scenario="line-rule"]');
  await expect(recipe).toHaveAttribute("aria-current", "true");
  await editor.fill("at the beginning of a line, I am looking for any character");
  await expect(recipe).toHaveAttribute("aria-current", "false");
  await expect(page.locator("#recipe-note")).toBeHidden();
  await expect(page.locator("#recipe-note")).toBeEmpty();
  await recipe.click();
  await expect(recipe).toHaveAttribute("aria-current", "true");
  await expect(editor).toHaveValue("line start\nany text\n3 digits\nline end");
  await expect(page.locator("#recipe-note")).toBeVisible();
  await expect(page.locator("#recipe-note")).toContainText("Entire string mode");
});

test("completed checks reuse one worker across edits, options and recipes until rules become invalid", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.workerStarts = 0;
    window.workerStops = 0;
    window.Worker = class extends NativeWorker {
      constructor(...args) {
        super(...args);
        window.workerStarts += 1;
      }
      terminate() {
        window.workerStops += 1;
        super.terminate();
      }
    };
  });
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const initialStarts = await page.evaluate(() => window.workerStarts);
  expect(initialStarts).toBe(1);
  const input = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  await input.fill("ABC124");
  await expect(result).toHaveText('✓ Matched "ABC124" at 0');
  await input.fill("abc124");
  await expect(result).toHaveText("! No match");
  await page.locator("#ignore-case").check();
  await expect(result).toHaveText('✓ Matched "abc124" at 0');
  await page.locator("#dot-all").check();
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/isu");
  await expect(result).toHaveText('✓ Matched "abc124" at 0');
  await page.locator('[data-scenario="excluded-characters"]').click();
  await expect(page.locator("#regex-output")).toHaveText("/^[^abcd]*$/u");
  await expect(page.locator("#test-summary")).toHaveText("3 of 3 examples behave as expected");
  expect(await page.evaluate(() => [window.workerStarts, window.workerStops])).toEqual([1, 0]);
  await page.locator("#rules-input").fill("unsupported instructions");
  await expect(page.locator("#regex-output")).toHaveText("No pattern generated");
  expect(await page.evaluate(() => [window.workerStarts, window.workerStops])).toEqual([1, 1]);
  await page.locator('[data-scenario="excluded-characters"]').click();
  await expect(page.locator("#test-summary")).toHaveText("3 of 3 examples behave as expected");
  expect(await page.evaluate(() => [window.workerStarts, window.workerStops])).toEqual([2, 1]);
});

test("rules and options entered before the workshop app loads stay intact", async ({ page }) => {
  const release = await openBeforeWorkshopAppLoads(page);
  try {
    await expect(page.locator("#add-example")).toBeDisabled();
    const editor = page.locator("#rules-input");
    const rules = 'start "CUSTOM"\nend';
    await editor.fill(rules);
    await page.locator("#ignore-case").check();
    await page.locator("#dot-all").check();
    await page.locator("#match-mode").selectOption("search");
    release();
    await expect(page.locator("#example-list button")).toHaveCount(scenarios.length);
    await expect(editor).toHaveValue(rules);
    await expect(page.locator("#regex-output")).toHaveText("/^CUSTOM$/isu");
    await expect(page.locator("#ignore-case")).toBeChecked();
    await expect(page.locator("#dot-all")).toBeChecked();
    await expect(page.locator("#match-mode")).toHaveValue("search");
    await expect(page.locator('#example-list button[aria-current="true"]')).toHaveCount(0);
    await expect(page.locator("#recipe-note")).toBeHidden();
    await expect(page.locator("#copy-button")).toBeEnabled();
    await expect(page.locator("#add-example")).toBeEnabled();
    await page.locator("#add-example").click();
    await page.getByRole("textbox", { name: "Example 1 string", exact: true }).fill("custom");
    await expect(page.locator("#test-summary")).toHaveText(
      "1 of 1 examples behave as expected. Example 1 matches the expected result.",
    );
    await page.locator('[data-scenario="prefixed-identifier"]').click();
    await expect(editor).toHaveValue(scenarios[0].rules);
    await expect(page.locator("#ignore-case")).not.toBeChecked();
    await expect(page.locator("#dot-all")).not.toBeChecked();
    await expect(page.locator("#match-mode")).toHaveValue("full");
    await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  } finally {
    release();
  }
});

test("reverse translation waits for its handler and preserves pasted input and rules during startup", async ({
  page,
}) => {
  let releaseRecipes;
  await page.route("**/product-scenarios.json*", async (route) => {
    await new Promise((resolve) => {
      releaseRecipes = resolve;
    });
    await route.continue();
  });
  const releaseApp = await openBeforeWorkshopAppLoads(page);
  try {
    await page.locator("#reverse-translator summary").click();
    const button = page.locator("#reverse-button");
    const reverse = page.locator("#reverse-regex");
    const literal = String.raw`/^CODE\d{2}$/isu`;
    await expect(button).toBeDisabled();
    await reverse.fill(literal);
    releaseApp();
    await expect(button).toBeEnabled();
    await expect(reverse).toHaveValue(literal);
    await reverse.press("Control+Enter");
    const editor = page.locator("#rules-input");
    const rules = 'start\n"CODE"\n2 digit\nend';
    await expect(editor).toHaveValue(rules);
    await expect(editor).toBeFocused();
    await expect(page.locator("#regex-output")).toHaveText(literal);
    await expect(page.locator("#reverse-feedback")).toHaveText(
      "Translated. Review the rules and test your examples.",
    );
    await page.locator("#add-example").click();
    await page.locator("#test-list textarea").fill("code12");
    await expect(page.locator("#test-list .test-result")).toHaveText('✓ Matched "code12" at 0');
    await expect.poll(() => typeof releaseRecipes).toBe("function");
    releaseRecipes();
    await expect(page.locator("#example-list button")).toHaveCount(scenarios.length);
    await expect(editor).toHaveValue(rules);
    await expect(reverse).toHaveValue(literal);
    await expect(page.locator("#ignore-case")).toBeChecked();
    await expect(page.locator("#dot-all")).toBeChecked();
    await expect(page.locator('#example-list button[aria-current="true"]')).toHaveCount(0);
    await expect(page.locator("#test-list textarea")).toHaveCount(1);
    await expect(page.locator("#test-list textarea")).toHaveValue("code12");
    await expect(page.locator("#test-list .test-result")).toHaveText('✓ Matched "code12" at 0');
  } finally {
    releaseApp();
    releaseRecipes?.();
  }
});

test("pre-app option changes preserve empty or whitespace-only rules", async ({ page }) => {
  for (const [rules, ignoreCase, dotAll, matchMode] of [
    ["", true, false, "full"],
    ["", false, true, "full"],
    ["", false, false, "search"],
    [" \n\t", false, false, "full"],
  ]) {
    const release = await openBeforeWorkshopAppLoads(page);
    try {
      const editor = page.locator("#rules-input");
      await editor.fill(rules);
      await page.locator("#ignore-case").setChecked(ignoreCase);
      await page.locator("#dot-all").setChecked(dotAll);
      await page.locator("#match-mode").selectOption(matchMode);
      release();
      await expect(page.locator("#example-list button")).toHaveCount(scenarios.length);
      await expect(editor).toHaveValue(rules);
      await expect(editor).toHaveAttribute("aria-invalid", "false");
      expect(await page.locator("#ignore-case").isChecked()).toBe(ignoreCase);
      expect(await page.locator("#dot-all").isChecked()).toBe(dotAll);
      await expect(page.locator("#match-mode")).toHaveValue(matchMode);
      await expect(page.locator("#compile-state")).toHaveText("Ready");
      await expect(page.locator("#regex-output")).toHaveText("Select a recipe or write a rule");
      await expect(page.locator("#copy-button")).toBeDisabled();
      await expect(page.locator("#test-summary")).toHaveText("Write rules to run the examples.");
    } finally {
      release();
    }
  }
});

test("pre-app invalid rules get diagnostics even when recipes fail", async ({ page }) => {
  await page.route("**/product-scenarios.json*", (route) =>
    route.fulfill({ status: 503, body: "Recipes unavailable" }),
  );
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const release = await openBeforeWorkshopAppLoads(page);
  try {
    const editor = page.locator("#rules-input");
    await editor.fill("invalid rule");
    release();
    await expect(page.locator("#example-list")).toContainText("HTTP 503");
    await expect(editor).toHaveValue("invalid rule");
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#compile-state")).toHaveText("Needs a fix");
    await expect(page.locator("#diagnostic")).toContainText('Unsupported rule: "invalid rule".');
    await expect(page.locator("#copy-button")).toBeDisabled();
    await editor.fill("start 3 digits\nend");
    await expect(page.locator("#regex-output")).toHaveText("/^\\d{3}$/u");
    await expect(page.locator("#copy-button")).toBeEnabled();
    expect(errors).toEqual([]);
  } finally {
    release();
  }
});

test("JavaScript-disabled workshop explains its controls and opens the static syntax guide", async ({
  browser,
  page,
}, testInfo) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: page.viewportSize(),
    baseURL: testInfo.project.use.baseURL,
  });
  const staticPage = await context.newPage();
  const failedResponses = [];
  staticPage.on("response", (response) => {
    if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.url()}`);
  });
  try {
    for (const entry of [".", "./web/index.html"]) {
      await staticPage.goto(entry);
      await expect(staticPage.locator("noscript p")).toContainText("needs JavaScript");
      await expect(staticPage.locator("#copy-button")).toBeDisabled();
      await expect(staticPage.locator("#add-example")).toBeDisabled();
      await expect(staticPage.locator("#reverse-button")).toBeDisabled();
      await expect(staticPage.locator("#regex-output")).toHaveText(
        "Select a recipe or write a rule",
      );
      for (const width of [page.viewportSize().width, 320]) {
        await staticPage.setViewportSize({ width, height: page.viewportSize().height });
        expect(
          await staticPage.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
      }
      const guide = staticPage.getByRole("link", { name: "Read the syntax guide", exact: true });
      await guide.focus();
      await guide.press("Enter");
      await expect(staticPage).toHaveURL(/\/web\/language\.html\?v=[\da-f]{12}$/u);
      await expect(staticPage.getByRole("heading", { name: /Say only/ })).toBeVisible();
    }
    expect(failedResponses).toEqual([]);
  } finally {
    await context.close();
  }
});

test("late recipes preserve edits made while loading", async ({ page }) => {
  let release;
  await page.route("**/product-scenarios.json?*", async (route) => {
    await new Promise((resolve) => {
      release = resolve;
    });
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect.poll(() => typeof release).toBe("function");
  const editor = page.locator("#rules-input");
  const rules = 'start "CUSTOM"\nend';
  await editor.fill(rules);
  await page.locator("#ignore-case").check();
  await page.locator("#dot-all").check();
  await page.locator("#match-mode").selectOption("search");
  await page.locator("#add-example").click();
  await page.getByRole("textbox", { name: "Example 1 string", exact: true }).fill("custom");
  release();
  await expect(page.locator("#example-list button")).toHaveCount(scenarios.length);
  await expect(editor).toHaveValue(rules);
  await expect(page.locator("#regex-output")).toHaveText("/^CUSTOM$/isu");
  await expect(page.locator("#ignore-case")).toBeChecked();
  await expect(page.locator("#dot-all")).toBeChecked();
  await expect(page.locator("#match-mode")).toHaveValue("search");
  await expect(page.locator("#test-list textarea")).toHaveCount(1);
  await expect(page.locator("#test-list textarea")).toHaveValue("custom");
  await expect(page.locator("#test-summary")).toHaveText(
    "1 of 1 examples behave as expected. Example 1 matches the expected result.",
  );
  await expect(page.locator('#example-list button[aria-current="true"]')).toHaveCount(0);
  await expect(page.locator("#recipe-note")).toBeHidden();
});

test("failed recipes leave compiler diagnostics and manual editing available", async ({ page }) => {
  let release;
  await page.route("**/product-scenarios.json?*", async (route) => {
    await new Promise((resolve) => {
      release = resolve;
    });
    await route.fulfill({ status: 503, body: "Recipes unavailable" });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect.poll(() => typeof release).toBe("function");
  const editor = page.locator("#rules-input");
  await editor.fill("invalid rule");
  release();
  await expect(page.locator("#example-list")).toContainText("HTTP 503");
  await expect(page.locator("#diagnostic")).toContainText('Unsupported rule: "invalid rule".');
  await expect(editor).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#compile-state")).toHaveText("Needs a fix");
  await expect(page.locator("#copy-button")).toBeDisabled();
  await editor.fill("start 3 digits\nend");
  await expect(page.locator("#regex-output")).toHaveText("/^\\d{3}$/u");
  await expect(page.locator("#diagnostic")).toBeHidden();
  await expect(page.locator("#copy-button")).toBeEnabled();
  await page.locator("#add-example").click();
  await page.locator("#test-list textarea").fill("123");
  await expect(page.locator("#test-summary")).toHaveText(
    "1 of 1 examples behave as expected. Example 1 matches the expected result.",
  );
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations.map((violation) => violation.id)).toEqual([]);
});

test("rule counter counts instructions and ignores blank lines", async ({ page }) => {
  await page.goto("/");
  const counter = page.locator("#rule-count");
  const editor = page.locator("#rules-input");
  await expect(counter).toHaveText("3 rules");
  await editor.fill("digit\n\nend");
  await expect(counter).toHaveText("2 rules");
  await editor.fill("digit");
  await expect(counter).toHaveText("1 rule");
});

test("trace selection and rule count use the compiler's line separators", async ({ page }) => {
  await page.goto("/");
  const editor = page.locator("#rules-input");
  for (const separator of ["\n", "\r", "\r\n", "\u2028", "\u2029"]) {
    const rules = ["start", JSON.stringify("A\u2028B\u2029C"), "", "2 digits", "end"].join(
      separator,
    );
    await editor.fill(rules);
    await expect(page.locator("#regex-output")).toHaveText("/^A\\u{2028}B\\u{2029}C\\d{2}$/u");
    await page.getByRole("button", { name: /^Rule on line 4:/u }).click();
    await expect(editor).toBeFocused();
    expect(
      await editor.evaluate((input) => input.value.slice(input.selectionStart, input.selectionEnd)),
    ).toBe("2 digits");
    await expect(page.locator("#rule-count")).toHaveText("4 rules");
  }
});

test("rule and example inputs request literal text entry and preserve typed case and punctuation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  for (const add of [false, true]) {
    if (add) await page.locator("#add-example").click();
    for (const input of await page.locator("#rules-input, #test-list textarea").all()) {
      for (const [attribute, value] of [
        ["spellcheck", "false"],
        ["autocomplete", "off"],
        ["autocapitalize", "off"],
        ["autocorrect", "off"],
      ]) {
        await expect(input).toHaveAttribute(attribute, value);
      }
    }
  }
  const text = "teh.A_b/7";
  await page.locator("#rules-input").fill(`start ${JSON.stringify(text)}\nend`);
  const first = page.locator("#test-list textarea").first();
  await first.fill("");
  await first.pressSequentially(text);
  await expect(first).toHaveValue(text);
  const added = page.locator("#test-list textarea").last();
  await added.pressSequentially(text);
  await expect(added).toHaveValue(text);
  await expect(page.locator("#test-list .test-row .test-result").first()).toContainText(
    `Matched ${JSON.stringify(text)} at 0`,
  );
  await expect(page.locator("#test-summary")).toHaveText(
    "5 of 5 examples behave as expected. Example 5 matches the expected result.",
  );
  await first.fill("Teh.A_b/7");
  await expect(page.locator("#test-summary")).toHaveText(
    "4 of 5 examples behave as expected. Example 1 does not match the expected result.",
  );
  await first.fill(text);
  await expect(page.locator("#test-summary")).toHaveText(
    "5 of 5 examples behave as expected. Example 1 matches the expected result.",
  );
});

test("direction and C1 controls stay visible and surrogate boundaries follow Unicode matching", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copiedPattern = text;
        },
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  const points = [
    ...Array.from({ length: 32 }, (_, index) => index + 0x80),
    0x061c,
    0x200e,
    0x200f,
    0x202a,
    0x202b,
    0x202c,
    0x202d,
    0x202e,
    0x2066,
    0x2067,
    0x2068,
    0x2069,
  ];
  const text = `A${String.fromCodePoint(...points)}B`;
  const visible = `A${points.map((point) => `\\u${point.toString(16).padStart(4, "0")}`).join("")}B`;
  const rules = `start ${JSON.stringify(text)}\nend`;
  const editor = page.locator("#rules-input");
  await editor.fill(rules);
  expect(
    /[\p{Bidi_Control}\p{Control}]/u.test(await page.locator("#regex-output").textContent()),
  ).toBe(false);
  await expect(page.locator("#regex-output")).toHaveText(`/^${visible}$/u`);
  expect(
    /[\p{Bidi_Control}\p{Control}]/u.test(await page.locator("#trace-list").textContent()),
  ).toBe(false);
  await expect(page.locator("#trace-list")).toContainText(`Literal text "${visible}".`);
  const trace = page.getByRole("button", {
    name: `Rule on line 1: Literal text "${visible}". Select source line.`,
    exact: true,
  });
  await trace.press("Enter");
  await expect(editor).toBeFocused();
  expect(
    await editor.evaluate((input) => input.value.slice(input.selectionStart, input.selectionEnd)),
  ).toBe(rules.split("\n")[0]);
  await expect(editor).toHaveValue(rules);
  const example = page.getByRole("textbox", { name: "Example 1 string", exact: true });
  await example.fill(text);
  await expect(example).toHaveValue(text);
  const feedback = page.locator("#test-list .test-result").first();
  await expect(feedback).toHaveText(`✓ Matched "${visible}" at 0`);
  await page.locator("#copy-button").press("Enter");
  await expect(page.locator("#copy-button")).toContainText("Copied");
  expect(await page.evaluate(() => window.copiedPattern)).toBe(`/^${visible}$/u`);
  await editor.fill(JSON.stringify(text));
  await example.fill(`${text}tail`);
  await expect(feedback).toHaveText(`! Found "${visible}" at 0, not the entire string`);
  await page.locator("#match-mode").selectOption("search");
  await expect(feedback).toHaveText(`✓ Matched "${visible}" at 0`);
  await editor.fill(`unsupported${text}`);
  await expect(page.locator("#compile-state")).toHaveText("Needs a fix");
  expect(
    /[\p{Bidi_Control}\p{Control}]/u.test(
      (await page.locator("#diagnostic").textContent()).replaceAll("\n", ""),
    ),
  ).toBe(false);
  await expect(page.locator("#diagnostic")).toContainText(
    `Unsupported rule: "unsupported${visible}".`,
  );
  await page.getByRole("button", { name: "Go to error", exact: true }).press("Enter");
  expect(await editor.evaluate((input) => [input.selectionStart, input.selectionEnd])).toEqual([
    0, 1,
  ]);
  for (const point of [0x2028, 0x2029]) {
    const sample = `A${String.fromCodePoint(point)}B`;
    await editor.fill(JSON.stringify(sample));
    await expect(page.locator("#regex-output")).toHaveText(`/A\\u{${point.toString(16)}}B/u`);
    await example.fill(sample);
    await expect(example).toHaveValue(sample);
    await expect(feedback).toHaveText(`✓ Matched "A\\u${point.toString(16)}B" at 0`);
  }
  const boundary = "\udc00A\ud800";
  for (const count of [2, 1]) {
    await editor.fill(`start\n${count} ${JSON.stringify(boundary)}\nend`);
    await expect(page.locator("#regex-output")).toHaveText(
      `/^(?:\\u{dc00}A\\u{d800}){${count}}$/u`,
    );
    // Native text insertion replaces lone surrogates; use the original JavaScript value.
    await example.evaluate((input, copies) => {
      input.value = String.fromCharCode(0xdc00, 65, 0xd800).repeat(copies);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, count);
    await expect(example).toHaveValue(boundary.repeat(count));
    await expect(feedback).toHaveText(
      count === 2 ? "! No match" : '✓ Matched "\\udc00A\\ud800" at 0',
    );
  }
});

test("oversized examples stay intact and stop testing until repaired or removed", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.testRequests = 0;
    window.Worker = class extends NativeWorker {
      postMessage(message) {
        window.testRequests += 1;
        if (!window.pauseMatches) super.postMessage(message);
      }
    };
  });
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await page.locator("#rules-input").fill('start 1000 "aa"\n48 "a"\nend');
  const valid = "a".repeat(2048);
  for (const [index, field] of (await page.locator("#test-list textarea").all()).entries()) {
    await field.fill(index < 2 ? valid : "no");
    await page
      .locator("#test-list select")
      .nth(index)
      .selectOption(index < 2 ? "true" : "false");
  }
  await expect(page.locator("#test-summary")).toHaveText(
    "4 of 4 examples behave as expected. Example 4 matches the expected result.",
  );
  const first = page.getByRole("textbox", { name: "Example 1 string", exact: true });
  await page.clock.install();
  // Hold a valid request so oversized input must cancel its pending timeout.
  await page.evaluate(() => {
    window.pauseMatches = true;
  });
  await first.fill("");
  await expect(page.locator("#test-summary")).toHaveText("Checking examples…");
  const requests = await page.evaluate(() => window.testRequests);
  const oversized = `${valid}BBB`;
  await first.focus();
  await page.keyboard.insertText(oversized);
  await expect(first).toHaveValue(oversized);
  await expect(first).toHaveAttribute("aria-invalid", "true");
  const limits =
    "Up to 100 examples; 2,048 UTF-16 code units per string. Longer input is kept but cannot be tested. Leave a field blank to test an empty string.";
  const error = "Example too long. Limit: 2,048 UTF-16 code units.";
  await expect(first).toHaveAccessibleDescription(`${limits} ${error}`);
  await expect(page.locator("#test-list select").first()).toHaveAccessibleDescription(error);
  await expect(page.locator("#test-list .test-result").first()).toHaveText(error);
  await expect(page.locator("#test-list .test-row").first()).toHaveAttribute(
    "data-result",
    "invalid",
  );
  await expect(page.locator("#test-summary")).toHaveText(
    "Shorten examples to 2,048 UTF-16 code units or fewer.",
  );
  await page.clock.fastForward(1500);
  await expect(page.locator("#test-summary")).toHaveText(
    "Shorten examples to 2,048 UTF-16 code units or fewer.",
  );
  expect(await page.evaluate(() => window.testRequests)).toBe(requests);
  await page.evaluate(() => {
    window.pauseMatches = false;
  });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map(({ id }) => id)).toEqual([]);
  await page.locator("#add-example").press("Enter");
  await expect(first).toHaveValue(oversized);
  await expect(first).toHaveAccessibleDescription(`${limits} ${error}`);
  await page.getByRole("button", { name: "Remove example 1", exact: true }).press("Enter");
  await expect(page.locator("#test-summary")).toHaveText(
    "3 of 4 examples behave as expected. Example 1 matches the expected result.",
  );
  const last = page.getByRole("textbox", { name: "Example 4 string", exact: true });
  const beforeEmoji = await page.evaluate(() => window.testRequests);
  await last.focus();
  await page.keyboard.insertText("🧠".repeat(1025));
  await expect(last).toHaveValue("🧠".repeat(1025));
  await expect(last).toHaveAccessibleDescription(`${limits} ${error}`);
  await expect(page.locator("#test-list select").last()).toHaveAccessibleDescription(error);
  await expect(last).toHaveAttribute("aria-invalid", "true");
  expect(await page.evaluate(() => window.testRequests)).toBe(beforeEmoji);
  await last.fill("🧠".repeat(1024));
  await expect(last).toHaveValue("🧠".repeat(1024));
  await expect(last).toHaveAttribute("aria-invalid", "false");
  const missingLiteral = '! No match Required literal "aa" is absent from the input.';
  await expect(last).toHaveAccessibleDescription(`${limits} ${missingLiteral}`);
  await expect(page.locator("#test-list select").last()).toHaveAccessibleDescription(
    missingLiteral,
  );
  await expect(page.locator("#test-list .test-result").last()).toHaveText("! No match");
  expect(await page.evaluate(() => window.testRequests)).toBeGreaterThan(beforeEmoji);
  await last.fill(valid);
  await expect(page.locator("#test-summary")).toHaveText(
    "4 of 4 examples behave as expected. Example 4 matches the expected result.",
  );
});

test("positive and negative examples expose a changed outcome", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  await page
    .getByRole("textbox", { name: /^Example \d+ string$/u })
    .first()
    .fill("ABC12");
  await expect(page.locator("#test-summary")).toHaveText(
    "3 of 4 examples behave as expected. Example 1 does not match the expected result.",
  );
  await page.getByRole("button", { name: "+ Add example" }).click();
  await page
    .getByRole("textbox", { name: /^Example \d+ string$/u })
    .last()
    .fill("ABC999");
  await expect(page.locator("#test-summary")).toHaveText(
    "4 of 5 examples behave as expected. Example 5 matches the expected result.",
  );
  await page
    .getByRole("button", { name: /^Remove example \d+$/u })
    .last()
    .click();
  await expect(page.locator("#test-summary")).toHaveText(
    "3 of 4 examples behave as expected. Example 4 matches the expected result.",
  );
});

test("line-mode sample keeps its newline and changes under full-match mode", async ({ page }) => {
  await page.goto("/?example=line-rule");
  await expect(page.locator("#test-list textarea").nth(1)).toHaveValue("note\nitem 123");
  await page.locator("#match-mode").selectOption("full");
  await expect(page.locator("#test-summary")).toHaveText("3 of 4 examples behave as expected");
  await page.locator("#match-mode").selectOption("search");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
});

test("entire string mode backtracks past a partial greedy match and preserves search results", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.locator("#rules-input");
  const sample = page.locator("#test-list textarea").first();
  const row = page.locator(".test-row").first();
  const result = page.locator(".test-result").first();
  for (const prefix of ["", "line start\n"]) {
    await editor.fill(`${prefix}between 0 and 2 "ab"\nbetween 0 and 2 "abc"`);
    await page.locator("#match-mode").selectOption("full");
    for (const text of ["ababc", "ababcabc", "abababcabc", ""]) {
      await sample.fill(text);
      await expect(row).toHaveAttribute("data-result", "pass");
      await expect(result).toHaveText(`✓ Matched ${JSON.stringify(text)} at 0`);
    }
    for (const text of ["ababx", "ababcabcabc", "ababc\n", "ababc\nabc"]) {
      await sample.fill(text);
      await expect(row).toHaveAttribute("data-result", "fail");
      await expect(result).toContainText("not the entire string");
    }
    await sample.fill("ababc");
    await page.locator("#match-mode").selectOption("search");
    await expect(row).toHaveAttribute("data-result", "pass");
    await expect(result).toHaveText('✓ Matched "abab" at 0');
  }
});

test("Unicode literals and dot-all behavior are visible in example results", async ({ page }) => {
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Write your rules" });
  const firstSample = page.getByRole("textbox", { name: /^Example \d+ string$/u }).first();
  await editor.fill("any character");
  await page.locator("#match-mode").selectOption("search");
  await firstSample.fill("\n");
  await expect(page.locator(".test-row").first()).toHaveAttribute("data-result", "fail");
  await page.locator("#dot-all").check();
  await expect(page.locator(".test-row").first()).toHaveAttribute("data-result", "pass");
  await editor.fill('"😀"');
  await firstSample.fill("😀");
  await expect(page.locator("#regex-output")).toHaveText("/😀/su");
  await expect(page.locator(".test-row").first()).toHaveAttribute("data-result", "pass");
});

test("zero-or-more list explanations agree with direct and reverse matching", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  const editor = page.locator("#rules-input");
  const sample = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  const trace = page.locator("#trace-list button").nth(1);
  await page.locator("#reverse-translator summary").click();
  for (const [rule, literal, source, explanation, positive, negative] of [
    [
      "zero or more one of: a, b",
      "/^[ab]*$/u",
      "/^[ab]*$/u",
      'One of "a", "b". Zero or more times.',
      "abba",
      "x",
    ],
    [
      "zero or more none of: a, b",
      "/^[^ab]*$/u",
      "/^[^ab]*$/u",
      'Longest text without "a", "b".',
      "xyz",
      "ab",
    ],
    [
      'zero or more one of: K, "😀"',
      "/^[K😀]*$/iu",
      "/^[K😀]*$/iu",
      'One of "K", "😀", ignoring case (i). Zero or more times.',
      "Kk😀",
      "x",
    ],
    [
      'zero or more one of: "\\n", "😀"',
      String.raw`/^[\n😀]*$/u`,
      String.raw`/^[\n😀]*$/u`,
      'One of "\\n", "😀". Zero or more times.',
      "\n😀",
      "x",
    ],
  ]) {
    await editor.fill(`start\n${rule}\nend`);
    await page.locator("#ignore-case").setChecked(literal.endsWith("iu"));
    for (const reverse of [false, true]) {
      if (reverse) {
        await page.locator("#reverse-regex").fill(literal);
        await page.locator("#reverse-button").press("Enter");
        await expect(page.locator("#reverse-regex")).toHaveAttribute("aria-invalid", "false");
      }
      await expect(page.locator("#regex-output")).toHaveText(source);
      await expect(trace).toContainText(explanation);
      for (const value of ["", positive]) {
        await sample.fill(value);
        await expect(result).toHaveText(`✓ Matched ${JSON.stringify(value)} at 0`);
      }
      await sample.fill(negative);
      await expect(result).toHaveText("! No match");
    }
  }
});

test("ignore-case option explains case-insensitive character sets", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Write your rules" }).fill("one of: K");
  await page.locator("#ignore-case").check();
  await expect(page.locator("#trace-list")).toContainText('One of "K", ignoring case (i).');
});

test("hex rules explain single digits, sequences and exact counts in the workshop", async ({
  page,
}) => {
  await page.goto("/?example=hex-color");
  const editor = page.locator("#rules-input");
  const sample = page.locator("#test-list textarea").first();
  for (const [rule, source, text, explanation] of [
    ["hex digit", "[0-9A-Fa-f]", "F", "One hexadecimal digit"],
    ["hex digits", "[0-9A-Fa-f]+", "09aF", "One or more hexadecimal digits"],
    ["2 hex digits", "[0-9A-Fa-f]{2}", "0F", "Exactly 2 hexadecimal digits"],
  ]) {
    await editor.fill(`start\n${rule}\nend`);
    await expect(page.locator("#regex-output")).toHaveText(`/^${source}$/u`);
    await expect(page.locator("#trace-list")).toContainText(explanation);
    await sample.fill(text);
    await expect(page.locator(".test-row").first()).toHaveAttribute("data-result", "pass");
    await expect(page.locator(".test-result").first()).toHaveText(`✓ Matched "${text}" at 0`);
  }
  await editor.fill("6 hex characters");
  await expect(page.locator("#diagnostic")).toContainText("Line 1, column 3: Unsupported rule");
  await expect(page.locator("#diagnostic")).toContainText(
    "Use `hex digit` for one character or `hex digits` for one or more.",
  );
  await expect(page.locator("#regex-output")).toHaveText("No pattern generated");
});

test("letter rules show counts, alphabetic matching and Unicode case-folding behavior", async ({
  page,
}) => {
  await page.goto("/");
  const editor = page.locator("#rules-input");
  const sample = page.locator("#test-list textarea").first();
  for (const [rule, source, text, explanation] of [
    ["letter", "[A-Za-z]", "A", "One ASCII letter"],
    ["letters", "[A-Za-z]+", "aBc", "One or more ASCII letters"],
    ["3 letters", "[A-Za-z]{3}", "ABC", "Exactly 3 ASCII letters"],
    ["between 2 and 4 letters", "[A-Za-z]{2,4}", "AbCd", "Between 2 and 4 ASCII letters"],
  ]) {
    await editor.fill(`start\n${rule}\nend`);
    await expect(page.locator("#regex-output")).toHaveText(`/^${source}$/u`);
    await expect(page.locator("#trace-list")).toContainText(explanation);
    await sample.fill(text);
    await expect(page.locator(".test-result").first()).toHaveText(`✓ Matched "${text}" at 0`);
    await sample.fill("A3_");
    await expect(page.locator(".test-result").first()).toHaveText("! No match");
  }
  await editor.fill("start letters\nend");
  for (const value of ["é", "K", "ſ"]) {
    await sample.fill(value);
    await expect(page.locator(".test-result").first()).toHaveText("! No match");
  }
  await page.locator("#ignore-case").check();
  await expect(page.locator("#trace-list")).toContainText(
    "With i, a few Unicode equivalents also match.",
  );
  for (const value of ["K", "ſ"]) {
    await sample.fill(value);
    await expect(page.locator(".test-result").first()).toHaveText(`✓ Matched "${value}" at 0`);
  }
  await editor.fill("2 letter characters");
  await expect(page.locator("#diagnostic")).toContainText("Line 1, column 3: Unsupported rule");
  await expect(page.locator("#diagnostic")).toContainText(
    "Use `letter` for one ASCII letter or `letters` for one or more.",
  );
  await expect(page.locator("#copy-button")).toBeDisabled();
  await editor.fill("letters");
  await expect(page.locator("#copy-button")).toBeEnabled();
});

test("unsupported assertion contents identify the feature and preserve edited rules before recovery", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: new URL(page.url()).origin,
  });
  const editor = page.locator("#rules-input");
  const rules = 'start\n"Saved"\nend';
  await editor.fill(rules);
  await page.locator("#ignore-case").check();
  await page.locator("#dot-all").check();
  const output = page.locator("#regex-output");
  await expect(output).toHaveText("/^Saved$/isu");
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const help = await page.locator("#reverse-help").innerText();
  for (const [literal, column, message] of [
    ["/^😀(?=ab[])AB/u", 9, "An empty character class has no rule-language equivalent."],
    ["/^(?!ab[])CD/u", 7, "An empty character class has no rule-language equivalent."],
    ["/😀(?<=ab[])B/u", 9, "An empty character class has no rule-language equivalent."],
    ["/(?<!ab[])B/u", 7, "An empty character class has no rule-language equivalent."],
    ["/^(?:😀(?<=ab[])B)/u", 13, "An empty character class has no rule-language equivalent."],
  ]) {
    await reverse.fill(literal);
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#reverse-feedback")).toBeHidden();
    await page.locator("#reverse-button").press("Enter");
    await expect(reverse).toHaveAttribute("aria-invalid", "true");
    await expect(reverse).toHaveAccessibleDescription(
      `${help} Column ${column}: ${message} Supported syntax includes literals, anchors, common character classes, greedy/lazy repetition, nested groups, captures, backward capture references, ordered alternatives, lookahead/lookbehind and d/g/i/m/s/u/v/y flags. Forward/open references are not supported.`,
    );
    await expect(editor).toHaveValue(rules);
    await expect(output).toHaveText("/^Saved$/isu");
    await expect(page.locator("#ignore-case")).toBeChecked();
    await expect(page.locator("#dot-all")).toBeChecked();
    await page.locator("#copy-button").click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("/^Saved$/isu");
  }
  await reverse.fill("/^(?:AB){2}$/u");
  await page.locator("#reverse-button").press("Enter");
  await expect(reverse).toHaveAttribute("aria-invalid", "false");
  await expect(editor).toHaveValue('start\n2 "AB"\nend');
  await expect(editor).toBeFocused();
  await expect(page.locator("#reverse-feedback")).toHaveText(
    "Translated. Review the rules and test your examples.",
  );
  await expect(page.locator("#ignore-case")).not.toBeChecked();
  await expect(page.locator("#dot-all")).not.toBeChecked();
  await expect(output).toHaveText("/^(?:AB){2}$/u");
  const sample = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  await sample.fill("ABAB");
  await expect(result).toHaveText('✓ Matched "ABAB" at 0');
  await sample.fill("AB");
  await expect(result).toHaveText("! No match");
});

test("reverse syntax errors select their source character and reveal wrapped or enlarged inputs", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const jump = page.getByRole("button", { name: "Go to regex error", exact: true });
  const editor = page.locator("#rules-input");
  const original = await editor.inputValue();
  await expect(jump).toBeHidden();
  for (const [literal, character] of [
    ["/^😀a(?=ab[])b$/u", "["],
    [" \r\n\t/^😀(?=ab[])AB$/u \n", "["],
    ["/^(?:😀(?=ab[])AB)$/u", "["],
    ["/^ab[]+$/u", "["],
    ["/^(?:😀)a[]$/u", "["],
    [` \n\t/^${"A".repeat(700)}😀(?=ab[])B$/u \n`, "["],
  ]) {
    await reverse.fill(literal);
    await expect(jump).toBeHidden();
    await page.locator("#reverse-button").press("Enter");
    await expect(jump).toBeVisible();
    await expect(jump).toHaveAttribute("aria-controls", "reverse-regex");
    await expect(reverse).toHaveAttribute("aria-invalid", "true");
    await expect(editor).toHaveValue(original);
    await jump.focus();
    await jump.press("Enter");
    await expect(reverse).toBeFocused();
    const position = (await reverse.inputValue()).lastIndexOf(character);
    expect(
      await reverse.evaluate((field) => [
        field.selectionStart,
        field.selectionEnd,
        field.value.slice(field.selectionStart, field.selectionEnd),
      ]),
    ).toEqual([position, position + 1, character]);
    await expect(editor).toHaveValue(original);
    await expect(page.locator("#copy-button")).toBeEnabled();
    if (literal.includes("A".repeat(700))) {
      expect(await reverse.evaluate((field) => field.scrollTop)).toBeGreaterThan(0);
    }
  }
  await reverse.evaluate((field) => {
    field.style.height = "1400px";
  });
  await reverse.fill("/^😀a(?=ab[])b$/u");
  await page.locator("#reverse-button").press("Enter");
  await jump.focus();
  await jump.press("Enter");
  await expect(reverse).toBeFocused();
  await expect
    .poll(() =>
      reverse.evaluate((field) => {
        const style = getComputedStyle(field);
        const top = field.getBoundingClientRect().top + Number.parseFloat(style.paddingTop);
        return top >= 0 && top + Number.parseFloat(style.lineHeight) <= innerHeight;
      }),
    )
    .toBe(true);
  await reverse.evaluate((field) => field.style.removeProperty("height"));
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations.map((violation) => violation.id)).toEqual([]);
  for (const literal of [
    "(",
    String.raw`/\141/g`,
    String.raw`/\141/`,
    `/^${String.raw`\d`.repeat(201)}$/u`,
  ]) {
    await reverse.fill(literal);
    await expect(jump).toBeHidden();
    await page.locator("#reverse-button").press("Enter");
    await expect(reverse).toHaveAttribute("aria-invalid", "true");
    await expect(jump).toBeHidden();
    await expect(editor).toHaveValue(original);
  }
  await reverse.fill("/^😀AB$/u");
  await page.locator("#reverse-button").press("Enter");
  await expect(jump).toBeHidden();
  await expect(reverse).toHaveAttribute("aria-invalid", "false");
  await expect(editor).toHaveValue('start\n"😀AB"\nend');
  await expect(editor).toBeFocused();
  await expect(page.locator("#regex-output")).toHaveText("/^😀AB$/u");
});

test("empty non-capturing groups preserve zero-count matching in full and search modes", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-list textarea")).toHaveCount(4);
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: new URL(page.url()).origin,
  });
  await page.locator("#reverse-translator summary").click();
  const reverse = page.locator("#reverse-regex");
  const editor = page.locator("#rules-input");
  const sample = page.locator("#test-list textarea").first();
  const result = page.locator("#test-list .test-result").first();
  const output = page.locator("#regex-output");
  for (const [
    literal,
    rules,
    source,
    positive,
    negative,
    negativeResult,
    search,
    matched,
    index,
  ] of [
    [
      "/(?:)/u",
      "0 any character",
      "/.{0}/u",
      "",
      "a",
      '! Found "" at 0, not the entire string',
      "😀text",
      "",
      0,
    ],
    [
      "/^(?:)*$/mu",
      "line start\n0 any character\nline end",
      "/^.{0}$/mu",
      "",
      "\n",
      '! Found "" at 0, not the entire string',
      "\n",
      "",
      0,
    ],
    [
      "/K(?:)+/isu",
      '"K"\n0 any character',
      "/K.{0}/isu",
      "K",
      "x",
      "! No match",
      "😀zKtail",
      "K",
      3,
    ],
    [
      "/^a(?:)?b$/u",
      'start\n"a"\n0 any character\n"b"\nend',
      "/^a.{0}b$/u",
      "ab",
      "a",
      "! No match",
      "ab",
      "ab",
      0,
    ],
  ]) {
    await page.locator("#match-mode").selectOption("full");
    await reverse.fill(literal);
    await page.locator("#reverse-button").press("Enter");
    await expect(editor).toHaveValue(rules);
    await expect(editor).toBeFocused();
    await expect(reverse).toHaveAttribute("aria-invalid", "false");
    await expect(output).toHaveText(source);
    await expect(page.locator("#ignore-case")).toBeChecked({ checked: literal.endsWith("isu") });
    await expect(page.locator("#dot-all")).toBeChecked({ checked: literal.endsWith("isu") });
    await expect(
      page.locator("#trace-list button").filter({ hasText: "Exactly 0 times." }),
    ).toHaveCount(1);
    await sample.fill(positive);
    await expect(result).toHaveText(`✓ Matched ${JSON.stringify(positive)} at 0`);
    await sample.fill(negative);
    await expect(result).toHaveText(negativeResult);
    await page.locator("#match-mode").selectOption("search");
    await sample.fill(search);
    await expect(result).toHaveText(`✓ Matched ${JSON.stringify(matched)} at ${index}`);
    await page.locator("#copy-button").click();
    await expect(page.locator("#copy-button")).toContainText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(source);
  }
  await reverse.fill("/(?:)*?/u");
  await page.locator("#reverse-button").press("Enter");
  await expect(reverse).toHaveAttribute("aria-invalid", "false");
  await expect(editor).toHaveValue("lazy 0 any character");
  await expect(output).toHaveText("/.{0}?/u");
  await expect(page.locator("#copy-button")).toBeEnabled();
  await reverse.fill("/(?:){0,4}/u");
  await page.locator("#reverse-button").press("Enter");
  await expect(editor).toHaveValue("0 any character");
  await expect(reverse).toHaveAttribute("aria-invalid", "false");
  await expect(output).toHaveText("/.{0}/u");
});

test("bounded counts show inclusive matches, literal grouping and positioned errors", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.locator("#rules-input");
  const sample = page.locator("#test-list textarea").first();
  for (const [rule, source, positive, negative] of [
    ["between 2 and 4 digits", "\\d{2,4}", "1234", "12345"],
    ["between 2 and 4 hex digits", "[0-9A-Fa-f]{2,4}", "09aF", "ag"],
    ['between 0 and 1 "AB"', "(?:AB)?", "", "ABAB"],
    ["between 2 and 3 one of: a, b", "[ab]{2,3}", "aba", "a"],
  ]) {
    await editor.fill(`start\n${rule}\nend`);
    await expect(page.locator("#regex-output")).toHaveText(`/^${source}$/u`);
    await expect(page.locator("#trace-list")).toContainText("inclusive");
    await sample.fill(positive);
    await expect(page.locator("#test-summary")).toHaveText(
      "4 of 4 examples behave as expected. Example 1 matches the expected result.",
    );
    await sample.fill(negative);
    await expect(page.locator("#test-summary")).toHaveText(
      "3 of 4 examples behave as expected. Example 1 does not match the expected result.",
    );
  }
  await editor.fill("start between 4 and 2 digits\nend");
  await expect(page.locator("#diagnostic")).toContainText(
    "Line 1, column 21: The upper count cannot be smaller than the lower count.",
  );
  await expect(page.locator("#copy-button")).toBeDisabled();
  await page.getByRole("button", { name: "Go to error", exact: true }).click();
  expect(
    await editor.evaluate((input) => input.value.slice(input.selectionStart, input.selectionEnd)),
  ).toBe("2");
  await editor.fill("start between 2 and 4 digits\nend");
  await sample.fill("12");
  await expect(page.locator("#test-summary")).toHaveText(
    "4 of 4 examples behave as expected. Example 1 matches the expected result.",
  );
});

test("edited constructor and Python patterns retain their copy format", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          if (window.blockPatternCopy) {
            await new Promise((_, reject) => {
              window.rejectPatternCopy = () => reject(new Error("Clipboard denied"));
            });
          }
          window.copiedPattern = text;
        },
      },
    });
    document.execCommand = () => false;
  });
  await page.goto("/");
  await page.locator("#interface-theme").selectOption("light");
  const editor = page.locator("#rules-input");
  await expect(editor).toHaveValue(/3 digits/u);
  const reverse = page.locator("#reverse-regex");
  const interpret = page.locator("#reverse-button");
  await page.locator("#reverse-translator summary").click();
  await reverse.fill(String.raw`new RegExp("^\\d{3}$")`);
  await interpret.click();
  await editor.fill("start\n4 digits\nend");
  await page.getByRole("button", { name: "Copy RegExp constructor ↗" }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedPattern))
    .toBe(String.raw`new RegExp("^\\d{4}$", "u")`);

  await reverse.fill('r"^[A-Z]{2}$"');
  await interpret.click();
  await editor.fill("start\n3 uppercase letters\nend");
  const python = String.raw`r"\A[A-Z]{3}\Z"`;
  const copy = page.getByRole("button", { name: "Copy Python string ↗" });
  await copy.click();
  await expect.poll(() => page.evaluate(() => window.copiedPattern)).toBe(python);

  const global = page.locator("#global-flag");
  await global.check();
  await expect(copy).toBeDisabled();
  await expect(page.locator("#copy-pattern-hint")).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .include("#copy-pattern-hint")
    .withRules(["color-contrast"])
    .analyze();
  expect(violations).toEqual([]);
  await global.uncheck();
  await expect(copy).toBeEnabled();
  await expect(page.locator("#copy-pattern-hint")).toBeHidden();

  await page.evaluate(() => {
    window.blockPatternCopy = true;
  });
  const manual = page.getByRole("textbox", { name: "Pattern to copy" });
  await copy.click();
  await editor.evaluate((input) => {
    input.focus();
    window.rejectPatternCopy();
  });
  await expect(manual).toBeVisible();
  await expect(manual).toHaveValue(python);
  await expect(editor).toBeFocused();
  await copy.click();
  await page.evaluate(() => window.rejectPatternCopy());
  await expect(manual).toBeFocused();
  await expect(manual).toHaveValue(python);
  expect(
    await manual.evaluate((input) => input.value.slice(input.selectionStart, input.selectionEnd)),
  ).toBe(python);

  await page.locator("#test-fixtures summary").click();
  await page.locator("#draft-save").check();
  await expect(page.locator("#draft-status")).toContainText("Draft saved in this browser.");
  await page.reload();
  await expect(editor).toHaveValue("start\n3 uppercase letters\nend");
  await expect(copy).toBeEnabled();
  await expect(manual).toBeHidden();
  await copy.click();
  await expect.poll(() => page.evaluate(() => window.copiedPattern)).toBe(python);

  await page.locator("#workspace-input").fill('start\n"A"\nend');
  await page.locator("#workspace-kind").selectOption("rules");
  await page.locator("#workspace-open").click();
  await page.getByRole("button", { name: "Copy regex ↗" }).click();
  await expect.poll(() => page.evaluate(() => window.copiedPattern)).toBe("/^A$/u");
});

test("copy button places the real generated regex on the clipboard", async ({ page, context }) => {
  await page.goto("/");
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: new URL(page.url()).origin,
  });
  await page.getByRole("button", { name: /Copy regex/ }).click();
  await expect(page.locator("#copy-button")).toContainText("Copied");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe("/^ABC\\d{3}$/u");
  await page.locator("#rules-input").fill(`start\n${JSON.stringify("\ud800")}\nend`);
  await expect(page.locator("#regex-output")).toHaveText("/^\\u{d800}$/u");
  expect(await page.locator("#copy-button").textContent()).toBe("Copy regex ↗");
  await page.locator("#copy-button").click();
  await expect(page.locator("#copy-button")).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("/^\\u{d800}$/u");
  await page.locator("#ignore-case").check();
  expect(await page.locator("#copy-button").textContent()).toBe("Copy regex ↗");
  await page.locator("#copy-button").click();
  await expect(page.locator("#copy-button")).toContainText("Copied");
  await page.locator('[data-scenario="excluded-characters"]').click();
  expect(await page.locator("#copy-button").textContent()).toBe("Copy regex ↗");
});

test("repeated copies keep feedback until the latest copy expires", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} } });
  });
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const button = page.locator("#copy-button");
  await button.click();
  await expect(button).toContainText("Copied");
  await page.clock.fastForward(1000);
  await button.click();
  await expect(button).toContainText("Copied");
  await page.clock.fastForward(900);
  expect(await button.textContent()).toBe("Copied ✓");
  await page.clock.fastForward(1000);
  await expect(button).toHaveText("Copy regex ↗");
});

for (const latestSucceeded of [true, false]) {
  test(`latest clipboard ${latestSucceeded ? "success" : "failure"} survives an older reply for unchanged rules`, async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
    await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
    await page.addInitScript(() => {
      window.copyRequests = [];
      window.legacyAttempts = 0;
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: () =>
            new Promise((resolve, reject) => window.copyRequests.push({ resolve, reject })),
        },
      });
      document.execCommand = () => {
        window.legacyAttempts += 1;
        return false;
      };
    });
    await page.goto("/");
    await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
    const button = page.locator("#copy-button");
    await button.click();
    await button.click();
    await page.evaluate((success) => {
      const request = window.copyRequests[1];
      if (success) request.resolve();
      else request.reject(new Error("Clipboard access blocked"));
    }, latestSucceeded);
    if (latestSucceeded) await expect(button).toHaveText("Copied ✓");
    else await expect(page.locator("#diagnostic")).toContainText("The pattern is selected");
    await page.clock.fastForward(500);
    await page.evaluate(async (success) => {
      const request = window.copyRequests[0];
      if (success) request.reject(new Error("Older clipboard access blocked"));
      else request.resolve();
      await Promise.resolve();
      await Promise.resolve();
    }, latestSucceeded);
    expect(await page.evaluate(() => window.legacyAttempts)).toBe(latestSucceeded ? 0 : 1);
    if (latestSucceeded) {
      await expect(page.locator("#diagnostic")).toBeHidden();
      await page.clock.fastForward(1200);
      await expect(button).toHaveText("Copied ✓");
      await page.clock.fastForward(101);
      await expect(button).toHaveText("Copy regex ↗");
    } else {
      await expect(page.locator("#diagnostic")).toContainText("The pattern is selected");
      await expect(button).toHaveText("Copy regex ↗");
      expect(await page.evaluate(() => window.getSelection().toString())).toBe("/^ABC\\d{3}$/u");
    }
  });
}

for (const timeout of [false, true]) {
  test(`a workshop copy ${timeout ? "timeout" : "rejection"} preserves a newly focused input and selection`, async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
    await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
    await page.addInitScript(() => {
      window.copyRequests = [];
      window.legacyCopyCalls = 0;
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: () =>
            new Promise((resolve, reject) => window.copyRequests.push({ resolve, reject })),
        },
      });
      document.execCommand = () => {
        window.legacyCopyCalls += 1;
        return false;
      };
    });
    await page.goto("/");
    await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
    const button = page.locator("#copy-button");
    const input = page.locator("#test-list textarea").first();
    await button.focus();
    await button.press("Enter");
    await input.focus();
    await input.evaluate((element) => element.setSelectionRange(1, 3));
    if (timeout) await page.clock.fastForward(1001);
    else await page.evaluate(() => window.copyRequests[0].reject(new Error("Clipboard denied")));
    await expect(page.locator("#diagnostic")).toHaveText(
      "Clipboard access was blocked. Select the pattern and press your copy shortcut.",
    );
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("ABC123");
    expect(
      await input.evaluate((element) => [element.selectionStart, element.selectionEnd]),
    ).toEqual([1, 3]);
    expect(await page.evaluate(() => window.legacyCopyCalls)).toBe(0);
    await button.focus();
    await button.press("Enter");
    await page.evaluate(() => window.copyRequests[1].resolve());
    await expect(button).toHaveText("Copied ✓");
    await expect(button).toBeFocused();
    await expect(page.locator("#diagnostic")).toBeHidden();
  });
}

test("a stalled workshop copy clears old confirmation, keeps fallback focus and recovers", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  await page.addInitScript(() => {
    window.copyRequests = [];
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: () =>
          new Promise((resolve, reject) => window.copyRequests.push({ resolve, reject })),
      },
    });
    document.execCommand = () => false;
  });
  await page.goto("/");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const button = page.locator("#copy-button");
  await button.click();
  await page.evaluate(() => window.copyRequests[0].resolve());
  await expect(button).toHaveText("Copied ✓");
  await page.clock.fastForward(200);
  await button.press("Enter");
  await expect(button).toHaveText("Copy regex ↗");
  await page.clock.fastForward(1001);
  await expect(page.locator("#diagnostic")).toContainText("The pattern is selected");
  await expect(button).toBeFocused();
  expect(await page.evaluate(() => window.getSelection().toString())).toBe("/^ABC\\d{3}$/u");
  await page.evaluate(() => window.copyRequests[1].resolve());
  await expect(button).toHaveText("Copy regex ↗");
  await expect(page.locator("#diagnostic")).toBeVisible();
  await button.press("Enter");
  await page.evaluate(() => window.copyRequests[2].resolve());
  await expect(button).toHaveText("Copied ✓");
  await expect(page.locator("#diagnostic")).toBeHidden();
  await expect(button).toBeFocused();
});

for (const copied of [true, false]) {
  test(`clipboard fallback keeps keyboard focus when copy ${copied ? "succeeds" : "fails"}`, async ({
    page,
  }) => {
    await page.addInitScript((copied) => {
      Object.defineProperty(navigator, "clipboard", { value: undefined });
      document.execCommand = () => {
        window.legacyCopyText = document.activeElement.value;
        return copied;
      };
    }, copied);
    await page.goto("/");
    await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
    const button = page.locator("#copy-button");
    await button.focus();
    await button.press("Enter");
    expect(await page.evaluate(() => window.legacyCopyText)).toBe("/^ABC\\d{3}$/u");
    await expect(button).toBeFocused();
    if (copied) await expect(button).toContainText("Copied");
    else {
      await expect(page.locator("#diagnostic")).toContainText("The pattern is selected");
      expect(await page.evaluate(() => window.getSelection().toString())).toBe("/^ABC\\d{3}$/u");
    }
  });
}

for (const success of [true, false]) {
  test(`${success ? "resolved" : "rejected"} clipboard request preserves newer rule errors`, async ({
    page,
  }) => {
    await page.addInitScript((success) => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: () =>
            new Promise((resolve, reject) => {
              window.finishCopy = () =>
                success ? resolve() : reject(new Error("Clipboard access blocked"));
            }),
        },
      });
      document.execCommand = () => false;
    }, success);
    await page.goto("/");
    await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
    await page.locator("#copy-button").click();
    const editor = page.locator("#rules-input");
    await editor.fill("invalid rule");
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await page.evaluate(async () => {
      window.finishCopy();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await expect(page.locator("#diagnostic")).toBeVisible();
    await expect(page.locator("#diagnostic")).toContainText('Unsupported rule: "invalid rule".');
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#copy-button")).toBeDisabled();

    await editor.fill("start 2 digits\nend");
    await page.locator("#copy-button").click();
    await editor.fill("start 4 digits\nend");
    await page.evaluate(async () => {
      window.finishCopy();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await expect(page.locator("#regex-output")).toHaveText("/^\\d{4}$/u");
    await expect(page.locator("#diagnostic")).toBeHidden();
    await expect(page.locator("#copy-button")).toContainText("Copy regex");
  });
}

test("syntax link opens the local rendered guide", async ({ page, context }) => {
  await page.goto("/");
  const complexUrl =
    "https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md";
  await expect(page.getByRole("link", { name: "Complex examples ↗", exact: true })).toHaveAttribute(
    "href",
    complexUrl,
  );
  const [guide] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("link", { name: /Read the syntax/ }).click(),
  ]);
  await guide.waitForLoadState();
  await expect(
    guide.getByRole("link", {
      name: "four complex examples with complete explanations ↗",
      exact: true,
    }),
  ).toHaveAttribute("href", complexUrl);
  const markdown = guide.getByRole("link", { name: "Markdown guide", exact: true });
  await expect(markdown).toHaveAttribute("href", "../docs/COMPLEX-EXAMPLES.md");
  const response = await guide.request.get(
    new URL(await markdown.getAttribute("href"), guide.url()).href,
  );
  expect(response.status()).toBe(200);
  expect(await response.text()).toBe(
    readFileSync(new URL("../../docs/COMPLEX-EXAMPLES.md", import.meta.url), "utf8"),
  );
  await expect(guide).toHaveURL(/\/web\/language\.html\?v=[\da-f]{12}$/u);
  await expect(guide.getByRole("heading", { name: "Match one thing" })).toBeVisible();
  await expect(guide.locator("#atoms")).toContainText("[A-Za-z]");
  await expect(guide.locator("#atoms")).toContainText("K");
  await expect(guide.locator(".guide-hero .hero-copy")).toContainText("Use short rules.");
  await expect(guide.getByText(/They reject a final line break/u)).toBeVisible();
  await expect(guide.locator("#repetition tbody tr").first()).toContainText("3 <item>");
  await expect(guide.locator("#repetition tbody tr").nth(1)).toContainText(
    "between 2 and 4 <item>",
  );
  for (const [form, source] of [
    ["zero or more <item>", "*"],
    ["one or more <item>", "+"],
    ["at least 3 <item>", "{3,}"],
  ]) {
    await expect(guide.getByRole("row").filter({ hasText: form })).toContainText(source);
  }
  await guide.getByRole("link", { name: "Regex → rules", exact: true }).click();
  await expect(
    guide.getByRole("heading", { name: "Translate an existing regex", exact: true }),
  ).toBeInViewport();
  const reverseRules = await guide.locator("#reverse pre code").textContent();
  const reversePattern = compile(reverseRules);
  await expect(guide.locator("#reverse .guide-example > div > code")).toHaveText(
    `/${reversePattern.source}/${reversePattern.flags}`,
  );
  await expect(guide.locator("#reverse")).toContainText(
    "Translation errors leave your current rules intact.",
  );
  await guide.close();
});

test("empty rules prompt for input without marking the examples as errors", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  const editor = page.locator("#rules-input");
  for (const rules of ["", "\n \t\r\n\u2028 "]) {
    await editor.fill(rules);
    await expect(page.locator("#compile-state")).toHaveText("Ready");
    await expect(editor).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#diagnostic")).toBeHidden();
    await expect(page.locator("#test-summary")).toHaveText("Write rules to run the examples.");
    await expect(page.locator("#test-summary")).toHaveAttribute("data-state", "neutral");
    await expect(page.locator(".test-result").first()).toHaveText(
      "Write rules to run this example",
    );
    await expect(page.locator("#copy-button")).toBeDisabled();
  }
  for (const rules of ["unsupported words", " ".repeat(16_385)]) {
    await editor.fill(rules);
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#test-summary")).toHaveText("Fix the rules to run the examples.");
    await expect(page.locator("#test-summary")).toHaveAttribute("data-state", "error");
  }
  await editor.fill('start "ABC"\n3 digits\nend');
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
  await expect(page.locator("#test-summary")).toHaveAttribute("data-state", "success");
});

test("workshop reads the original even when translation cannot replace the rules", async ({
  page,
}) => {
  await page.goto("/");
  const editor = page.locator("#rules-input");
  const original = await editor.inputValue();
  await page.locator("#reverse-translator > summary").click();
  const field = page.locator("#reverse-regex");
  await field.fill(String.raw`const letter = new RegExp("^\\141$");`);
  await page.locator("#reverse-button").click();
  await expect(page.locator("#reverse-reading-summary")).toHaveText(
    'Match the whole input with literal text "a".',
  );
  await expect(editor).toHaveValue(original);
  await expect(page.locator("#reverse-reading-fragments code")).toHaveText([
    "^",
    String.raw`\141`,
    "$",
  ]);
  await field.fill(String.raw`pin = r'^\d{4}$'`);
  await page.locator("#reverse-button").click();
  await expect(page.locator("#reverse-reading-summary")).toHaveText(
    "Match the whole input with exactly 4 digits (0–9). Read as JavaScript.",
  );
  await expect(editor).toHaveValue("start\n4 digit\nend");
});
