import { expect, test } from "@playwright/test";

test("daftar lewat halaman masuk lalu hapus akun", async ({ page }) => {
  const email = `uji-e2e-${Date.now()}@example.com`;
  const password = "rahasia-uji-123";

  await page.goto("/masuk");
  await page.getByRole("button", { name: "Daftar" }).click();

  await page.getByLabel("Nama").fill("Raka E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill(password);
  await page.getByRole("button", { name: "Buat akun" }).click();

  await expect(page).toHaveURL("/tujuan", { timeout: 15_000 });

  const session = await page.request.get("/api/auth/get-session");
  expect(await session.json()).toMatchObject({ user: { email } });

  const deleted = await page.request.delete("/api/account", {
    data: { password },
  });
  expect(deleted.ok()).toBe(true);

  const after = await page.request.get("/api/auth/get-session");
  expect(await after.json()).toBeNull();
});
