import { expect, test } from "@playwright/test";

test("shell rapi di 360 px", async ({ page }) => {
  await page.goto("/masuk");

  await expect(
    page.getByRole("heading", { name: "Masuk atau daftar" }),
  ).toBeVisible();

  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasOverflow).toBe(false);

  const submitButton = page.locator('form button[type="submit"]');
  const box = await submitButton.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);

  const fontFamily = await page.evaluate(
    () => getComputedStyle(document.body).fontFamily,
  );
  expect(fontFamily).toContain("Plus Jakarta Sans");
});

test.describe("mode gelap", () => {
  test.use({ colorScheme: "dark" });

  test("token gelap diterapkan", async ({ page }) => {
    await page.goto("/masuk");

    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect
      .poll(() =>
        page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      )
      .toBe("rgb(12, 24, 19)");
  });
});
