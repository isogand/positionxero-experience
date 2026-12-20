import {
  chapterProgress,
  timelineAt,
  nearestStop,
  progressWithin,
  revenue,
} from "./progress.js";
import { mountPointerEffects } from "./pointer-effects.js";
import { mountOutro } from "./outro.js";

const header = document.querySelector(".header");
const menu = header.querySelector(".menu");
const backdrop = header.querySelector(".menu-backdrop");
const navigation = document.getElementById(menu.getAttribute("aria-controls"));
const menuItems = [menu, ...navigation.querySelectorAll("a[href]")];
const menuBackground = document.querySelectorAll(
  "body > :is(.skip, main, footer)",
);
const menuIsOpen = () => menu.getAttribute("aria-expanded") === "true";

function setMenu(open) {
  if (open === menuIsOpen()) return;
  menu.setAttribute("aria-expanded", String(open));
  backdrop.hidden = !open;
  for (const element of menuBackground) element.inert = open;
  document.body.classList.toggle("menu-open", open);
  if (open) {
    navigation.scrollTop = 0;
    menuItems[1].focus({ preventScroll: true });
  }
}

const closeMenu = () => setMenu(false);
function dismissMenu() {
  closeMenu();
  menu.focus({ preventScroll: true });
}

backdrop.addEventListener("click", dismissMenu);
menu.addEventListener("click", () => {
  if (menuIsOpen()) dismissMenu();
  else setMenu(true);
});
matchMedia("(max-width: 768px)").addEventListener("change", () => {
  if (!menuIsOpen()) return;
  closeMenu();
  if (
    !navigation.contains(document.activeElement) ||
    !document.activeElement.getClientRects().length
  ) {
    header.querySelector(".brand").focus({ preventScroll: true });
  }
});
for (const link of header.querySelectorAll("a")) {
  link.addEventListener("click", (event) => {
    if (event.defaultPrevented || !menuIsOpen()) return;
    closeMenu();
    const href = link.getAttribute("href");
    const target =
      href.startsWith("#") && document.getElementById(href.slice(1));
    if (target) {
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  });
}
document.addEventListener(
  "click",
  (event) => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link) return;
    cancelSnap();
    if (link.getAttribute("href") === "#") event.preventDefault();
  },
  { capture: true },
);
document.addEventListener("keydown", (event) => {
  if (!menuIsOpen()) return;
  if (event.key === "Escape") {
    event.preventDefault();
    dismissMenu();
  }
  if (event.key === "Tab") {
    event.preventDefault();
    const current = Math.max(0, menuItems.indexOf(document.activeElement));
    const step = event.shiftKey ? -1 : 1;
    menuItems[(current + step + menuItems.length) % menuItems.length].focus();
  }
});
menu.hidden = false;

const form = document.querySelector("#revenue");
const money = new Intl.NumberFormat("en-ZA", {
  maximumFractionDigits: 0,
  useGrouping: "always",
});
const number = new Intl.NumberFormat("en-ZA", { maximumFractionDigits: 2 });
const rand = (value) =>
  `R${money.format(Math.round(value)).replace(/[\s\u00a0]/g, ",")}`;
function calculate() {
  const fields = ["value", "leads", "rate"].map((name) =>
    form.elements.namedItem(name),
  );
  const [value, leads, rate] = fields.map((input) => input.valueAsNumber);
  const { customers, monthly, annual } = revenue(value, leads, rate);
  for (const [index, label] of [
    rand(value),
    String(leads),
    `${rate}%`,
  ].entries()) {
    const input = fields[index];
    document.querySelector(`#${input.id}-label`).value = label;
    const min = Number(input.min);
    const max = Number(input.max);
    input.style.setProperty(
      "--range-fill",
      `${((input.valueAsNumber - min) / (max - min)) * 100}%`,
    );
  }
  document.querySelector("#annual").textContent = rand(annual);
  document.querySelector("#monthly").textContent =
    `${rand(monthly)}/mo · ${number.format(customers)} new customers/mo`;
}
form.addEventListener("input", calculate);
form.addEventListener("submit", (event) => event.preventDefault());
calculate();

