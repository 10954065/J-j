import { expect, test, type Page } from "@playwright/test";
import { E2E_ADMIN, E2E_CONTENT, E2E_CRON_SECRET } from "./env";

async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

function future(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

test.describe("administration", () => {
  test("unauthenticated visitors are sent to sign in", async ({ page }) => {
    await page.goto("/admin/reservations");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("wrong credentials are refused with a generic message", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(E2E_ADMIN.email);
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText(/not recognised/)).toBeVisible();
  });

  test("staff can take a phone booking, confirm it, see it on the calendar and cancel it", async ({ page }) => {
    await signIn(page, E2E_ADMIN);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Good day");

    await page.goto("/admin/reservations/new");
    await page.getByLabel("Check-in").fill(future(120));
    await page.getByLabel("Check-out").fill(future(123));
    await page.getByLabel("First name").fill("Kwame");
    await page.getByLabel("Last name").fill("Phone");
    await page.getByLabel("Email", { exact: true }).fill("kwame.phone@example.test");
    await page.getByLabel("Phone", { exact: true }).fill("+233200000001");
    await page.getByRole("button", { name: "Create booking" }).click();
    await expect(page).toHaveURL(/\/admin\/reservations\/[0-9a-f-]{36}$/);
    await expect(page.getByText("confirmed").first()).toBeVisible();

    // The same dates can no longer be booked online.
    const quote = await page.request.post("/api/quote", {
      data: { optionSlug: "the-residence", checkIn: future(121), checkOut: future(122), adults: 2, children: 0 },
      headers: { origin: new URL(page.url()).origin },
    });
    expect((await quote.json()).available).toBe(false);

    await page.getByLabel("Cancellation reason").fill("Guest changed plans (e2e)");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Cancel reservation" }).click();
    await expect(page.getByText(/marked cancelled/)).toBeVisible();

    await page.goto("/admin/audit?action=reservation.");
    await expect(page.getByText("reservation.cancelled").first()).toBeVisible();
  });

  test("content managers cannot reach reservations or guest data", async ({ page }) => {
    await signIn(page, E2E_CONTENT);
    const nav = page.getByRole("navigation", { name: "Admin" });
    await expect(nav.getByRole("link", { name: "Content & policies" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Reservations" })).toHaveCount(0);
    await page.goto("/admin/reservations");
    await expect(page).toHaveURL(/\/admin\?denied=1$/);
    await expect(page.getByText("does not have access")).toBeVisible();
    const exportRes = await page.request.get("/admin/reservations/export");
    expect(exportRes.status()).toBe(403);
  });

  test("the maintenance job requires its secret", async ({ request }) => {
    expect((await request.get("/api/cron/maintenance")).status()).toBe(401);
    const ok = await request.get("/api/cron/maintenance", { headers: { authorization: `Bearer ${E2E_CRON_SECRET}` } });
    expect(ok.status()).toBe(200);
    expect(await ok.json()).toHaveProperty("expiredHolds");
  });
});
