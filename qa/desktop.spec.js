import { expect, test } from "@playwright/test";
import { expectAtChapter, openExperience } from "./experience.js";

test("the light chapters stay pinned and hand off in both directions", async ({
  page,
}) => {
  await openExperience(page, "#method");
  const method = page.locator(".method");
  const calculator = page.locator(".calculator");
  await expect(method).toHaveCSS("position", "fixed");
  await expect(calculator).toHaveCSS("position", "fixed");
  const seek = (id) =>
    page.locator(id).evaluate((node) =>
      scrollTo({
        top: scrollY + node.getBoundingClientRect().top + innerHeight * 0.35,
        behavior: "instant",
      }),
    );
  await seek("#method");
  await expect(method).toHaveCSS("opacity", "1");
  await expect(calculator).toHaveJSProperty("inert", true);
  await seek("#calculator");
  await expect(calculator).toHaveCSS("opacity", "1");
  await expect(method).toHaveJSProperty("inert", true);
  await expect(calculator.locator("input").first()).toBeEnabled();
  const before = await page.evaluate(() => scrollY);
  const bounds = await calculator.boundingBox();
  await page.mouse.move(1050, 395);
  await page.mouse.wheel(0, 120);
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBeGreaterThan(before + 50);
  expect((await calculator.boundingBox()).y).toBeCloseTo(bounds.y, 0);
});

test("the opening cue glides into the chapter rail and chapter links reveal their content", async ({
  page,
}) => {
  await openExperience(page);
  const cue = page.getByRole("link", { name: "Scroll to explore" });
  const intro = page.locator(".opening .intro");
  const y = (await intro.boundingBox()).y;
  await page.evaluate(() => scrollTo({ top: 70, behavior: "instant" }));
  expect((await intro.boundingBox()).y).toBeCloseTo(y, 0);
  await page.evaluate(() => {
    window.cueOffsets = [];
    addEventListener("scroll", () => window.cueOffsets.push(scrollY), {
      passive: true,
    });
  });
  await cue.click();
  await expect(page).toHaveURL(/#claim$/);
  await expect(page.locator("#claim")).not.toBeFocused();
  await expect(page.locator("#claim .copy")).toHaveCSS("opacity", "1");
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.cueOffsets.some((y) => y > 70 && y < scrollY - 5),
      ),
    )
    .toBe(true);
  const rail = page.getByRole("navigation", { name: "Experience chapters" });
  await rail.getByRole("link", { name: "Position zero" }).click();
  await expect(page.locator("#position .copy")).toHaveCSS("opacity", "1");
  await rail.getByRole("link", { name: "Method" }).click();
  await expect(page.locator("#method .method")).toHaveCSS("opacity", "1");
  await page.locator("#cognexa").evaluate((element) =>
    scrollTo({
      top: scrollY + element.getBoundingClientRect().top + innerHeight * 0.75,
      behavior: "instant",
    }),
  );
  await expect(page.locator("header")).toHaveClass(/is-past/);
});