const loader = document.querySelector(".intro-loader");
const updateOutro = mountOutro(document.querySelector(".outro"));

function intro() {
  let duration = 3000;
  try {
    if (sessionStorage.getItem("position-intro")) duration = 1200;
    sessionStorage.setItem("position-intro", "1");
  } catch {}
  if (duration === 1200) {
    scene.reveal(duration);
    return;
  }
  loader.classList.remove("intro-finished");
  loader.hidden = false;
  scene.reveal(duration, 760, (delay) => {
    loader.style.setProperty("--intro-delay", `${delay}ms`);
    loader.classList.add("intro-finished");
  });
}
loader.addEventListener("animationend", (event) => {
  if (event.animationName === "intro-exit") loader.hidden = true;
});

const scrollKey = "position-experience-scroll";
let savedScroll;
try {
  if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
    const previous = JSON.parse(sessionStorage.getItem(scrollKey));
    if (previous?.hash === location.hash) savedScroll = previous;
    if (savedScroll?.position || savedScroll?.immersive)
      history.scrollRestoration = "manual";
  }
} catch {}
const preference = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(pointer: fine)");
const viewport = document.querySelector(".experience");
const graphics = viewport.querySelector(".graphics");
const rail = viewport.querySelector(".rail");
const pageProgress = document.querySelector(".page-progress");
const progressSections = [
  ...document.querySelectorAll(
    "#claim, #proof, #calculator, #method, #services, #cognexa, #founders, .outro",
  ),
];
const progressTicks = progressSections.map(() =>
  pageProgress.appendChild(document.createElement("i")),
);
let documentTravel = 0;
const gallery = viewport.querySelector(".gallery-controls");
const galleryButtons = [...gallery.querySelectorAll("button")];
const anchors = [...rail.querySelectorAll("a")];
const sections = [...viewport.querySelectorAll("[data-scene]")];
let scene;
let pending = false;
const places = new Map(
  [...viewport.querySelectorAll("[data-scene],[data-runway]")].map(
    (element) => [element.dataset.runway ?? element.dataset.scene, element],
  ),
);
places.delete("proof");
const proofPanels = sections.filter(
  (element) => element.dataset.scene === "proof",
);
const servicePanels = ["web", "search", "cognexa"].map((key) =>
  places.get(key),
);
const serviceCaptions = servicePanels.slice(0, 2);
const revealLayers = Object.fromEntries(
  ["position", "calculator", "method", "cognexa"].map((key) => [
    key,
    places.get(key).firstElementChild,
  ]),
);
const pinnableLayers = Object.entries(revealLayers).filter(
  ([key]) => key !== "cognexa",
);
const cue = viewport.querySelector(".scroll-cue");
cue.addEventListener("click", (event) => {
  if (
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  const target = places.get("claim");
  if (location.hash !== cue.hash) history.pushState(null, "", cue.hash);
  if (event.detail === 0) target.focus({ preventScroll: true });
  if (!scene || preference.matches) {
    target.scrollIntoView({ behavior: "instant" });
    return;
  }
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  animateScroll(
    Math.max(0, target.getBoundingClientRect().top + scrollY - margin),
  );
});
const beatLayers = {
  hero: places.get("hero"),
  claim: places.get("claim").querySelector(".copy"),
  stakes: places.get("stakes").querySelector(".copy"),
};
let geometry;
let updateScheduled = false;
let snapTimer = 0;
let snapStops = [];
let snapInputUntil = 0;
let touchStartY;
let navigationFrame = 0;
let pendingProject;
let lastWheel = -Infinity;
let wheelTarget;
let generation = 0;
let firstMount = true;
let readingLayout;
let readingScroll;
let reachedReadingContent = false;

const readingSections = [
  ...document.querySelectorAll(
    ".chapter,.runway,.ledger section,.outro,footer",
  ),
];
const measuredSections = new Set([
  ...readingSections,
  ...progressSections,
  viewport,
]);

function measureSection(section, y) {
  const { top, height } = section.getBoundingClientRect();
  return { top: y + top, height };
}

function measureReadingLayout(elements = readingSections) {
  const y = scrollY;
  return {
    width: innerWidth,
    height: innerHeight,
    sections: new Map(
      Array.from(elements, (section) => [section, measureSection(section, y)]),
    ),
  };
}
function readingPosition(layout = measureReadingLayout(), y = scrollY) {
  for (const section of readingSections) {
    const { top, height } = layout.sections.get(section);
    const offset = top - y;
    if (offset + height < 6 || !height) continue;
    if (Math.abs(offset) < 6) return { section, progress: 0, inset: 0 };
    return {
      section,
      progress: Math.min(1, Math.max(0, -offset / height)),
      inset: Math.min(layout.height * 0.18, Math.max(0, offset)),
    };
  }
}
function restoreReadingPosition({ section, progress, inset }, layout) {
  const target = section.offsetHeight
    ? section
    : readingSections
        .slice(readingSections.indexOf(section) + 1)
        .find((element) => element.offsetHeight);
  if (!target) return;
  const box = layout?.sections.get(target) ?? measureSection(target, scrollY);
  const offset = target === section ? box.height * progress - inset : 0;
  cancelSnap();
  window.scrollTo({ top: box.top + offset, behavior: "instant" });
}

function currentReadingPosition() {
  return pendingProject === undefined
    ? readingPosition()
    : { section: proofPanels[pendingProject], progress: 0, inset: 0 };
}

window.addEventListener("pagehide", () => {
  try {
    const current = currentReadingPosition();
    if (!current) return;
    const { section, progress, inset } = current;
    sessionStorage.setItem(
      scrollKey,
      JSON.stringify({
        hash: location.hash,
        position: {
          section: readingSections.indexOf(section),
          progress,
          inset,
        },
      }),
    );
  } catch {}
});

function currentFragment() {
  return document.getElementById(location.hash.slice(1));
}

function restoreInitialPosition(position) {
  if (!firstMount && !position) return false;
  firstMount = false;
  const previous = savedScroll?.hash === location.hash ? savedScroll : null;
  savedScroll = null;
  if (position) {
    restoreReadingPosition(position);
    history.scrollRestoration = "auto";
    return position.section !== places.get("hero") || position.progress > 0;
  }

  const saved = previous?.position;
  const section = Number.isInteger(saved?.section)
    ? readingSections[saved.section]
    : null;
  if (
    section &&
    Number.isFinite(saved.progress) &&
    Number.isFinite(saved.inset)
  ) {
    // Let native fragment scrolling and the first layout paint finish.
    const hash = location.hash;
    const version = generation;
    const restore = async () => {
      await document.fonts.ready;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (hash === location.hash && version === generation)
            restoreReadingPosition({ ...saved, section });
          history.scrollRestoration = "auto";
        }),
      );
    };
    if (document.readyState === "complete") restore();
    else window.addEventListener("load", restore, { once: true });
    return section !== places.get("hero") || saved.progress > 0;
  }
  if (scene && previous?.immersive && Number.isFinite(previous.y)) {
    window.scrollTo({ top: previous.y, behavior: "instant" });
  } else if (scene) {
    currentFragment()?.scrollIntoView({ behavior: "instant" });
  }
  history.scrollRestoration = "auto";
  return false;
}

