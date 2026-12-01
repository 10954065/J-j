import { expect, test, type APIRequestContext } from "@playwright/test";

/** Dates far enough ahead to be bookable, distinct per project so desktop and mobile runs don't collide. */
function stay(offsetDays: number, nights: number) {
  const start = new Date(Date.now() + offsetDays * 86_400_000);
  const end = new Date(start.getTime() + nights * 86_400_000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { checkIn: iso(start), checkOut: iso(end) };
}

const quote = (request: APIRequestContext, baseURL: string, body: object) =>
  request.post("/api/quote", { data: { optionSlug: "the-residence", adults: 2, children: 0, ...body }, headers: { origin: baseURL } });

test.describe("direct booking", () => {
  test("a guest can request a reservation end to end", async ({ page, baseURL }, info) => {
    const dates = stay(info.project.name === "mobile" ? 70 : 60, 3);
    await page.goto(`/reserve?checkIn=${dates.checkIn}&checkOut=${dates.checkOut}&adults=4`);

    const summary = page.getByRole("complementary", { name: "Reservation summary" });
    await expect(summary.getByText("Available")).toBeVisible();
    await expect(summary).toContainText("Total");
    await expect(summary).toContainText("2 bedrooms");
    await expect(summary).toContainText("Nothing is charged now");

    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("First name").fill("Efua");
    await page.getByLabel("Last name").fill("Test");
    await page.getByLabel("Email").fill(`efua.${info.project.name}@example.test`);
    await page.getByLabel("Phone / WhatsApp").fill("+233 20 000 0000");
    await page.getByRole("button", { name: "Review reservation" }).click();
    await expect(page.getByRole("heading", { name: "Review your reservation" })).toBeVisible();
    const submit = page.getByRole("button", { name: "Send reservation request" });
    await expect(submit).toBeDisabled();
    await page.getByRole("checkbox", { name: /I accept the/ }).check();
    await submit.click();

    await expect(page).toHaveURL(/\/booking\/JJ-[A-Z0-9]{6}$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("We have your request");
    await expect(page.getByText("Request — awaiting confirmation").first()).toBeVisible();

    // The held dates are no longer offered to anyone else.
    const again = await quote(page.request, baseURL!, dates);
    expect((await again.json()).available).toBe(false);
  });

  test("the booking page is private without access", async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("/booking/JJ-ABCDEF");
    await expect(page.getByRole("heading", { name: "Find your booking" })).toBeVisible();
    await context.close();
  });

  test("lookup does not reveal whether a reference exists", async ({ page }) => {
    await page.goto("/booking/lookup?ref=JJ-ZZZZZZ");
    await page.getByLabel("Email address").fill("nobody@example.test");
    await page.getByRole("button", { name: "Find my booking" }).click();
    await expect(page.getByText(/could not find a booking with those details/)).toBeVisible();
  });

  test("the server rejects invalid stays", async ({ request, baseURL }) => {
    const past = await quote(request, baseURL!, { checkIn: "2020-01-01", checkOut: "2020-01-03" });
    expect(await past.json()).toMatchObject({ available: false, code: "PAST_DATE" });
    const crowd = await quote(request, baseURL!, { ...stay(90, 2), adults: 13 });
    expect(await crowd.json()).toMatchObject({ available: false, code: "GUESTS_EXCEEDED" });
    const backwards = await quote(request, baseURL!, { checkIn: "2030-01-05", checkOut: "2030-01-03" });
    expect(await backwards.json()).toMatchObject({ available: false, code: "INVALID_DATES" });
  });

  test("cross-site requests to booking APIs are refused", async ({ request }) => {
    const res = await request.post("/api/reservations", { data: {}, headers: { origin: "https://evil.example" } });
    expect(res.status()).toBe(403);
  });
});