test("global pointer feedback follows the cursor and respects motion preferences", async ({
  page,
}) => {
  await page.route("**/assets/scene-*.js", (route) => route.abort());
  await page.goto("/experience");
  const trail = page.locator(".pointer-trail");
  const pulse = page.locator(".pointer-pulse");
  await page.mouse.move(400, 470);
  await expect(trail).toHaveCSS("translate", "400px 470px");
  await page.mouse.move(430, 470);
  await expect(page.locator(".pointer-bits").first()).toHaveText(
    /^[01](?:\s*[01]){3,8}$/,
  );
  await page.mouse.click(400, 470);
  await expect(pulse).toHaveCSS("translate", "400px 470px");
  await page.mouse.down();
  await page.mouse.move(600, 470, { steps: 5 });
  await page.mouse.up();
  await expect(pulse).toHaveCSS("translate", "400px 470px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.mouse.click(620, 470);
  await expect(trail).toHaveCSS("opacity", "0");
  await expect(page.locator(".pointer-bits").first()).toHaveCSS("opacity", "0");
  await expect(pulse).toHaveCSS("translate", "400px 470px");
});

test("page metadata and local-only links render without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const page = await context.newPage();
    const response = await page.goto("/experience#project-4");
    expect(response?.ok()).toBe(true);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /web design and SEO/,
    );
    await expect(page.locator("#proof .project")).toHaveCount(7);
    await expect(page.locator("#project-4 h2 a")).toHaveAttribute("href", "#");
    await expect(page.locator('a[href]:not([href^="#"])')).toHaveCount(0);
    const footer = page.locator("footer");
    await expect(footer.locator("a")).toHaveCount(26);
    await expect(
      footer.getByRole("link", { name: "Work", exact: true }),
    ).toHaveAttribute("href", "#proof");
    await expect(footer.getByRole("link", { name: "Terms" })).toHaveAttribute(
      "href",
      "#",
    );
    await expectAtChapter(page, "#project-4");
    const robots = await context.request.get("/robots.txt");
    expect(robots.ok()).toBe(true);
    expect(robots.headers()["content-type"]).toMatch(/^text\/plain/);
    expect(await robots.text()).toMatch(/^User-agent: \*\s+Allow: \/\s*$/);
  } finally {
    await context.close();
  }
});

test("the gallery supports card clicks, keyboard navigation and background drags", async ({
  page,
}) => {
  await openExperience(page, "#project-4");
  await expectAtChapter(page, "#project-4");
  const rail = page.getByRole("navigation", { name: "Experience chapters" });
  await expect(rail.getByRole("link", { name: "Demand" })).toHaveAttribute(
    "data-steps",
    "2",
  );
  await expect(rail.getByRole("link", { name: "Proof" })).toHaveAttribute(
    "aria-current",
    "location",
  );
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );

  await page.mouse.click(1212, 438);
  await expectAtChapter(page, "#project-5");

  const previous = page.getByRole("button", { name: "Previous project" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await expectAtChapter(page, "#project-4");
  await page.mouse.move(750, 650);
  await expect(page.locator(".experience")).not.toHaveClass(/is-over-project/);
  await page.mouse.down();
  await page.mouse.move(550, 650, { steps: 7 });
  await expect(page.locator(".experience")).toHaveClass(/is-dragging-project/);
  await page.mouse.up();
  await expectAtChapter(page, "#project-5");
  await expect(page.locator("#project-4 h2 a")).toHaveAttribute("href", "#");
});

test("a small wheel movement settles back on the gallery stop", async ({
  page,
}) => {
  await openExperience(page, "#project-4");
  const project = page.locator("#project-4");
  const offset = () =>
    project.evaluate((section) =>
      Math.abs(section.getBoundingClientRect().top),
    );
  await expect.poll(offset).toBeLessThanOrEqual(1);
  await page.evaluate(() => {
    const start = scrollY;
    window.galleryWheelOffset = 0;
    addEventListener("scroll", () => {
      window.galleryWheelOffset = Math.max(
        window.galleryWheelOffset,
        Math.abs(scrollY - start),
      );
    });
  });
  await page.mouse.move(960, 390);
  await page.mouse.wheel(0, 12);
  await expect
    .poll(() => page.evaluate(() => window.galleryWheelOffset))
    .toBeGreaterThan(8);
  await expect.poll(offset).toBeLessThanOrEqual(1);
});

test("idle scrolling settles across the page after wheel and keyboard input", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/experience");
  await page.mouse.move(1100, 400);
  for (const selector of [
    "#claim",
    "#position",
    "#services",
    "#founders",
    "footer",
  ]) {
    const target = await page.locator(selector).evaluate((section) => {
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      const end =
        document.scrollingElement.scrollHeight -
        document.scrollingElement.clientHeight;
      const stop = Math.min(
        end,
        Math.floor(section.getBoundingClientRect().top + scrollY - margin),
      );
      scrollTo({ top: stop, behavior: "instant" });
      window.leftSnapStop = false;
      function observeMovement() {
        if (Math.abs(scrollY - stop) <= 8) return;
        window.leftSnapStop = true;
        removeEventListener("scroll", observeMovement);
      }
      addEventListener("scroll", observeMovement);
      return stop;
    });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    if (selector === "#founders") await page.locator("body").press("ArrowDown");
    else await page.mouse.wheel(0, selector === "footer" ? -12 : 12);
    await expect
      .poll(() => page.evaluate(() => window.leftSnapStop))
      .toBe(true);
    await expect
      .poll(() => page.evaluate((y) => Math.abs(scrollY - y), target))
      .toBeLessThanOrEqual(1);
  }
});

