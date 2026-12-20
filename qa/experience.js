import { expect } from "@playwright/test";

export async function expectAtChapter(page, selector) {
  await expect
    .poll(
      () =>
        page
          .locator(selector)
          .evaluate((element) => Math.abs(element.getBoundingClientRect().top)),
      { timeout: 8_000 },
    )
    .toBeLessThan(6);
}

export async function openExperience(page, anchor = "") {
  const response = await page.goto(`/experience${anchor}`);
  expect(response?.ok()).toBe(true);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex",
  );
  await expect(page.locator(".graphics canvas")).toBeVisible();
}
