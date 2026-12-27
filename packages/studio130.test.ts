import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { UntieKnot } from "./collection/untieKnot";
import { VinylWeather } from "./collection/vinylWeather";
const scene = (id: string, settings: Record<string, number> = {}) =>
  parse({
    ...catalog.find((t) => t.id === id)!.defaults,
    duration: 7,
    goal: "Finish",
    variation: "Dynamic",
    ...settings,
  });

test.each([48, 144])("A129 draws %i beads into an ordered line", (count) => {
  const w = new World(scene("untie_knot", { count }));
  const s = w.system as UntieKnot;
  expect(s).toBeInstanceOf(UntieKnot);
  expect(w.bodies[0].x).toBeCloseTo(w.bodies.at(-1)!.x);
  expect(w.bodies[0].y).toBeCloseTo(w.bodies.at(-1)!.y);
  expect(Math.min(...s.depth)).toBeLessThan(-0.95);
  expect(Math.max(...s.depth)).toBeGreaterThan(0.95);
  w.advance(3.5);
  expect(w.bodies[0].x).toBeLessThan(w.bodies.at(-1)!.x);
  expect(w.result).toBeUndefined();
  w.advance(7);
  for (const b of w.bodies) {
    expect(b.y).toBeCloseTo(0);
    expect(b.x).toBeCloseTo(-325 + (650 * b.id) / (count - 1));
  }
  expect(w.result?.success).toBe(true);
});
test("A129 varies the opening tilt without changing the destination", () => {
  const pose = (seed: number) =>
    new World(scene("untie_knot", { seed })).bodies[0].x;
  expect(pose(42)).toEqual(pose(42));
  expect(pose(43)).not.toBe(pose(42));
});
test("A130 keeps the record and rain moving between two separate lightning flashes", () => {
  const w = new World(scene("vinyl_weather"));
  const s = w.system as VinylWeather;
  expect(s).toBeInstanceOf(VinylWeather);
  expect(s.strikes).toBe(0);
  expect(w.bodies.every((b) => b.vy > 0 && b.vx < 0)).toBe(true);
  w.advance(3.5);
  expect(s.strikes).toBe(1);
  expect(s.flash).toBeGreaterThan(0);
  const angle = s.angle;
  w.advance(4.8);
  expect(s.flash).toBe(0);
  expect(s.angle).toBeGreaterThan(angle);
  expect(w.result).toBeUndefined();
  w.advance(6);
  expect(s.strikes).toBe(2);
  expect(s.flash).toBeGreaterThan(0);
  w.advance(7);
  expect(s.flash).toBe(0);
  expect(w.score).toBe(2);
  expect(w.result?.success).toBe(true);
});
test.each([1, 2, 5])(
  "A130 seeded rain and %i flashes pass preflight",
  (rounds) => {
    const c = scene("vinyl_weather", { rounds });
    const w = new World(c);
    expect(w.bodies).toEqual(new World(c).bodies);
    expect(w.bodies).not.toEqual(new World({ ...c, seed: c.seed + 1 }).bodies);
    expect(preflight(c).warnings).toEqual([]);
  },
);