test("gallery swipes step once and preserve vertical touch scrolling", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await openExperience(page, "#project-4");
    await expectAtChapter(page, "#project-4");
    const cdp = await context.newCDPSession(page);
    const drag = async (x, y, dx, dy) => {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y, id: 1 }],
      });
      for (let step = 1; step <= 5; step++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [
            { x: x + (dx * step) / 5, y: y + (dy * step) / 5, id: 1 },
          ],
        });
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    };
    await drag(280, 650, -180, 2);
    await expectAtChapter(page, "#project-5");
    await drag(100, 475, 180, 2);
    await expectAtChapter(page, "#project-4");
    await page.evaluate(() => {
      const start = document
        .querySelector("#project-4")
        .getBoundingClientRect().top;
      const end = document
        .querySelector("#project-5")
        .getBoundingClientRect().top;
      scrollTo({
        top: scrollY + start + (end - start) * 0.47,
        behavior: "instant",
      });
    });
    await expect(page.locator("#project-4")).toHaveAttribute(
      "data-current",
      "",
    );
    await expect(page.locator("#project-5 .copy")).toHaveCSS("opacity", "0");
    await drag(105, 470, 155, 0);
    await expectAtChapter(page, "#project-3");
    await page
      .locator("#project-1")
      .evaluate((element) => element.scrollIntoView());
    await expectAtChapter(page, "#project-1");
    await drag(100, 475, 180, 2);
    await expectAtChapter(page, "#project-1");
    const y = await page.evaluate(() => scrollY);
    await drag(200, 495, 3, -140);
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeGreaterThan(y + 50);
    await expectAtChapter(page, "#project-1");
  } finally {
    await context.close();
  }
});

test("wheel input reads overflow inside Demand before moving the scene", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1001, height: 270 });
  await openExperience(page, "#claim");
  const copy = page.locator("#claim .copy");
  await expect(copy).toHaveCSS("opacity", "1");
  expect(
    await copy.evaluate((el) => el.scrollHeight - el.clientHeight),
  ).toBeGreaterThan(20);
  const before = await page.evaluate(() => scrollY);
  const bounds = await copy.boundingBox();
  await page.mouse.move(bounds.x + 20, bounds.y + 22);
  await page.mouse.wheel(0, 65);
  const innerScroll = () => copy.evaluate((el) => el.scrollTop);
  await expect.poll(innerScroll).toBeGreaterThan(8);
  expect(await page.evaluate(() => scrollY)).toBe(before);

  await copy.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const bottom = await innerScroll();
  await page.mouse.wheel(0, -35);
  await expect.poll(innerScroll).toBeLessThan(bottom - 8);
  expect(await page.evaluate(() => scrollY)).toBe(before);

  await copy.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.mouse.wheel(0, 70);
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBeGreaterThan(before + 20);
});

