import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import { lengthFor } from "./mechanics";

function fan(seed = 118, falling_fan = true) {
  const defaults = catalog.find((t) => t.id === "pendulum")!.defaults;
  return new World(
    parse({
      ...defaults,
      seed,
      falling_fan,
      count: 17,
      radius: 12,
      duration: 8,
      spread: 0.92,
      speed: 1.5,
    }),
  );
}

test("17 strings open from vertical and reunite at the end", () => {
  const w = fan();
  const initial = w.bodies.map((b) => [b.x, b.y]);
  expect(w.bodies.every((b) => b.x === 0)).toBe(true);
  expect(new Set(w.bodies.map((b) => b.y)).size).toBe(17);
  w.advance(3.7);
  const xs = w.bodies.map((b) => b.x);
  expect(Math.max(...xs)).toBeGreaterThan(100);
  expect(Math.min(...xs)).toBeLessThan(-100);
  for (const b of w.bodies)
    expect(Math.hypot(b.x, b.y + 255)).toBeCloseTo(lengthFor(w, b.id));
  w.advance(7);
  expect(w.result).toBeUndefined();
  w.advance(8);
  expect(w.bodies.map((b) => [b.x, b.y])).toEqual(initial);
  expect(w.result).toMatchObject({
    success: true,
    label: "17 WEIGHTS ALIGNED",
  });
});

test("seed controls fan spread while classic pendulums still start off center", () => {
  const sample = (seed: number) => {
    const w = fan(seed);
    w.advance(0.4);
    return w.bodies.map((b) => b.x);
  };
  expect(sample(118)).toEqual(sample(118));
  expect(sample(118)).not.toEqual(sample(119));
  expect(fan(118, false).bodies.every((b) => b.x > 0)).toBe(true);
});
