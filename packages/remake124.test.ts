import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { PlusArena } from "./collection/pluses";
import { FigureEight } from "./collection/figureEight";

const defaults = (id: string) => catalog.find((t) => t.id === id)!.defaults;
const eight = (seed: number) =>
  parse({
    ...defaults("alignment"),
    alignment_mode: "Figure eight",
    count: 1,
    rounds: 3,
    radius: 12,
    seed,
    duration: 7,
  });
const plus = (seed: number) =>
  parse({
    ...defaults("plus_arena"),
    wave_targets: true,
    count: 302,
    arms: 3,
    speed: 1.4,
    radius: 12,
    seed,
  });

test("the marble crosses the green center twice per figure eight then continues", () => {
  const w = new World(eight(123));
  expect(w.system).toBeInstanceOf(FigureEight);
  const b = w.bodies[0];
  let entries = 0;
  for (let i = 0; i < 7 * 240; i++) {
    const old = w.system!.label;
    w.step();
    if (w.system!.label === "PERFECT") {
      if (old !== "PERFECT") entries++;
      expect(Math.hypot(b.x, b.y) + 24).toBeLessThanOrEqual(42);
    }
  }
  expect(entries).toBe(6);
  expect(w.result?.success).toBe(true);
  expect(w.system!.label).toBe("PAUSE");
});

test("the three pluses stay in their columns and oscillate out of phase", () => {
  const w = new World(plus(124));
  const s = w.system as PlusArena;
  expect(s.active).toBe(3);
  expect(s.targets.map((p) => p.x)).toEqual([-149, 0, 149]);
  expect(s.targets[0].y).toBeLessThan(-140);
  expect(s.targets[2].y).toBeGreaterThan(140);
  w.advance(Math.PI / (2.7 * w.c.speed));
  expect(s.targets.map((p) => p.x)).toEqual([-149, 0, 149]);
  expect(s.targets[0].y).toBeGreaterThan(140);
  expect(s.targets[2].y).toBeLessThan(-140);
  w.advance(w.c.duration);
  expect(w.score).toBe(299);
  expect(w.result?.label).toBe("NO ROOM LEFT");
});

test.each([13, 42, 123, 124])(
  "remake motion passes preflight at seed %i",
  (seed) => {
    for (const scene of [eight(seed), plus(seed)]) {
      const run = preflight(scene);
      expect(run.warnings).toEqual([]);
      expect(run.result?.success).toBe(true);
    }
  },
  15000,
);
