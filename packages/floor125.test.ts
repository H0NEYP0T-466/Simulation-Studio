import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { BreathingFloor } from "./collection/breathingFloor";
const defaults = catalog.find((t) => t.id === "parallel")!.defaults;
function floor(seed = 42, rounds = 2, rows = 10) {
  const w = new World({
    ...defaults,
    breathing_floor: true,
    rows,
    rounds,
    variation: "Dynamic",
    duration: 8,
    goal: "Finish",
    seed,
  });
  return { w, s: w.system as BreathingFloor };
}
test("A125 the center rises while the edges dip, then the sheet returns", () => {
  const { w, s } = floor();
  expect(s).toBeInstanceOf(BreathingFloor);
  expect(s.columns).toBe(16);
  const center = s.point(0, 0);
  expect(center.y).toBeLessThan(s.point(1, 0).y);
  w.advance(s.playTime / 4);
  expect(s.point(0, 0).y).toBeGreaterThan(s.point(1, 0).y);
  w.advance(s.playTime / 2);
  expect(s.point(0, 0).y).toBeCloseTo(center.y);
  expect(w.result).toBeUndefined();
  w.advance(8);
  expect(w.score).toBe(2);
  expect(w.result?.success).toBe(true);
  expect(w.result!.at).toBeLessThan(7.65);
});
test("seeded sheet geometry repeats without changing the original café wall", () => {
  expect(floor(42).s.point(0.5, 0.3)).toEqual(floor(42).s.point(0.5, 0.3));
  expect(floor(42).s.point(0.5, 0.3)).not.toEqual(floor(43).s.point(0.5, 0.3));
  expect(defaults.breathing_floor).toBe(false);
  expect(new World(defaults).system).not.toBeInstanceOf(BreathingFloor);
});
test.each([4, 8, 12])("all %i rows meet again after a full cycle", (rows) => {
  const { w, s } = floor(123, 1, rows);
  const before = Array.from({ length: rows + 1 }, (_, i) =>
    s.point(0.23, (2 * i) / rows - 1),
  );
  w.advance(8);
  before.forEach((p, i) => {
    const end = s.point(0.23, (2 * i) / rows - 1);
    expect(end.x).toBeCloseTo(p.x, 8);
    expect(end.y).toBeCloseTo(p.y, 8);
  });
});
