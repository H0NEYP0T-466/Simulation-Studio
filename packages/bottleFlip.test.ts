import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { BottleFlip } from "./collection/bottleFlip";

function flip(seed: number, gravity = 540, speed = 1, rounds = 1) {
  const w = new World({
    ...catalog.find((t) => t.id === "bottle_flip")!.defaults,
    template: "bottle_flip",
    seed,
    gravity,
    speed,
    rounds,
    duration: 8,
    count: 1,
    goal: "Finish",
    variation: "Dynamic",
  });

  return { w, s: w.system as BottleFlip };
}
test.each([0, 42, 121, 234, 998])(
  "A116-4/5/7 rocks on the platform until upright for seed %i",
  (seed) => {
    for (const gravity of [0, 120, 540, 700]) {
      const { w, s } = flip(seed, gravity, 0.3);
      while (w.time < 8) {
        w.step();
        if (s.landedAt >= 0)
          expect(
            Math.abs(
              w.bodies[0].y +
                114 * Math.cos(s.angle) +
                51 * Math.abs(Math.sin(s.angle)) -
                258,
            ),
          ).toBeLessThan(0.001);
      }
      expect(s.impacts).toBeGreaterThan(1);
      expect(s.angle).toBe(0);
      expect(w.result?.success).toBe(true);
      expect(w.result!.at).toBeLessThan(7.65);
    }
  },
);
test("seed, spin count and gravity affect the trajectory independently", () => {
  const pose = (seed: number, gravity = 540, rounds = 1) => {
    const { w, s } = flip(seed, gravity, 1, rounds);
    w.advance(s.flight / 2);
    return [w.bodies[0].x, w.bodies[0].y, s.angle];
  };
  expect(pose(1)).toEqual(pose(1));
  expect(pose(2)[0]).not.toBe(pose(1)[0]);
  expect(pose(1, 700)[1]).toBeGreaterThan(pose(1)[1]);
  expect(pose(1, 540, 2)[2] - pose(1)[2]).toBeCloseTo(Math.PI, 2);
});
test("first contact preserves horizontal position", () => {
  const { w, s } = flip(42);
  w.advance(s.flight - 1 / 240);
  const x = w.bodies[0].x;
  w.step();
  expect(s.landedAt).toBeGreaterThan(0);
  expect(Math.abs(w.bodies[0].x - x)).toBeLessThan(0.5);
});
