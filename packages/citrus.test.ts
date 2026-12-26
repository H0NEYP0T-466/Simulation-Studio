import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { Citrus } from "./collection/citrus";

function citrus(seed: number, rounds = 5, speed = 1) {
  const w = new World({
    ...catalog.find((t) => t.id === "citrus")!.defaults,
    template: "citrus",
    seed,
    rounds,
    speed,
    goal: "Finish",
    duration: 12,
    count: 1,
    variation: "Dynamic",
  });
  return { w, s: w.system as Citrus };
}

test.each([2, 5, 7])(
  "A115-4/5/7 settles all %i turns before the final hold",
  (rounds) => {
    const { w, s } = citrus(42, rounds);
    expect(s.point(0).y).toBeLessThan(-180);
    w.advance(6);
    expect(w.score).toBe(Math.floor((rounds * 0.5) / 0.89));
    expect(w.result).toBeUndefined();
    w.advance(12);
    expect(w.result?.success).toBe(true);
    expect(w.score).toBe(rounds);
    for (let i = 0; i <= 200; i++)
      expect(s.point(i / 200).y).toBeGreaterThan(200);
  },
);

test("ribbon geometry is repeatable and responds to seed and speed", () => {
  const tip = (seed: number, speed = 1) => {
    const { w, s } = citrus(seed, 5, speed);
    w.advance(4);
    return s.point(0);
  };
  expect(tip(41)).toEqual(tip(41));
  expect(tip(41).x).not.toBe(tip(42).x);
  expect(tip(41, 2).y).toBeGreaterThan(tip(41).y);
});
