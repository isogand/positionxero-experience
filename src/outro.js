import { drawLettering } from "./lettering.js";
import { progressWithin } from "./progress.js";

const randTimeZones = [
  "Africa/Johannesburg",
  "Africa/Maseru",
  "Africa/Mbabane",
  "Africa/Windhoek",
];

export function mountOutro(root) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (
    timeZone?.includes("/") &&
    !timeZone.startsWith("Etc/") &&
    !randTimeZones.includes(timeZone)
  ) {
    root.querySelector("[data-outro-price]").textContent = "US$49.90";
  }

  const word = root.querySelector(".outro-word");
  const mark = word.querySelector(".mark");
  const letters = word.querySelector(".outro-letters");
  const canvas = letters.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  let frame = 0;
  let started = 0;
  function paint(time) {
    const elapsed = time - started;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawLettering(ctx, (ctx, path, index) => {
      const delay = index * 210;
      const outline = progressWithin(elapsed, 2100 + delay, 2780 + delay);
      const fill = progressWithin(elapsed, 3000 + delay, 4020 + delay);
      ctx.globalAlpha = outline * (1 - fill);
      ctx.stroke(path);
      ctx.globalAlpha = fill;
      ctx.fill(path, "evenodd");
    });
    if (elapsed < 4440) frame = requestAnimationFrame(paint);
  }

  ctx.strokeStyle = ctx.fillStyle = "#f2f5f7";
  ctx.lineWidth = 2.5;
  function reset() {
    started = 0;
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    root.classList.remove("outro-visible");
  }

  function update() {
    if (!motion.matches) return;
    const { top, bottom } = root.getBoundingClientRect();
    const visible = Math.min(innerHeight, bottom) - Math.max(0, top);
    if (visible <= 0 && started) {
      reset();
    } else if (!started && visible >= Math.min(300, innerHeight / 2)) {
      started = performance.now();
      root.classList.add("outro-visible");
      frame = requestAnimationFrame(paint);
    }
  }

  function measure() {
    root.classList.toggle("outro-ready", motion.matches);
    letters.classList.toggle("is-drawn", motion.matches);
    if (!motion.matches) {
      reset();
      return;
    }
    const start =
      innerWidth > 768
        ? innerWidth * 0.94 - mark.offsetWidth
        : innerWidth * 0.5;
    word.style.setProperty("--outro-travel", `${start - word.offsetLeft}px`);
    update();
  }
  window.addEventListener("resize", measure);
  motion.addEventListener("change", measure);
  measure();
  return update;
}
