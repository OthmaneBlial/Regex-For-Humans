import { expect, test } from "@playwright/test";
import { compile } from "../../index.js";
import { LIMITS } from "../../src/parser.js";

test("cold matching starts without parser modules and keeps the source budget and recovery", async ({
  page,
}) => {
  const blocked = [];
  await page.route(/\/src\/(?:parser|ast|diagnostics)\.js(?:\?|$)/u, (route) => {
    blocked.push(route.request().url());
    return route.abort();
  });
  await page.goto("/web/language.html");
  const outcome = await page.evaluate(async (maxSourceLength) => {
    const { TestRunner } = await import("/web/test-runner.js");
    const runner = new TestRunner(() => new Worker("/web/match-worker.js", { type: "module" }));
    const payload = {
      source: "^(?<value>😀)$",
      flags: "u",
      mode: "full",
      captureCount: 1,
      cases: [
        { id: 1, text: "😀", expected: true },
        { id: 2, text: "", expected: false },
      ],
    };
    try {
      const cold = await runner.run(payload);
      let rejected;
      try {
        await runner.run({
          source: "a".repeat(maxSourceLength + 1),
          flags: "u",
          mode: "full",
          cases: [],
        });
      } catch (error) {
        rejected = { code: error.code, message: error.message };
      }
      const recovered = await runner.run(payload);
      return { cold, rejected, recovered };
    } finally {
      runner.cancel();
    }
  }, LIMITS.regexSourceLength);
  expect(blocked).toEqual([]);
  expect(outcome.cold.map((result) => result.pass)).toEqual([true, true]);
  expect(outcome.cold[0].matches[0].range).toEqual({ start: 0, end: 2 });
  expect(outcome.cold[0].matches[0].captures[0].value).toBe("😀");
  expect(outcome.rejected).toEqual({
    code: "WORKER_ERROR",
    message: "Invalid regex test request.",
  });
  expect(outcome.recovered.map((result) => result.pass)).toEqual([true, true]);
});

test("pathological and compiler-generated bounded regexes time out without blocking recovery", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests");
  const bounded = compile(
    ["start", ...Array(20).fill("between 1 and 1000 digits"), "end"].join("\n"),
  );
  const outcome = await page.evaluate(async (boundedSource) => {
    const { TestRunner } = await import("/web/test-runner.js");
    let starts = 0;
    const runner = new TestRunner(() => {
      starts += 1;
      return new Worker("/web/match-worker.js", { type: "module" });
    }, 1000);
    const normal = await runner.run({
      source: "^a+$",
      flags: "u",
      mode: "full",
      cases: [{ id: 1, text: "aaa", expected: true }],
    });
    const timedOut = [];
    const recovered = [];
    for (const [source, text] of [
      ["^(a+)+$", `${"a".repeat(2047)}!`],
      ["(a+)+", `${"a".repeat(2047)}!`],
      [boundedSource, `${"7".repeat(2047)}!`],
    ]) {
      let stopped = false;
      try {
        runner.timeoutMs = 150;
        await runner.run({
          source,
          flags: "u",
          mode: "full",
          cases: [{ id: 2, text, expected: false }],
        });
      } catch (error) {
        stopped = error.code === "TIMEOUT";
      }
      timedOut.push(stopped);
      runner.timeoutMs = 1000;
      recovered.push(
        await runner.run({
          source: "^b+$",
          flags: "u",
          mode: "full",
          cases: [{ id: 3, text: "bbb", expected: true }],
        }),
      );
    }
    runner.cancel();
    return { normal, timedOut, recovered, starts };
  }, bounded.source);
  expect(outcome.normal[0].pass).toBe(true);
  expect(outcome.timedOut).toEqual([true, true, true]);
  expect(outcome.recovered.every((results) => results[0].pass)).toBe(true);
  expect(outcome.starts).toBe(4);
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
});

test("worker accepts regex source expanded by Unicode escaping", async ({ page }) => {
  await page.goto("/?tool=rules&tool=tests");
  const character = "\u2028";
  const rules = `"${character.repeat(LIMITS.sourceLength - 2)}"`;
  const result = compile(rules);
  expect(rules.length).toBe(LIMITS.sourceLength);
  expect(result.source.length).toBeGreaterThan(LIMITS.sourceLength);
  expect(result.source.length).toBe((LIMITS.sourceLength - 2) * 8);
  expect(result.source.length).toBeLessThanOrEqual(LIMITS.regexSourceLength);

  const outcome = await page.evaluate(
    async ({ source, flags, sample, maxSourceLength }) => {
      const { TestRunner } = await import("/web/test-runner.js");
      const runner = new TestRunner(() => new Worker("/web/match-worker.js", { type: "module" }));
      const match = await runner.run({
        source,
        flags,
        mode: "full",
        cases: [{ id: 1, text: sample, expected: false }],
      });
      let oversizedRejected = false;
      try {
        await runner.run({
          source: "x".repeat(maxSourceLength + 1),
          flags: "u",
          mode: "full",
          cases: [],
        });
      } catch (error) {
        oversizedRejected = error.code === "WORKER_ERROR";
      }
      return { match, oversizedRejected };
    },
    {
      source: result.source,
      flags: result.flags,
      sample: "x",
      maxSourceLength: LIMITS.regexSourceLength,
    },
  );
  expect(outcome.match[0].pass).toBe(true);
  expect(outcome.oversizedRejected).toBe(true);
});

