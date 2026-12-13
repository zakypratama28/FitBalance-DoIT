import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "rahasia-uji-123";

let account: { email: string; password: string } | null = null;

test.afterEach(async ({ page }) => {
  if (account) {
    await page.request.delete("/api/account", {
      data: { password: account.password },
    });
    account = null;
  }
});

async function signUp(page: Page) {
  const email = `uji-e2e-${Date.now()}-${Math.floor(Math.random() * 1000)}@example.com`;
  const response = await page.request.post("/api/auth/sign-up/email", {
    data: { name: "Raka Uji", email, password: PASSWORD },
  });
  expect(response.ok()).toBe(true);
  account = { email, password: PASSWORD };
}

async function openTujuan(page: Page) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/tujuan$/);
}

async function goToSkrining(page: Page) {
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/skrining\?goal=lose$/);
}

async function fillBodyData(page: Page, birthDate: string) {
  await page.getByLabel("Tanggal lahir", { exact: true }).fill(birthDate);
  await page.getByLabel("Tinggi (cm)", { exact: true }).fill("170");
  await page.getByLabel("Berat (kg)", { exact: true }).fill("70");
  await page
    .getByLabel("Berat tujuan (kg), boleh dikosongkan", { exact: true })
    .fill("67");
}

test("alur onboarding sampai beranda dan cabut consent", async ({ page }) => {
  await signUp(page);
  await openTujuan(page);

  await expect(
    page.getByRole("img", { name: "Langkah 1 dari 4" }),
  ).toBeVisible();
  await goToSkrining(page);

  await expect(
    page.getByRole("img", { name: "Langkah 2 dari 4" }),
  ).toBeVisible();
  await page
    .getByLabel(/Saya setuju data kesehatan/, { exact: false })
    .check();
  await page.getByRole("button", { name: "Lanjut" }).click();

  await expect(page).toHaveURL(/\/data\?goal=lose$/, { timeout: 15_000 });
  await fillBodyData(page, "2001-01-01");
  await page.getByRole("button", { name: "Hitung targetku" }).click();

  await expect(page).toHaveURL(/\/target$/, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { name: "Ini perkiraan targetmu" }),
  ).toBeVisible();
  await expect(page.getByText("1.758")).toBeVisible();

  await page.getByRole("link", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(
    page.getByRole("heading", { name: "Selamat datang, Raka" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Buka profil" }).click();
  await expect(page.getByRole("heading", { name: "Profil" })).toBeVisible();
  await expect(page.getByText("Disetujui")).toBeVisible();

  await page
    .getByRole("button", { name: /Izin data kesehatan/ })
    .click();
  await expect(page.getByText("Dicabut")).toBeVisible();

  await page.getByRole("link", { name: "Kembali ke beranda" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(
    page.getByText(/Izin data kesehatan dicabut/),
  ).toBeVisible();
});

test("usia di bawah 18 diblokir tanpa menyimpan profil", async ({ page }) => {
  await signUp(page);
  await openTujuan(page);
  await goToSkrining(page);

  await page
    .getByLabel(/Saya setuju data kesehatan/, { exact: false })
    .check();
  await page.getByRole("button", { name: "Lanjut" }).click();

  await expect(page).toHaveURL(/\/data\?goal=lose$/, { timeout: 15_000 });
  await fillBodyData(page, "2010-01-01");
  await page.getByRole("button", { name: "Hitung targetku" }).click();

  await expect(
    page.getByRole("heading", { name: "Kita belum bisa memberi target" }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByText("Tidak ada data tubuh yang kami simpan."),
  ).toBeVisible();

  const profile = await page.request.get("/api/profile");
  expect(await profile.json()).toMatchObject({ profile: null });
});

test("skrining positif menyembunyikan angka", async ({ page }) => {
  await signUp(page);
  await openTujuan(page);
  await goToSkrining(page);

  await page
    .getByLabel(/Saya setuju data kesehatan/, { exact: false })
    .check();
  await page.getByLabel("Pertanyaan 1", { exact: true }).check();
  await page.getByLabel("Pertanyaan 2", { exact: true }).check();
  await page.getByRole("button", { name: "Lanjut" }).click();

  await expect(page).toHaveURL(/\/data\?goal=lose$/, { timeout: 15_000 });
  await fillBodyData(page, "2001-01-01");
  await page.getByRole("button", { name: "Hitung targetku" }).click();

  await expect(page).toHaveURL(/\/target$/, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { name: "Kamu tidak sendirian" }),
  ).toBeVisible();
  await expect(page.getByText("kkal per hari")).toHaveCount(0);

  await page.getByRole("link", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(
    page.getByText(/Angka target sedang disembunyikan/),
  ).toBeVisible();
});