test("the demand copy clears the chapter rail at short viewport heights", async ({
  page,
}) => {
  await openExperience(page);
  for (const size of [
    { width: 1280, height: 720 },
    { width: 769, height: 439 },
    { width: 1001, height: 439 },
    { width: 667, height: 375 },
  ]) {
    await page.setViewportSize(size);
    await page.evaluate(() => {
      const start = document
        .querySelector("#claim")
        .getBoundingClientRect().top;
      const end = document
        .querySelector("#project-1")
        .getBoundingClientRect().top;
      scrollTo({
        top: scrollY + start + (end - start) * 0.72 - innerHeight,
        behavior: "instant",
      });
    });
    const copy = page.locator(".stakes");
    await expect(copy).toHaveCSS("opacity", "1");
    const fits = await copy.evaluate((element) => {
      const rail = document.querySelector(".rail");
      const limit = rail.getClientRects().length
        ? rail.getBoundingClientRect().top
        : innerHeight;
      return (
        element.getBoundingClientRect().bottom < limit &&
        element.scrollHeight <= element.clientHeight + 1
      );
    });
    expect(fits, `${size.width} × ${size.height}`).toBe(true);
    const status = page.locator(".page-progress");
    await expect(status).toHaveText("");
    await expect(status).toBeVisible();
    await expect(page.locator(".rail")).toBeVisible({
      visible: size.width > 768,
    });
    if (size.height <= 540) {
      await page.evaluate(() => {
        const start = document
          .querySelector("#claim")
          .getBoundingClientRect().top;
        const end = document
          .querySelector("#project-1")
          .getBoundingClientRect().top;
        scrollTo({
          top: scrollY + start + (end - start) * 0.22 - innerHeight,
          behavior: "instant",
        });
      });
      const claim = page.locator("#claim .copy");
      await expect(claim).toHaveCSS("opacity", "1");
      const [text, indicator] = await Promise.all([
        claim.boundingBox(),
        status.boundingBox(),
      ]);
      expect(text.y).toBeGreaterThan(indicator.y + indicator.height);
      expect(text.y + text.height).toBeLessThan(size.height);
    }
  }
});

test("the 3D stage ends before the founder content at short desktop height", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1001, height: 439 });
  await openExperience(page, "#cognexa");
  await expectAtChapter(page, "#cognexa");
  await expect(page.locator(".cognexa-screen")).toHaveCSS("opacity", "1");
  await expect(page.getByRole("link", { name: "Cognexa ↗" })).toBeVisible();
  for (const offset of [-160, 0, 350]) {
    await page.locator("#founders").evaluate((section, delta) => {
      window.scrollTo({
        top: section.getBoundingClientRect().top + scrollY + delta,
        behavior: "instant",
      });
    }, offset);
    const { stageBottom, boundary, founderTop } = await page.evaluate(() => ({
      stageBottom: document.querySelector(".stage").getBoundingClientRect()
        .bottom,
      boundary: document
        .querySelector(".stage-viewport")
        .getBoundingClientRect().bottom,
      founderTop: document.querySelector("#founders").getBoundingClientRect()
        .top,
    }));
    expect(stageBottom).toBeLessThanOrEqual(boundary + 1);
    expect(boundary).toBeLessThanOrEqual(founderTop + 1);
  }

  await expect(
    page.getByRole("link", { name: "Our full story ↗" }),
  ).toBeVisible();
});

test("the hero uses the self-hosted reference typefaces", async ({ page }) => {
  await openExperience(page);
  const typography = await page.evaluate(async () => {
    const title = getComputedStyle(document.querySelector("h1"));
    const text = getComputedStyle(
      document.querySelector(".intro > p:last-of-type"),
    );
    const eyebrow = getComputedStyle(document.querySelector(".intro .eyebrow"));
    const loaded = await Promise.all(
      [title, text, eyebrow].map((style) =>
        document.fonts.load(
          `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
        ),
      ),
    );
    return {
      families: loaded.map((faces) => faces[0]?.family.replace(/"/g, "")),
      weight: title.fontWeight,
    };
  });
  expect(typography).toEqual({
    families: ["Archivo", "Inter", "IBM Plex Mono"],
    weight: "700",
  });
});