test("worker rejects malformed examples with stable errors", async ({ page }) => {
  await page.goto("/?tool=rules&tool=tests");
  const outcome = await page.evaluate(async () => {
    const { TestRunner } = await import("/web/test-runner.js");
    const runner = new TestRunner(() => new Worker("/web/match-worker.js", { type: "module" }));
    const invalidCases = [
      [null],
      [{}],
      [{ id: "1", text: "a", expected: true }],
      [{ id: 1, text: 1, expected: true }],
      [{ id: 1, text: "a", expected: 1 }],
      [
        { id: 1, text: "a", expected: true },
        { id: 1, text: "b", expected: false },
      ],
      Array(1),
      [{ id: 1, text: "a".repeat(2049), expected: false }],
      [{ id: 1, text: "😀".repeat(1025), expected: false }],
    ];
    const errors = [];
    for (const cases of invalidCases) {
      try {
        await runner.run({ source: "a", flags: "u", mode: "full", cases });
        errors.push(null);
      } catch (error) {
        errors.push({ code: error.code, message: error.message });
      }
    }
    const recovered = await runner.run({
      source: "a",
      flags: "u",
      mode: "full",
      cases: [{ id: 2, text: "a", expected: true }],
    });
    return { errors, recovered };
  });
  expect(outcome.errors).toEqual(
    Array(9).fill({ code: "WORKER_ERROR", message: "An example is too long or invalid." }),
  );
  expect(outcome.recovered[0].pass).toBe(true);
});

test("worker startup errors use the regular error code and extra payload IDs cannot cause timeouts", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests");
  const outcome = await page.evaluate(async () => {
    const { TestRunner } = await import("/web/test-runner.js");
    let blocked = true;
    const runner = new TestRunner(() => {
      if (blocked) {
        blocked = false;
        throw new Error("Worker construction blocked");
      }
      return new Worker("/web/match-worker.js", { type: "module" });
    });
    const payload = {
      source: "^a+$",
      flags: "u",
      mode: "full",
      cases: [
        { id: 101, text: "aaa", expected: true },
        { id: 102, text: "bbb", expected: false },
      ],
    };
    let startup;
    try {
      await runner.run(payload);
    } catch (error) {
      startup = { code: error.code, message: error.message };
    }
    const recovered = [];
    for (const id of [999, 0]) recovered.push(await runner.run({ ...payload, id }));
    return { startup, recovered };
  });
  expect(outcome.startup).toEqual({
    code: "WORKER_ERROR",
    message: "Worker construction blocked",
  });
  for (const results of outcome.recovered) {
    expect(results.map((result) => result.id)).toEqual([101, 102]);
    expect(results.every((result) => result.pass)).toBe(true);
  }
  await expect(page.locator("#test-summary")).toHaveText("4 of 4 examples behave as expected");
});

test("oversized and HTML-like rules are rejected or rendered as text", async ({ page }) => {
  await page.goto("/?tool=rules&tool=tests");
  const editor = page.getByRole("textbox", { name: "Write your rules" });
  await editor.fill(`"${"x".repeat(16_385)}"`);
  await expect(page.locator("#diagnostic")).toContainText(
    "Rules cannot exceed 16384 UTF-16 code units",
  );
  await editor.fill('"<img src=x onerror=alert(1)>"');
  await expect(page.locator("#regex-output")).toContainText("<img src=x onerror=alert");
  await expect(page.locator("img")).toHaveCount(0);
});

test("long literal explanations wrap within the trace viewport and keep source selection working", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests");
  await expect(page.locator("#regex-output")).toHaveText("/^ABC\\d{3}$/u");
  const editor = page.locator("#rules-input");
  const viewport = page.viewportSize();
  for (const length of [4096, LIMITS.sourceLength - 2]) {
    const rules = JSON.stringify("x".repeat(length));
    const result = compile(rules);
    await editor.fill(rules);
    await expect(page.locator("#compile-state")).toHaveText("Compiled");
    await expect(page.locator("#regex-output")).toHaveText(`/${result.source}/${result.flags}`);
    await expect(page.locator("#copy-button")).toBeEnabled();
    for (const width of [viewport.width, 320]) {
      await page.setViewportSize({ width, height: viewport.height });
      expect(
        await page
          .locator("#trace-list")
          .evaluate((trace) => trace.scrollWidth <= trace.clientWidth),
      ).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      const explanation = page.locator("#trace-list button").first();
      await explanation.focus();
      expect(
        await explanation.evaluate((element) => {
          const box = element.getBoundingClientRect();
          const clip = element.parentElement.getBoundingClientRect();
          const style = getComputedStyle(element);
          const width = Number.parseFloat(style.outlineWidth);
          const extent = Number.parseFloat(style.outlineOffset) + width;
          return (
            element.matches(":focus-visible") &&
            width > 0 &&
            box.left - extent >= clip.left &&
            box.right + extent <= clip.right
          );
        }),
      ).toBe(true);
      await explanation.press("Enter");
      await expect(editor).toBeFocused();
      expect(await editor.evaluate((input) => [input.selectionStart, input.selectionEnd])).toEqual([
        0,
        rules.length,
      ]);
    }
  }
});

test("long unknown rules keep diagnostics within the viewport", async ({ page }) => {
  await page.goto("/?tool=rules&tool=tests");
  const editor = page.getByRole("textbox", { name: "Write your rules" });
  await editor.fill("unsupported".repeat(500));
  await expect(page.locator("#diagnostic")).toContainText("Unsupported rule");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole("button", { name: "Go to error", exact: true }).click();
  await expect(editor).toBeFocused();
});
