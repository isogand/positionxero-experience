export function mountPointerEffects(viewport, isGallerySurface) {
  const motion = matchMedia(
    "(prefers-reduced-motion: no-preference) and (forced-colors: none)",
  );
  const hover = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const action = "a[href], button:not(:disabled):not([aria-disabled='true'])";
  let trail, pulse, animation, press, frame, fade;
  const columns = [];
  let columnIndex = 0;
  let previous;

  function effect(className) {
    const node = document.createElement("span");
    node.className = className;
    node.setAttribute("aria-hidden", "true");
    return document.body.appendChild(node);
  }

  function hideTrail() {
    cancelAnimationFrame(frame);
    clearTimeout(fade);
    frame = 0;
    trail?.classList.remove("is-visible");
  }

  function reset() {
    hideTrail();
    previous = undefined;
    for (const column of columns) column.getAnimations()[0]?.cancel();
    animation?.cancel();
    press = undefined;
  }

  window.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.isPrimary || event.button !== 0 || !motion.matches) return;
      if (event.pointerType !== "mouse") reset();
      press = event;
    },
    { passive: true },
  );

  window.addEventListener(
    "pointermove",
    (event) => {
      const { clientX, clientY, target, pointerId } = event;
      if (
        press?.pointerId === pointerId &&
        Math.hypot(clientX - press.clientX, clientY - press.clientY) > 10
      )
        press = undefined;
      if (!motion.matches || !hover.matches || event.pointerType !== "mouse")
        return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        trail ??= effect("pointer-trail");
        trail.style.translate = `${clientX}px ${clientY}px`;
        trail.dataset.shape = target.closest(action)
          ? "action"
          : viewport.contains(target) &&
              viewport.matches(".is-over-project, .is-dragging-project")
            ? "gallery"
            : "default";
        trail.classList.add("is-visible");
        if (viewport.contains(target)) {
          if (
            previous &&
            Math.hypot(clientX - previous.x, clientY - previous.y) >= 16
          ) {
            const column = (columns[columnIndex] ??= effect("pointer-bits"));
            columnIndex = (columnIndex + 1) % 16;
            column.getAnimations()[0]?.cancel();
            const length = 4 + Math.floor(Math.random() * 6);
            column.textContent = Array.from({ length }, () =>
              Math.random() < 0.5 ? "0" : "1",
            ).join("\n");
            column.style.translate = `${previous.x + Math.round((Math.random() - 0.5) * 19)}px ${previous.y}px`;
            column.classList.toggle(
              "is-light",
              viewport.classList.contains("is-light"),
            );
            column.classList.toggle("is-warm", Math.random() < 0.16);
            column.animate(
              [
                { transform: "translateY(-9px)", opacity: 0.76 },
                { transform: "translateY(14px)", opacity: 0 },
              ],
              { duration: 650 + Math.random() * 600, easing: "ease-out" },
            );
            previous = undefined;
          }
          previous ??= { x: clientX, y: clientY };
        } else previous = undefined;
        clearTimeout(fade);
        fade = setTimeout(hideTrail, 240);
      });
    },
    { passive: true },
  );

  document.addEventListener(
    "click",
    (event) => {
      const start = press;
      press = undefined;
      if (
        !motion.matches ||
        !start ||
        !event.detail ||
        Math.hypot(
          event.clientX - start.clientX,
          event.clientY - start.clientY,
        ) > 10 ||
        event.target.closest(
          "input, select, textarea, label, [contenteditable], [aria-disabled='true']",
        ) ||
        isGallerySurface(event) ||
        !getSelection()?.isCollapsed
      )
        return;
      pulse ??= effect("pointer-pulse");
      pulse.style.translate = `${event.clientX}px ${event.clientY}px`;
      animation?.cancel();
      animation = pulse.animate(
        [
          { scale: 0.38, opacity: 0.95 },
          { scale: 1.35, opacity: 0 },
        ],
        { duration: 300, easing: "cubic-bezier(.15,.65,.3,1)" },
      );
    },
    { passive: true },
  );

  window.addEventListener("pointercancel", reset);
  window.addEventListener("pointerout", (event) => {
    if (event.pointerType === "mouse" && !event.relatedTarget) reset();
  });
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", reset);
  motion.addEventListener("change", reset);
  hover.addEventListener("change", reset);
}
