import { expect, test } from "@playwright/test";
import { expectAtChapter, openExperience } from "./experience.js";

test("the phone navigation exposes its links without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 375, height: 667 },
  });
  try {
    const page = await context.newPage();
    await page.goto("/experience");
    await expect(
      page.getByRole("button", { name: "Menu", exact: true }),
    ).toHaveCount(0);
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    await nav.getByRole("link", { name: "Work", exact: true }).click();
    await expect(page).toHaveURL(/#proof$/);
  } finally {
    await context.close();
  }
});

test("the first gallery stop exposes its controls at fractional offsets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openExperience(page, "#project-1");
  await expectAtChapter(page, "#project-1");
  await expect(
    page.getByRole("button", { name: "Next project" }),
  ).toBeVisible();
  await expect(page.locator(".page-progress")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Previous project" }),
  ).toHaveAttribute("aria-disabled", "true");
});

test("the opening scene defers artwork until the work gallery is visible", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const requestFrame = window.requestAnimationFrame.bind(window);
    const waiting = [];
    window.requestAnimationFrame = (callback) => {
      if (!document.querySelector(".graphics canvas"))
        return requestFrame(callback);
      waiting.push(callback);
      return 0;
    };
    window.releaseFrames = () => {
      window.requestAnimationFrame = requestFrame;
      waiting.forEach(requestFrame);
    };
  });
  const artworkRequests = [];
  const isArtwork = (url) => new URL(url).pathname === "/project-art.jpg";
  page.on("request", (request) => {
    if (isArtwork(request.url())) artworkRequests.push(request);
  });
  await openExperience(page);
  const loader = page.locator(".stage-viewport .intro-loader");
  await expect(loader).toBeVisible();
  await expect(page.locator("#demand h1")).toBeVisible();
  await expect(page.locator("#project-4 .copy")).toHaveCSS(
    "visibility",
    "hidden",
  );
  await expect(page.locator("#services .copy")).toHaveCSS(
    "visibility",
    "hidden",
  );
  await expect(page.locator(".calculator")).toHaveCSS("opacity", "0");
  await expect(loader).not.toHaveClass(/intro-finished/);
  await page.waitForTimeout(800);
  await page.evaluate(() => window.releaseFrames());
  await expect(loader).toHaveClass(/intro-finished/);
  await expect(loader).toHaveCSS("--intro-delay", "0ms");
  await expect(loader).toBeHidden();
  expect(artworkRequests).toHaveLength(0);
  const cta = await page.locator(".mobile-cta").boundingBox();
  const cue = await page
    .getByRole("link", { name: "Scroll to explore" })
    .boundingBox();
  expect(cue.y - cta.y - cta.height).toBeGreaterThan(8);

  const artwork = page.waitForResponse((response) => isArtwork(response.url()));
  await page
    .locator("#project-4")
    .evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
  expect((await artwork).ok()).toBe(true);
  await expectAtChapter(page, "#project-4");
  expect(artworkRequests).toHaveLength(1);
});

test("the 3D stage sheds resolution under frame pressure and keeps the opening usable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const nextFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      nextFrame(() => {
        const deferUntil = performance.now() + 45;
        function release(time) {
          if (time >= deferUntil) callback(time);
          else nextFrame(release);
        }
        nextFrame(release);
      });
    window.restoreFrameRate = () => {
      window.requestAnimationFrame = nextFrame;
    };
  });
  await openExperience(page);
  const canvas = page.locator(".graphics canvas");
  await expect
    .poll(() => canvas.evaluate((el) => el.width / el.clientWidth))
    .toBeLessThan(0.7);
  const resumed = await canvas.evaluate(
    (el) =>
      new Promise((resolve) => {
        const gl = el.getContext("webgl2");
        const drawElements = gl.drawElements;
        const finish = (drew) => {
          clearTimeout(timeout);
          gl.drawElements = drawElements;
          resolve(drew);
        };
        const timeout = setTimeout(() => finish(false), 1200);
        gl.drawElements = function (...args) {
          finish(true);
          return drawElements.apply(this, args);
        };
        document.dispatchEvent(new Event("visibilitychange"));
      }),
  );
  expect(resumed).toBe(true);
  await page.evaluate(() => window.restoreFrameRate());
  await page.getByRole("link", { name: "Scroll to explore" }).tap();
  await expect(page.locator("#claim .copy")).toHaveCSS("opacity", "1");
  const bounds = await canvas.boundingBox();
  expect(bounds.width).toBe(await page.evaluate(() => innerWidth));
});

