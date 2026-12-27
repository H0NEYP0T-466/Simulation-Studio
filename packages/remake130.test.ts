import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { RailWave } from "./collection/railWave";
import { Racers } from "./collection/racers";

const defaults = catalog.find((t) => t.id === "alignment")!.defaults;
const diamond = (seed: number) =>
  parse({
    ...defaults,
    seed,
    alignment_mode: "Diamond wave",
    count: 21,
    radius: 14,
    rounds: 6,
    trails: true,
    duration: 8,
  });
const racers = (seed: number) =>
  parse({
    ...defaults,
    seed,
    alignment_mode: "Racers",
    count: 2,
    rounds: 3,
    duration: 7,
  });

test("diamond rails taper symmetrically as the 21 beads gain successive half cycles", () => {
  const w = new World(diamond(129));
  expect(w.system).toBeInstanceOf(RailWave);
  const s = w.system as RailWave;
  expect(s.extents[0]).toBeCloseTo(s.extents[20]);
  expect(s.extents[10]).toBeGreaterThan(4 * s.extents[0]);
  s.rates.forEach((r, i) =>
    expect((r * s.lockTime) / Math.PI).toBeCloseTo(6 + i),
  );
  expect(s.balls.every((b) => b.x === 0)).toBe(true);
  w.advance(0.45);
  expect(s.balls[0].x).toBeGreaterThan(0);
  expect(s.balls[20].x).toBeLessThan(0);
  w.advance(8);
  expect(s.balls.every((b) => b.x === 0)).toBe(true);
  expect(w.result?.label).toBe("21 ALIGNED");
});

test("the pink car crosses alone between joint finishes", () => {
  const w = new World(racers(130));
  const s = w.system as Racers;
  expect(s).toBeInstanceOf(Racers);
  let joint = 0,
    solo = 0;
  const [cyan, pink] = w.bodies;
  for (let i = 1; i <= 7 * 24; i++) {
    const old = s.label;
    const before = pink.x;
    w.advance(i / 24);
    if (s.label === "PERFECT") {
      if (old !== s.label) joint++;
      expect(cyan.x === 0 && pink.x === 0).toBe(true);
    } else if (before * pink.x < 0) solo++;
  }
  expect(joint).toBe(6);
  expect(solo).toBe(7);
  expect(s.label).toBe("PAUSE");
  expect(w.result?.label).toBe("PERFECT");
});
test.each([13, 42, 129, 130])(
  "both modes pass preflight for seed %i",
  (seed) => {
    for (const c of [diamond(seed), racers(seed)])
      expect(preflight(c).warnings).toEqual([]);
  },
);
