import { test, expect } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { BakeLoaf } from "./collection/bakeLoaf";
function config(seed: number, speed: number, count = 4) {
  return parse({
    ...catalog.find((t) => t.id === "popcorn")!.defaults,
    bake_loaf: true,
    seed,
    count,
    speed,
    duration: 7,
  });
}
test.each([
  [1, 0.3],
  [4, 1],
  [12, 4],
  [32, 1],
])("bakes and browns %i cuts before steaming", (count, speed) => {
  const c = config(152, speed, count);
  const w = new World(c),
    s = w.system as BakeLoaf;
  expect(s).toBeInstanceOf(BakeLoaf);
  expect(s.cuts).toBe(Math.min(12, count));
  const small = s.height;
  expect(s.heat).toBe(0);
  w.advance(3);
  expect(s.height).toBeGreaterThan(small);
  expect(s.crust).toBeGreaterThan(0);
  expect(s.crust).toBeLessThan(1);
  expect(s.doneAt).toBeNull();
  w.advance(6.55);
  expect(s.doneAt).not.toBeNull();
  expect(s.heat).toBe(1);
  expect(w.result?.label).toBe("DONE");
  expect(preflight(c).warnings).toEqual([]);
});
test("temperature cycles replay and higher heat shortens baking", () => {
  const bake = (seed: number, speed: number) => {
    const w = new World(config(seed, speed));
    w.advance(7);
    return w.system as BakeLoaf;
  };
  expect(bake(1, 1).coil).toBe(bake(1, 1).coil);
  expect(bake(1, 1).coil).not.toBe(bake(2, 1).coil);
  expect(bake(1, 2).doneAt!).toBeLessThan(bake(1, 0.5).doneAt!);
});
