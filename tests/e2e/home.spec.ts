import { expect, test } from "@playwright/test";

test("beranda menampilkan nama aplikasi", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "SeimbangKu" })).toBeVisible();
});
