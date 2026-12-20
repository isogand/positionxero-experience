export function progressWithin(position, start, end) {
  return Math.max(0, Math.min(1, (position - start) / (end - start)));
}

export function chapterProgress(stops, scroll) {
  const next = stops.findIndex((stop) => stop > scroll);
  if (next < 0) return Math.max(0, stops.length - 1);
  if (next === 0) return 0;
  const previous = stops[next - 1];
  return next - 1 + (scroll - previous) / (stops[next] - previous);
}

export function galleryMotion(work) {
  const stop = Math.floor(work);
  const fraction = work - stop;
  return stop + fraction * fraction * (3 - 2 * fraction);
}

export function revenue(value, leads, rate) {
  const customers = (leads * rate) / 100;
  const monthly = value * customers;
  return { customers, monthly, annual: monthly * 12 };
}

export function nearestStop(stops, position) {
  if (position < stops[0] || position > stops.at(-1)) return undefined;
  return stops.reduce(
    (nearest, stop) =>
      Math.abs(stop - position) < Math.abs(nearest - position) ? stop : nearest,
    stops[0],
  );
}

export function timelineAt(g, y, h) {
  const lightBeat = (start, next, lead) => ({
    enter: progressWithin(y, start - h * lead, start),
    presence: 1 - progressWithin(y, next - h * 0.72, next - h * 0.22),
  });
  const intro = progressWithin(y, g.claim - h, g.proof[0] - h);
  const opening = y < g.claim - h;
  const fade = (start, rise, hold, fall) =>
    progressWithin(intro, start, start + rise) *
    (1 - progressWithin(intro, hold, hold + fall));
  const chapters = [
    ["demand", 0],
    ["proof", g.proof[0]],
    ["position", g.lightIn],
    ["calculator", g.calculator],
    ["method", g.method],
    ["services", g.lightOut],
  ];
  return {
    chapter: chapters.findLast(([, start]) => y >= start)?.[0] ?? "demand",
    chapterSteps: Object.fromEntries(
      chapters.map(([key, start], index) => [
        key,
        Math.floor(
          progressWithin(y, start, chapters[index + 1]?.[1] ?? g.cognexaIn) * 2,
        ),
      ]),
    ),
    opening,
    light: y >= g.lightIn - h * 0.35 && y < g.lightOut + h * 0.55,
    beats: {
      hero: 1 - progressWithin(intro, 0, 0.05),
      claim: fade(0, 0.08, 0.34, 0.1),
      stakes: fade(0.52, 0.08, 0.86, 0.14),
    },
    reveals: {
      position: lightBeat(g.position, g.calculator, 0.78),
      calculator: {
        enter: progressWithin(y, g.calculator - h, g.calculator - h * 0.375),
        presence: 1 - progressWithin(y, g.method - h, g.method - h * 0.5),
      },
      method: lightBeat(g.method, g.methodExit, 0.54),
      cognexa: {
        enter: progressWithin(y, g.cognexa - h * 0.55, g.cognexa),
      },
    },
    frame: {
      hero: Number(opening),
      demand: intro,
      turn: Number(!opening && y < g.lightIn - h),
      work: chapterProgress(g.proof, y),
      workIn: progressWithin(y, g.proof[0] - h, g.proof[0]),
      workOut: progressWithin(y, g.proofExit - h, g.lightIn - h),
      paper: progressWithin(y, g.lightIn - h * 0.42, g.lightIn + h * 0.48),
      method: progressWithin(y, g.method - h * 0.4, g.methodExit),
      dive: progressWithin(y, g.lightOut - h, g.web - h * 0.42),
      service: chapterProgress(g.services, y),
      cognexa: progressWithin(y, g.cognexaIn - h * 0.3, g.cognexa),
    },
  };
}