function readingPositionBeforeMount(keepChapter) {
  if (keepChapter) return readingPosition();
  if (
    savedScroll?.hash === location.hash ||
    (scrollY < 6 && !reachedReadingContent)
  )
    return null;
  const fragment = currentFragment();
  if (fragment) {
    const margin = parseFloat(getComputedStyle(fragment).scrollMarginTop) || 0;
    if (Math.abs(fragment.getBoundingClientRect().top - margin) < 6)
      return null;
  }
  return readingPosition();
}

const viewportChanged = () =>
  readingLayout &&
  (readingLayout.width !== innerWidth || readingLayout.height !== innerHeight);

function measure() {
  if (scene) {
    for (const [key, layer] of pinnableLayers) {
      const clearance = key === "calculator" ? 84 : innerHeight * 0.15 + 24;
      layer.classList.toggle(
        "is-pinned-light",
        layer.offsetHeight <= innerHeight - clearance,
      );
    }
  }
  const layout = measureReadingLayout(measuredSections);
  // WebKit can truncate a fractional scroll destination to the preceding pixel.
  const top = (element) => Math.floor(layout.sections.get(element).top);
  if (scene) {
    if (viewportChanged()) restoreViewportPosition(layout);
    readingLayout = layout;
    readingScroll = scrollY;
    const { top: start, height } = layout.sections.get(viewport);
    geometry = {
      ...Object.fromEntries(
        [...places].map(([key, element]) => [key, top(element)]),
      ),
      proof: proofPanels.map(top),
      services: servicePanels.map(top),
      end: start + height,
    };
  }
  const root = document.scrollingElement;
  documentTravel = root.scrollHeight - root.clientHeight;
  const stops = new Set([0, documentTravel]);
  const addStop = (position) =>
    stops.add(Math.max(0, Math.min(documentTravel, Math.floor(position))));
  for (const section of readingSections) {
    const { top: start, height } = layout.sections.get(section);
    if (!height || section.matches(".runway")) continue;
    const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    const sectionStop = Math.max(0, start - margin);
    addStop(sectionStop);

    const readsInFlow =
      !scene ||
      !section.matches(".chapter") ||
      (section.matches(".light") &&
        !section.firstElementChild.classList.contains("is-pinned-light"));
    if (readsInFlow) {
      const span = Math.min(documentTravel, start + height) - sectionStop;
      const steps = Math.ceil(span / Math.max(1, layout.height * 0.9));
      for (let step = 1; step < steps; step++) {
        addStop(sectionStop + (span * step) / steps);
      }
    }
  }
  snapStops = [...stops].sort((a, b) => a - b);
  pageProgress.hidden = documentTravel <= 0;
  for (const [index, section] of progressSections.entries()) {
    const position = top(section);
    progressTicks[index].hidden = position <= 0 || position >= documentTravel;
    progressTicks[index].style.left =
      `${progressWithin(position, 0, documentTravel) * 100}%`;
  }
  update();
}

