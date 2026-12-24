import { expect, test } from "@playwright/test";

test("a linked recipe is marked in its list without moving the initial page", async ({ page }) => {
  await page.goto("/?example=git-object-hash&tool=rules&tool=tests&tool=recipes");
  const current = page.locator('#example-list [aria-current="true"]');
  await expect(current).toHaveAttribute("data-scenario", "git-object-hash");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("the default first recipe leaves the document and carousel at their start", async ({
  page,
}) => {
  await page.goto("/?tool=rules&tool=tests&tool=recipes");
  const first = page.locator("#example-list [data-scenario]").first();
  await expect(first).toHaveAttribute("aria-current", "true");
  const offsets = await page.evaluate(() => {
    const result = [];
    for (let box = document.getElementById("example-list"); box; box = box.parentElement)
      result.push(box.scrollTop, box.scrollLeft);
    return result;
  });
  expect(offsets.every((offset) => offset === 0)).toBe(true);
});