test("the mobile menu and touch carousel work across a reload", async ({
  page,
}) => {
  await openExperience(page, "#project-4");
  await expectAtChapter(page, "#project-4");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.tap();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".pointer-pulse")).toHaveCount(1);
  await expect(page.locator(".pointer-trail")).toHaveCount(0);
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  await expect(navigation).toBeVisible();
  const home = navigation.getByRole("link", { name: "Home", exact: true });
  const lastLink = navigation.getByRole("link").last();
  await expect(home).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(menu).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(lastLink).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(menu).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(home).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(home).toBeFocused();
  await expect(page.locator("main")).toHaveJSProperty("inert", true);
  await page.locator(".menu-backdrop").tap({ position: { x: 8, y: 200 } });
  await expect(menu).toBeFocused();
  await expect(page.locator("main")).toHaveJSProperty("inert", false);

  await menu.tap();
  await page.setViewportSize({ width: 820, height: 667 });
  await expect(menu).toBeHidden();
  await expect(page.locator(".menu")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("header > .brand")).toBeFocused();
  await expect(page.locator("main")).toHaveJSProperty("inert", false);
  await page.setViewportSize({ width: 375, height: 667 });
  await expectAtChapter(page, "#project-4");

  await page.getByRole("button", { name: "Next project" }).tap();
  await expectAtChapter(page, "#project-5");
  await expect(page).toHaveURL(/#project-5$/);
  await page.reload();
  await expect(page.locator(".graphics canvas")).toBeVisible();
  await expectAtChapter(page, "#project-5");

  await menu.tap();
  await navigation.getByRole("link", { name: "Work", exact: true }).tap();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expectAtChapter(page, "#project-1");
  await expect(page.locator("#proof")).toBeFocused();
});

test("quick gallery presses advance from the queued project", async ({
  page,
}) => {
  await openExperience(page, "#project-4");
  await expectAtChapter(page, "#project-4");
  const next = page.getByRole("button", { name: "Next project" });
  const previous = page.getByRole("button", { name: "Previous project" });

  // Dispatch both presses before the browser advances the scroll animation.
  const press = (button, times) =>
    button.evaluate((node, count) => {
      for (let index = 0; index < count; index++) node.click();
    }, times);

  await press(next, 2);
  await expect(page).toHaveURL(/#project-6$/);
  await expectAtChapter(page, "#project-6");
  await press(next, 2);
  await expectAtChapter(page, "#project-7");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await press(previous, 2);
  await page.setViewportSize({ width: 667, height: 375 });
  await expectAtChapter(page, "#project-5");

  await previous.tap();
  await page.setViewportSize({ width: 667, height: 440 });
  await expectAtChapter(page, "#project-4");
});

test("calculator and project links are usable with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/experience#calculator");
  await expect(page.locator(".graphics canvas")).toHaveCount(0);
  await expect(page.locator(".project")).toHaveCount(7);
  await expect(page.locator("#annual")).toHaveText("R135,000");

  const slider = page.locator("#value");
  await slider.press("ArrowRight");
  await expect(page.locator("#annual")).toHaveText("R148,500");
  await expect(page.locator("#monthly")).toContainText("R12,375");
});

test("portrait and landscape tablet layouts keep the full-width 3D stage", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.setViewportSize({ width: 820, height: 1180 });
  await openExperience(page, "#method");
  const columns = page.locator("#method .columns");
  const columnCount = () =>
    columns.evaluate(
      (element) =>
        getComputedStyle(element).gridTemplateColumns.split(" ").length,
    );
  await expect.poll(columnCount).toBe(1);
  await expect(page.locator(".graphics")).toHaveCSS("width", "820px");

  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.locator(".graphics")).toHaveCSS("width", "1024px");
  await expect.poll(columnCount).toBe(3);
  await expectAtChapter(page, "#method");
  await page
    .locator("#services")
    .evaluate((element) => element.scrollIntoView());
  await expectAtChapter(page, "#services");
  await page
    .locator("#cognexa")
    .evaluate((element) => element.scrollIntoView());
  await expectAtChapter(page, "#cognexa");
  expect(errors).toEqual([]);
});