function restoreViewportPosition(layout) {
  const lastY =
    Math.abs(scrollY - readingScroll) < readingLayout.height * 0.75
      ? scrollY
      : readingScroll;
  const destination = pendingProject;
  const position =
    destination === undefined
      ? readingPosition(readingLayout, lastY)
      : currentReadingPosition();
  clearNavigation();
  cancelSnap();
  lastWheel = -Infinity;
  if (!position) return;

  const previous = readingLayout.sections.get(position.section);
  const next = layout.sections.get(position.section);
  if (
    destination !== undefined ||
    Math.abs(previous.top - next.top) >= 1 ||
    Math.abs(previous.height - next.height) >= 1
  ) {
    restoreReadingPosition(position, layout);
  }
}
function updatePageProgress() {
  if (!pageProgress.hidden)
    pageProgress.style.setProperty(
      "--page-progress",
      progressWithin(scrollY, 0, documentTravel),
    );
}
function update() {
  updateScheduled = false;
  if (viewportChanged()) {
    measure();
    return;
  }
  updatePageProgress();
  updateOutro();
  if (!scene || !geometry) return;
  const y = scrollY;
  const g = geometry;
  const h = innerHeight;
  const { chapter, chapterSteps, opening, light, frame, beats, reveals } =
    timelineAt(g, y, h);
  if (!opening) loader.hidden = true;
  const past = g.end - y < h * 0.75;
  viewport.classList.toggle("is-light", light && !past);
  header.classList.toggle("is-light", light && !past);
  header.classList.toggle(
    "is-service-transition",
    frame.dive > 0.02 && frame.dive < 0.94 && !past,
  );
  if (past && header.contains(document.activeElement))
    document.activeElement.blur();
  const hideHeader =
    past ||
    (reveals.cognexa.enter > 0.62 &&
      !header.contains(document.activeElement) &&
      !menuIsOpen());
  header.classList.toggle("is-past", hideHeader);
  if (past) closeMenu();
  rail.classList.toggle("is-light", light);
  rail.hidden = past || opening || y >= g.cognexa;
  for (const anchor of anchors) {
    const key = anchor.dataset.chapter ?? anchor.hash.slice(1);
    anchor.dataset.steps = chapterSteps[key];
    if (key === chapter) anchor.setAttribute("aria-current", "location");
    else anchor.removeAttribute("aria-current");
  }
  for (const [beat, opacity] of Object.entries(beats)) {
    const layer = beatLayers[beat];
    layer.style.setProperty("--beat-opacity", opacity);
    layer.inert = opacity < 0.015;
  }
  gallery.hidden = past || chapter !== "proof" || y >= g.proofExit;
  const activeProject = Math.round(frame.work);
  for (const [index, panel] of proofPanels.entries()) {
    const active = !gallery.hidden && index === activeProject;
    panel.toggleAttribute("data-current", active);
    panel.inert = !active;
  }
  if (gallery.hidden && pendingProject !== undefined) clearNavigation();
  if (!gallery.hidden) updateGalleryButtons(pendingProject ?? activeProject);
  const activeService = Math.round(frame.service);
  for (const [index, panel] of serviceCaptions.entries()) {
    const active = !past && frame.dive >= 0.99 && index === activeService;
    panel.toggleAttribute("data-current", active);
    panel.inert = !active;
  }
  for (const [key, { enter, presence }] of Object.entries(reveals)) {
    const layer = revealLayers[key];
    const pinned = layer.classList.contains("is-pinned-light");
    layer.style.setProperty("--reveal", enter);
    if (pinned) layer.style.setProperty("--presence", enter * presence);
    layer.inert =
      key === "cognexa"
        ? enter < 0.035
        : pinned && Math.min(enter, presence) < 0.035;
  }
  scene.setProgress(frame);
}
let swipe;
let consumedSwipe = false;
let lastPick = -Infinity;
const interactive = (event) =>
  event.target.closest(
    "a,button,input,label,form,select,textarea,[contenteditable]",
  );
