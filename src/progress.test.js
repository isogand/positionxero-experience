import test from "node:test";
import assert from "node:assert/strict";
import {
  chapterProgress,
  galleryMotion,
  nearestStop,
  progressWithin,
  revenue,
  timelineAt,
} from "./progress.js";

test("gallery motion dwells near measured stops without changing the midpoint", () => {
  const samples = [3, 3.25, 3.5, 3.75, 4];
  const expected = [3, 3.15625, 3.5, 3.84375, 4];
  assert.deepEqual(samples.map(galleryMotion), expected);
  assert.deepEqual(samples.reverse().map(galleryMotion), expected.reverse());
});

test("maps measured scroll stops in both directions and clamps the edges", () => {
  const stops = [0, 700, 1600, 2300];
  assert.deepEqual(
    [0, 350, 700, 1150, 1600, 2300, 3000, 1150, -40].map((y) =>
      chapterProgress(stops, y),
    ),
    [0, 0.5, 1, 1.5, 2, 3, 3, 1.5, 0],
  );
});
test("calculator reproduces default revenue and increments the customer value", () => {
  assert.deepEqual(revenue(2500, 30, 15), {
    customers: 4.5,
    monthly: 11250,
    annual: 135000,
  });
  assert.deepEqual(revenue(2750, 30, 15), {
    customers: 4.5,
    monthly: 12375,
    annual: 148500,
  });
  assert.deepEqual(revenue(20000, 100, 50), {
    customers: 50,
    monthly: 1000000,
    annual: 12000000,
  });
});

test("a transition owns only its scroll range and reverses without retained state", () => {
  const samples = [9100, 9140, 9540, 9940, 10100, 9540, 9140];
  assert.deepEqual(
    samples.map((y) => progressWithin(y, 9140, 9940)),
    [0, 0, 0.5, 1, 1, 0.5, 0],
  );
});

test("wheel snapping stays within the proof runway", () => {
  const stops = [2980, 3700, 4420, 5140, 5860, 6580, 7300];
  assert.deepEqual(
    [2979, 2980, 3450, 5000, 7301].map((y) => nearestStop(stops, y)),
    [undefined, 2980, 3700, 5140, undefined],
  );
});
test("the same timeline drives navigation and render phases on touch and desktop", () => {
  const g = {
    claim: 900,
    proof: [2980, 3700, 4420, 5140, 5860, 6580, 7300],
    proofExit: 8020,
    lightIn: 9140,
    position: 9940,
    calculator: 11620,
    method: 13700,
    methodExit: 15140,
    lightOut: 16340,
    web: 17140,
    cognexaIn: 19540,
    cognexa: 20740,
    services: [17140, 18340, 20740],
  };
  assert.equal(timelineAt(g, 99, 800).opening, true);
  assert.equal(timelineAt(g, 100, 800).frame.turn, 1);
  assert.equal(timelineAt(g, 100, 800).frame.hero, 0);
  assert.equal(timelineAt(g, g.proof[0] - 800, 800).frame.demand, 1);
  assert.equal(timelineAt(g, g.proofExit - 400, 800).frame.workOut > 0, true);
  for (const key of ["position", "calculator", "method"])
    assert.equal(timelineAt(g, g[key], 800).reveals[key].enter, 1);
  assert.deepEqual(timelineAt(g, 0, 800).beats, {
    hero: 1,
    claim: 0,
    stakes: 0,
  });
  assert.deepEqual(timelineAt(g, 460, 800).beats, {
    hero: 0,
    claim: 1,
    stakes: 0,
  });
  assert.deepEqual(timelineAt(g, 1580, 800).beats, {
    hero: 0,
    claim: 0,
    stakes: 1,
  });
  assert.equal(timelineAt(g, 5140, 800).frame.work, 3);
  assert.equal(timelineAt(g, 5140, 800).chapter, "proof");
  assert.equal(timelineAt(g, g.proof[0], 800).chapterSteps.proof, 0);
  assert.equal(
    timelineAt(g, (g.proof[0] + g.lightIn) / 2, 800).chapterSteps.proof,
    1,
  );
  assert.equal(timelineAt(g, g.lightIn, 800).chapterSteps.proof, 2);
  assert.equal(timelineAt(g, 11620, 800).frame.paper, 1);
  assert.equal(timelineAt(g, 11620, 800).chapter, "calculator");
  assert.equal(timelineAt(g, 17140, 800).frame.dive, 1);
  assert.equal(timelineAt(g, 17140, 800).chapter, "services");
  assert.equal(timelineAt(g, g.cognexa - 800, 800).reveals.cognexa.enter, 0);
  assert.equal(timelineAt(g, g.cognexa, 800).reveals.cognexa.enter, 1);
  assert.equal(timelineAt(g, g.cognexa, 800).frame.cognexa, 1);
  assert.equal(timelineAt(g, 10300, 800).reveals.position.enter, 1);
  assert.equal(timelineAt(g, 11620, 800).reveals.position.presence, 0);
  assert.equal(timelineAt(g, 14500, 800).reveals.method.presence, 1);
  assert.equal(timelineAt(g, 5140, 800).frame.dive, 0);
});
