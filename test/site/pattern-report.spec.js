import { expect, test } from "@playwright/test";

for (const surface of ["homepage", "workshop"]) {
  test(`${surface} previews a pattern before opening the GitHub issue form`, async ({ page }) => {
    await page.addInitScript(() => {
      window.open = (url, target, features) => {
        document.documentElement.dataset.report = JSON.stringify({ url, target, features });
        return null;
      };
    });
    const pattern = "/^private[]$/u";
    if (surface === "homepage") {
      await page.goto("/");
      await page.getByRole("tab", { name: "Read regex" }).click();
      await page.locator("#pg-text").fill("private sample");
      await page.locator("#pg-regex-input").fill(pattern);
    } else {
      await page.goto("/workshop/");
      await page.locator("#workspace-input").fill(pattern);
      await page.locator("#workspace-open").click();
    }
    await page.getByText("Report this pattern", { exact: true }).click();
    const field = page.getByLabel("Pattern to send");
    await expect(field).toBeVisible();
    await expect(field).toHaveValue(pattern);
    await expect(page.locator("html")).not.toHaveAttribute("data-report");
    const reduced = "/^a[]$/u";
    await field.fill(reduced);
    await page.getByRole("button", { name: "Open issue draft on GitHub" }).click();
    const { url, target, features } = JSON.parse(
      await page.locator("html").getAttribute("data-report"),
    );
    const link = new URL(url);
    expect(link.origin + link.pathname).toBe(
      "https://github.com/OthmaneBlial/Regex-For-Humans/issues/new",
    );
    expect(Object.fromEntries(link.searchParams)).toEqual({
      template: "bug_report.yml",
      title: "Pattern the reader could not process",
      rules: reduced,
    });
    expect(target).toBe("_blank");
    expect(features).toBe("noopener,noreferrer");

    await page.locator(surface === "homepage" ? "#pg-regex-input" : "#reverse-regex").fill("/a/u");
    await expect(page.getByText("Report this pattern", { exact: true })).toBeHidden();
  });
}
