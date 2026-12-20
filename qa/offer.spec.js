import { expect, test } from "@playwright/test";

for (const [city, locale, timezoneId, price] of [
  ["Johannesburg", "en-ZA", "Africa/Johannesburg", "R499"],
  ["New York", "en-US", "America/New_York", "US$49.90"],
]) {
  test.describe(city, () => {
    test.use({ locale, timezoneId, reducedMotion: "reduce" });

    test("shows the local offer and keeps calculator results in rand", async ({
      page,
    }) => {
      await page.goto("/experience#calculator");
      await expect(page.locator("[data-outro-price]")).toHaveText(price);

      const annual = page.locator("#annual");
      const slider = page.locator("#value");
      await expect(annual).toHaveText("R135,000");
      await expect(slider).toBeInViewport();
      await slider.press("ArrowRight");
      await expect(annual).toHaveText("R148,500");
      await expect(page.locator("#monthly")).toContainText("R12,375");
    });
  });
}

test.describe("without JavaScript", () => {
  test.use({
    javaScriptEnabled: false,
    locale: "en-US",
    timezoneId: "America/New_York",
  });

  test("keeps the static rand offer and noindex", async ({ page }) => {
    await page.goto("/experience");
    await expect(page.locator("[data-outro-price]")).toHaveText("R499");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
  });
});
