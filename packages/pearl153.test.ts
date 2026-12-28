import { expect, test } from "vitest";
import { catalog, World, parse, preflight } from "./core";
import { Strands } from "./collection/strands";
const scene = (count: number, seed: number) =>
  parse({
    ...catalog.find((t) => t.id === "strands")!.defaults,
    slow_pearl: true,
    count,
    seed,
    radius: 15,
    speed: 1.4,
    spread: 1,
    duration: 8,
    trails: true,
  });
test.each([10, 16, 24])(
  "gold crosses slowest across %i pearl tracks",
  (count) => {
    const c = scene(count, 153),
      w = new World(c),
      s = w.system as Strands;
    expect(s.rails).toBe(count);
    expect(new Set(s.balls.map((b) => b.y)).size).toBe(count);
    expect(s.balls.every((b) => b.x === 0)).toBe(true);
    w.advance(0.01);
    for (let i = 1; i < count; i++)
      expect(s.balls[i].x).toBeGreaterThan(s.balls[i - 1].x);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    for (const b of s.balls) {
      expect(b.x).toBeCloseTo(0);
      expect(b.lane).toBe(s.base + b.id);
    }
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("seed changes timing reproducibly", () => {
  const sample = (seed: number) =>
    (new World(scene(16, seed)).system as Strands).base;
  expect(sample(1)).toBe(sample(1));
  expect(sample(1)).not.toBe(sample(2));
});
