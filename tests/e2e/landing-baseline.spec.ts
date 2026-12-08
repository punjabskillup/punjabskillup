import { expect, test } from "@playwright/test";

const viewports = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

for (const { width, height } of viewports) {
  test(`signed-out landing page baseline at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-type"]).toContain("text/html");
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("region", { name: "Highlights" })).toBeVisible();
    const carousel = page.locator(".deck");
    if (await carousel.isVisible()) {
      await carousel.hover();
    }
    await expect(page.locator("#deck-slide-1")).toHaveAttribute(
      "data-state",
      "active",
    );
    await expect(page.locator("#deck-slide-2")).toHaveAttribute(
      "aria-hidden",
      "true",
    );

    const reveals = page.locator(".reveal");
    for (let index = 0; index < (await reveals.count()); index += 1) {
      const reveal = reveals.nth(index);
      await reveal.scrollIntoViewIfNeeded();
      await expect(reveal).toHaveClass(/is-visible/);
      await expect
        .poll(() =>
          reveal.evaluate((element) => getComputedStyle(element).opacity),
        )
        .toBe("1");
    }

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator(".professor-visual")).toHaveClass(
      /is-loaded.*is-in-view/,
    );
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page.locator(".professor-image").evaluate((image) => {
          const element = image as HTMLImageElement;
          return element.complete && element.naturalWidth > 0;
        }),
      )
      .toBe(true);
    await expect(page.locator("#deck-slide-1")).toHaveAttribute(
      "data-state",
      "active",
    );
    await page.addStyleTag({
      content: `
        .shine::before { visibility: hidden !important; }
        .deck-fill { visibility: hidden !important; }
      `,
    });
    await expect(page).toHaveScreenshot(`landing-signed-out-${width}.png`, {
      fullPage: true,
      maxDiffPixelRatio: 0.02,
    });
  });
}