mountPointerEffects(
  viewport,
  (event) =>
    !gallery.hidden && viewport.contains(event.target) && !interactive(event),
);

function updateGalleryButtons(index) {
  galleryButtons[0].setAttribute("aria-disabled", String(index === 0));
  galleryButtons[1].setAttribute(
    "aria-disabled",
    String(index === proofPanels.length - 1),
  );
}

const projectAtScroll = () =>
  Math.round(chapterProgress(geometry.proof, scrollY));

function clearNavigation() {
  pendingProject = undefined;
  cancelAnimationFrame(navigationFrame);
}

function selectProject(index) {
  const target = geometry?.proof[index];
  if (target === undefined || gallery.hidden || index === pendingProject)
    return;
  scene.pulseProject(index);
  pendingProject = index;
  updateGalleryButtons(index);
  history.replaceState(history.state, "", `#${proofPanels[index].id}`);

  animateScroll(target);
}

function animateScroll(target) {
  cancelSnap();
  lastWheel = -Infinity;
  cancelAnimationFrame(navigationFrame);
  let start;
  let origin;
  let progress = 0;
  let lastPosition;
  const advance = (now) => {
    if (viewportChanged()) {
      measure();
      return;
    }
    if (lastPosition !== undefined && Math.abs(scrollY - lastPosition) > 3) {
      const interruptedProject = pendingProject !== undefined;
      clearNavigation();
      if (interruptedProject) updateGalleryButtons(projectAtScroll());
      return;
    }
    start ??= now;
    origin ??= scrollY;
    progress = Math.min(
      progress + 0.5,
      progressWithin(now, start, start + 440),
    );
    const eased = 1 - (1 - progress) ** 3;
    scrollTo({ top: origin + (target - origin) * eased, behavior: "instant" });
    lastPosition = scrollY;
    if (progress < 1) navigationFrame = requestAnimationFrame(advance);
    else clearNavigation();
  };
  navigationFrame = requestAnimationFrame(advance);
}

