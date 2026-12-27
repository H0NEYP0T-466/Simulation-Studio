import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import { MidnightSpark } from "./collection/midnightSpark";

function clock(count = 60, rounds = 10, seed = 42) {
  const w = new World(
    parse({
      ...catalog.find((t) => t.id === "tower_lights")!.defaults,
      light_scene: "Midnight",
      count,
      rounds,
      seed,
      radius: 12,
      duration: 10,
      goal: "Finish",
    }),
  );
  return { w, s: w.system as MidnightSpark };
}

test("A133 gold spark circles clockwise, lights every tick, then keeps moving", () => {
  const { w, s } = clock();
  expect(s).toBeInstanceOf(MidnightSpark);
  expect(s.lit).toBe(0);
  expect(s.label).toBe("10");
  expect(s.spark.x).toBeCloseTo(0);
  expect(s.spark.y).toBeLessThan(0);
  w.advance(2.25);
  expect(s.spark.x).toBeGreaterThan(0);
  expect(s.spark.y).toBeCloseTo(0);
  expect(s.lit).toBe(15);
  expect(s.remaining).toBe(8);
  w.advance(8.95);
  expect(s.label).toBe("1");
  expect(w.result).toBeUndefined();
  w.advance(9);
  expect(s.lit).toBe(60);
  expect(s.label).toBe("00:00");
  expect(w.result).toMatchObject({ success: true, at: 9 });
  w.advance(10);
  expect(s.lit).toBe(60);
  expect(s.spark.x).toBeGreaterThan(0);
  expect(w.score).toBe(10);
});
test.each([
  [48, 7],
  [60, 10],
  [72, 12],
])("A133 lights %i ticks over %i countdown beats", (count, rounds) => {
  const { w, s } = clock(count, rounds);
  let last = 0;
  for (let i = 1; i <= 100; i++) {
    w.advance(i / 10);
    expect(s.lit).toBeGreaterThanOrEqual(last);
    last = s.lit;
  }
  expect(s.lit).toBe(count);
  expect(w.score).toBe(rounds);
  expect(w.result?.success).toBe(true);
});
test("confetti and stars replay from the seed", () => {
  const { s } = clock();
  expect(s.stars).toEqual(clock().s.stars);
  expect(s.confetti).toEqual(clock().s.confetti);
  expect(s.confetti).not.toEqual(clock(60, 10, 43).s.confetti);
});

test.each([
  ["midnight_spark", "Midnight"],
  ["neon_sign", "Neon"],
])("legacy %s imports into Light Sequences", (template, mode) => {
  const c = parse({ schema_version: "1.0", template });
  expect(c.template).toBe("tower_lights");
  expect(c.light_scene).toBe(mode);
  expect(catalog.some((t) => t.id === template)).toBe(false);
});
