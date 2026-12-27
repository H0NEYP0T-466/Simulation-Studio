import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { DriftingSeed } from "./collection/driftingSeed";
function config(seed: number, spread = 0.8, speed = 1) {
  return parse({
    ...catalog.find((t) => t.id === "boot_garden")!.defaults,
    drifting_seed: true,
    spread,
    speed,
    duration: 7,
    seed,
  });
}
test.each([
  [12, 0.2, 0.3],
  [146, 0.8, 1],
  [371, 1, 4],
])("seed %i takes flight before germination", (seed, spread, speed) => {
  const c = config(seed, spread, speed),
    w = new World(c),
    s = w.system as DriftingSeed;
  expect(s).toBeInstanceOf(DriftingSeed);
  w.advance(2);
  expect(w.bodies[0].y).toBeLessThan(-100);
  expect(s.growth).toBe(0);
  w.advance(6);
  const b = w.bodies[0];
  expect(s.landed).toBe(true);
  expect(b.y).toBeCloseTo(s.hill(b.x));
  expect(b.x).toBeCloseTo(s.destination);
  w.advance(7);
  expect(s.growth).toBe(1);
  expect(w.result?.label).toBe("SPROUTED");
  expect(preflight(c).warnings).toEqual([]);
});
test("wind is seeded and spread moves the landing", () => {
  const path = (seed: number, spread: number) => {
    const w = new World(config(seed, spread));
    w.advance(7);
    return w.bodies[0].x;
  };
  expect(path(12, 0.8)).toBe(path(12, 0.8));
  expect(path(12, 0.8)).not.toBe(path(13, 0.8));
  expect(path(12, 1)).toBeGreaterThan(path(12, 0.4));
});