test("rotating a phone preserves gallery progress and controls", async ({
  page,
}) => {
  await openExperience(page, "#project-5");
  await expectAtChapter(page, "#project-5");
  const project = page.locator("#project-5");
  const progress = () =>
    project.evaluate((element) => {
      const { top, height } = element.getBoundingClientRect();
      return -top / height;
    });
  await project.evaluate((element) => {
    const { top, height } = element.getBoundingClientRect();
    scrollTo({ top: scrollY + top + height / 4, behavior: "instant" });
  });
  await expect.poll(progress).toBeCloseTo(0.25, 2);
  await page.setViewportSize({ width: 375, height: 780 });
  await expect.poll(progress).toBeCloseTo(0.25, 2);
  await page.setViewportSize({ width: 667, height: 375 });
  await expect.poll(progress).toBeCloseTo(0.25, 2);
  await page.getByRole("button", { name: "Next project" }).tap();
  await expectAtChapter(page, "#project-6");
  await page.setViewportSize({ width: 375, height: 667 });
  await expectAtChapter(page, "#project-6");
});

test("project captions stay pinned and clear the header between gallery stops", async ({
  page,
}) => {
  for (const size of [
    { width: 667, height: 375 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    await openExperience(page, "#project-4");
    const outgoing = page.locator("#project-4 .copy");
    const incoming = page.locator("#project-5 .copy");
    const top = (await outgoing.boundingBox()).y;
    for (const progress of [0, 0.32, 0.68, 1, 0.68, 0.32, 0]) {
      await page.evaluate((progress) => {
        const start = document
          .querySelector("#project-4")
          .getBoundingClientRect().top;
        const end = document
          .querySelector("#project-5")
          .getBoundingClientRect().top;
        scrollTo({
          top: scrollY + start + (end - start) * progress,
          behavior: "instant",
        });
      }, progress);
      const caption = progress < 0.5 ? outgoing : incoming;
      await expect(caption).toHaveCSS("opacity", "1");
      await expect(caption).toHaveCSS("position", "fixed");
      expect((await caption.boundingBox()).y).toBeCloseTo(top, 0);
      await expect(
        page.getByRole("button", { name: "Next project" }),
      ).toBeVisible();
    }
  }
});

test("switching to 3D preserves reading position while the renderer loads", async ({
  page,
}) => {
  const renderer = "**/assets/scene-*.js";
  for (const target of ["#services", "#demand"]) {
    let release;
    const ready = new Promise((resolve) => {
      release = resolve;
    });
    const hold = async (route) => {
      await ready;
      await route.continue();
    };
    await page.route(renderer, hold);
    try {
      const cold = page.waitForRequest((request) =>
        /\/assets\/scene-/.test(request.url()),
      );
      await page.goto(`/experience?handoff=${target.slice(1)}#project-1`, {
        waitUntil: "domcontentloaded",
      });
      await cold;
      await expectAtChapter(page, "#project-1");
      await page
        .locator(target)
        .evaluate((section) => section.scrollIntoView());
      await expectAtChapter(page, target);

      release();
      await expect(page.locator(".graphics canvas")).toBeVisible();
      await expectAtChapter(page, target);
      if (target === "#services")
        await expect(page.locator("#services .copy")).toHaveCSS("opacity", "1");
    } finally {
      release();
      await page.unroute(renderer, hold);
    }
  }
});

test("changing motion preference keeps the selected project in view", async ({
  page,
}) => {
  await openExperience(page, "#project-5");
  await expectAtChapter(page, "#project-5");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".graphics canvas")).toHaveCount(0);
  await expectAtChapter(page, "#project-5");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(".graphics canvas")).toBeVisible();
  await expectAtChapter(page, "#project-5");
});