function stepProject(step) {
  selectProject((pendingProject ?? projectAtScroll()) + step);
}
gallery.addEventListener("click", (event) => {
  const button = event.target.closest("[data-project-step]");
  if (
    gallery.hidden ||
    !button ||
    button.getAttribute("aria-disabled") === "true"
  )
    return;
  stepProject(Number(button.dataset.projectStep));
});
function clearDrag() {
  swipe = undefined;
  scene?.setDrag(0);
  viewport.classList.remove("is-dragging-project");
}
viewport.addEventListener("pointerdown", (event) => {
  consumedSwipe = false;
  clearDrag();
  if (!event.isPrimary || !scene || gallery.hidden || interactive(event))
    return;
  const mouse = event.pointerType === "mouse" && event.button === 0;
  if (event.pointerType !== "touch" && !mouse) return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, mouse };
});
viewport.addEventListener("pointercancel", clearDrag);
viewport.addEventListener("lostpointercapture", clearDrag);
viewport.addEventListener("pointerup", (event) => {
  if (swipe?.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  clearDrag();
  if (
    !scene ||
    gallery.hidden ||
    Math.abs(dx) < 45 ||
    Math.abs(dx) < Math.abs(dy) * 1.5
  )
    return;
  consumedSwipe = true;
  stepProject(dx < 0 ? 1 : -1);
});
viewport.addEventListener(
  "pointermove",
  (event) => {
    if (swipe?.id === event.pointerId && scene && !gallery.hidden) {
      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;
      if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) clearNavigation();
      if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (swipe.mouse && !viewport.hasPointerCapture(event.pointerId))
          viewport.setPointerCapture(event.pointerId);
        viewport.classList.add("is-dragging-project");
        scene.setDrag(Math.max(-0.24, Math.min(0.24, -dx / innerWidth)));
      }
      return;
    }
    if (
      event.pointerType !== "mouse" ||
      !scene ||
      gallery.hidden ||
      interactive(event)
    ) {
      viewport.classList.remove("is-over-project");
      return;
    }
    if (event.timeStamp - lastPick < 32) return;
    lastPick = event.timeStamp;
    viewport.classList.toggle(
      "is-over-project",
      scene.projectAt(event.clientX, event.clientY) >= 0,
    );
  },
  { passive: true },
);
viewport.addEventListener("pointerleave", () => {
  viewport.classList.remove("is-over-project");
});
viewport.addEventListener("click", (event) => {
  if (!scene || gallery.hidden || interactive(event) || consumedSwipe) return;
  const index = scene.projectAt(event.clientX, event.clientY);
  if (index >= 0) selectProject(index);
});
function cancelSnap() {
  clearTimeout(snapTimer);
  snapInputUntil = 0;
}

function armSnap() {
  clearTimeout(snapTimer);
  snapInputUntil = performance.now() + 500;
}

function settleScroll() {
  if (touchStartY !== undefined || performance.now() > snapInputUntil) return;
  armSnap();
  snapTimer = setTimeout(() => {
    cancelSnap();
    const y = scrollY;
    const stop = nearestStop(snapStops, y);
    if (stop !== undefined && Math.abs(stop - y) > 1) {
      lastWheel = -Infinity;
      scrollTo({
        top: stop,
        behavior: preference.matches ? "instant" : "smooth",
      });
    }
  }, 250);
}
function onScroll() {
  if (!scene && scrollY >= 6) reachedReadingContent = true;
  viewport.classList.remove("is-over-project");
  if (readingLayout && !viewportChanged()) readingScroll = scrollY;
  if (!updateScheduled) {
    updateScheduled = true;
    requestAnimationFrame(update);
  }
  settleScroll();
}
function disable() {
  const position = scene ? currentReadingPosition() : null;
  clearNavigation();
  clearDrag();
  viewport.classList.remove("is-over-project");
  viewport.classList.remove("is-light");
  generation++;
  pending = false;
  loader.hidden = true;
  scene?.dispose();
  scene = undefined;
  readingLayout = undefined;
  document.body.classList.remove("is-immersive");
  header.classList.remove("is-light", "is-past", "is-service-transition");
  rail.hidden = true;
  gallery.hidden = true;
  for (const panel of [...proofPanels, ...serviceCaptions]) {
    panel.removeAttribute("data-current");
    panel.inert = false;
  }
  for (const layer of Object.values(revealLayers)) {
    layer.style.removeProperty("--reveal");
    layer.style.removeProperty("--presence");
    layer.classList.remove("is-pinned-light");
    layer.inert = false;
  }
  for (const layer of Object.values(beatLayers)) {
    layer.style.removeProperty("--beat-opacity");
    layer.inert = false;
  }
  cancelSnap();
  if (position) restoreReadingPosition(position);
  else restoreInitialPosition();
}
async function enable(keepChapter = false) {
  if (scene || pending || preference.matches) return;
  const version = ++generation;
  pending = true;
  try {
    const { mountScene } = await import("./scene.js");
    if (version !== generation) return;
    const position = readingPositionBeforeMount(keepChapter);
    document.body.classList.add("is-immersive");
    scene = mountScene(graphics);
    const restoringBelowHero = restoreInitialPosition(position);
    measure();
    if (!restoringBelowHero && scrollY < 50) intro();
  } catch {
    if (version === generation) disable();
  } finally {
    if (version === generation) pending = false;
  }
}
function scrollsDemandCopy(event) {
  const copy = event.target.closest?.(".demand .copy");
  if (!copy) return false;
  const remaining =
    event.deltaY < 0
      ? copy.scrollTop
      : copy.scrollHeight - copy.clientHeight - copy.scrollTop;
  return remaining > 1 && getComputedStyle(copy).overflowY === "auto";
}