test("a reload preserves the reading position across render modes", async ({
  page,
}) => {
  await openExperience(page, "#project-1");
  const project = page.locator("#project-5");
  const progress = () =>
    project.evaluate((element) => {
      const { top, height } = element.getBoundingClientRect();
      return -top / height;
    });
  await project.evaluate((element) => {
    const { top, height } = element.getBoundingClientRect();
    scrollTo({ top: scrollY + top + height * 0.25, behavior: "instant" });
  });
  await expect.poll(progress).toBeCloseTo(0.25, 2);

  const renderer = "**/assets/scene-*.js";
  await page.route(renderer, (route) => route.abort());
  await page.reload();
  await expect(page.locator(".graphics canvas")).toHaveCount(0);
  await expect.poll(progress).toBeCloseTo(0.25, 2);
  await expect(
    project.getByRole("link", { name: "Vital Socks" }),
  ).toBeVisible();

  await page.unroute(renderer);
  await page.reload();
  await expect(page.locator(".graphics canvas")).toBeVisible();
  await expect.poll(progress).toBeCloseTo(0.25, 2);
});

test("the unnamed progress line follows the full page in reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/experience");
  const bar = page.locator(".page-progress");
  await expect(bar).toBeVisible();
  await expect(bar).toHaveText("");
  const position = () =>
    bar.evaluate((element) =>
      Number(element.style.getPropertyValue("--page-progress")),
    );
  await expect.poll(position).toBe(0);
  const footer = page.locator("footer");
  await footer.evaluate(() =>
    scrollTo({
      top: document.scrollingElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await expect.poll(position).toBe(1);
  await footer.getByRole("link", { name: "Terms" }).click();
  await expect(page).toHaveURL(/\/experience$/);
  await expect.poll(position).toBe(1);
  await page
    .locator("#founders")
    .evaluate((element) => element.scrollIntoView());
  await expect.poll(position).toBeLessThan(1);
});

test("Method stays pinned whenever its content fits on a short phone", async ({
  page,
}) => {
  await openExperience(page, "#method");
  const method = page.locator(".method");
  await expect(method).toHaveCSS("position", "fixed");
  await page.locator("#method").evaluate((section) => {
    scrollTo({
      top: scrollY + section.getBoundingClientRect().top + innerHeight / 4,
      behavior: "instant",
    });
  });
  await expect(method).toHaveCSS("opacity", "1");

  await page.setViewportSize({ width: 375, height: 600 });
  await expect(method).toHaveCSS("position", "sticky");
  await expect(method).toHaveJSProperty("inert", false);

  await page.setViewportSize({ width: 375, height: 667 });
  await expect(method).toHaveCSS("position", "fixed");
  const bounds = await method.boundingBox();
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(667);

  const note = method.locator(":scope > p");
  const text = await note.textContent();
  await note.evaluate((element, value) => {
    element.textContent = value;
  }, text.repeat(12));
  await expect(method).toHaveCSS("position", "sticky");
  await note.evaluate((element, value) => {
    element.textContent = value;
  }, text);
  await expect(method).toHaveCSS("position", "fixed");
});

test("the short calculator stays fixed and the outro replays after leaving", async ({
  page,
}) => {
  await openExperience(page, "#calculator");
  const form = page.locator(".calculator");
  await expect(form).toHaveCSS("position", "fixed");
  await expect(form).toHaveCSS("opacity", "1");
  expect((await form.boundingBox()).height).toBeLessThan(590);
  const outro = page.locator(".outro");
  const seek = (visibility) =>
    outro.evaluate((node, visible) => {
      scrollTo({
        top: scrollY + node.getBoundingClientRect().top - innerHeight + visible,
        behavior: "instant",
      });
    }, visibility);
  await seek(120);
  await expect(outro).not.toHaveClass(/outro-visible/);
  await seek(360);
  await expect(outro).toHaveClass(/outro-visible/);
  await seek(120);
  await expect(outro).toHaveClass(/outro-visible/);
  await seek(-10);
  await expect(outro).not.toHaveClass(/outro-visible/);
  await seek(360);
  await expect(outro).toHaveClass(/outro-visible/);
});