window.addEventListener(
  "wheel",
  (event) => {
    clearNavigation();
    const now = performance.now();
    const ignore =
      event.ctrlKey ||
      event.shiftKey ||
      event.target.closest?.(
        "input, select, textarea, .menu-backdrop, .menu-open .header nav",
      );
    const easeWheel =
      !ignore &&
      scene &&
      geometry &&
      finePointer.matches &&
      event.cancelable &&
      Math.abs(event.deltaY) > Math.abs(event.deltaX) &&
      scrollY < geometry.methodExit;
    const scrollsCopy = !ignore && scrollsDemandCopy(event);
    if (
      !ignore &&
      !scrollsCopy &&
      Math.abs(event.deltaY) > Math.abs(event.deltaX)
    )
      armSnap();
    else cancelSnap();
    if (easeWheel && !scrollsCopy) {
      event.preventDefault();
      const scale =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      const start = now - lastWheel < 180 ? (wheelTarget ?? scrollY) : scrollY;
      wheelTarget = Math.max(
        0,
        Math.min(documentTravel, start + event.deltaY * scale),
      );
      scrollTo({ top: wheelTarget, behavior: "smooth" });
    } else wheelTarget = undefined;
    lastWheel = ignore || scrollsCopy ? -Infinity : now;
    settleScroll();
  },
  { passive: false },
);
const scrollKeys = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);
window.addEventListener("keydown", (event) => {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    !scrollKeys.has(event.key) ||
    event.target.closest?.("input, select, textarea, button, [contenteditable]")
  )
    return;
  clearNavigation();
  armSnap();
  settleScroll();
});
window.addEventListener(
  "touchstart",
  (event) => {
    cancelSnap();
    touchStartY =
      event.touches.length === 1 &&
      !menuIsOpen() &&
      !event.target.closest?.("input, select, textarea")
        ? scrollY
        : undefined;
  },
  { passive: true },
);
function finishTouch(event) {
  if (event.touches.length || touchStartY === undefined) return;
  const scrolled = Math.abs(scrollY - touchStartY) > 1;
  touchStartY = undefined;
  if (scrolled && pendingProject === undefined) {
    armSnap();
    settleScroll();
  }
}
window.addEventListener("touchend", finishTouch, { passive: true });
window.addEventListener("touchcancel", finishTouch, { passive: true });
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("hashchange", () => {
  clearNavigation();
  cancelSnap();
});
const layoutObserver = new ResizeObserver(measure);
layoutObserver.observe(viewport);
layoutObserver.observe(document.body);
for (const [, layer] of pinnableLayers) layoutObserver.observe(layer);
window.addEventListener("resize", measure, { passive: true });
preference.addEventListener("change", () =>
  preference.matches ? disable() : enable(true),
);
graphics.addEventListener("sceneunavailable", disable);
if (preference.matches) restoreInitialPosition();
else requestAnimationFrame(() => requestAnimationFrame(() => enable()));
