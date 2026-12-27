import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { PinwheelPulse } from "./collection/pinwheelPulse";

function config(seed = 125, count = 39, arms = 3) {
  const defaults = catalog.find((t) => t.id === "spiral")!.defaults;
  return parse({
    ...defaults,
    pinwheel: true,
    count,
    arms,
    radius: 9,
    speed: 1,
    seed,
    duration: 9,
  });
}
test("three spokes of thirteen beads form two triangular alignments and return", () => {
  const w = new World(config());
  expect(w.system).toBeInstanceOf(PinwheelPulse);
  const start = w.bodies.map((b) => [b.x, b.y]);
  const turn = (i: number, j: number) => {
    const a = w.bodies[i],
      b = w.bodies[j];
    return Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y);
  };
  expect(turn(0, 1)).toBeCloseTo((2 * Math.PI) / 3);
  expect(turn(0, 3)).toBeCloseTo(0);
  w.advance(1.5);
  expect(turn(0, 3)).toBeCloseTo(Math.PI / 3);
  w.advance(3);
  expect(turn(0, 3)).toBeCloseTo((2 * Math.PI) / 3);
  w.advance(6);
  expect(turn(0, 3)).toBeCloseTo((-2 * Math.PI) / 3);
  w.advance(9);
  for (const b of w.bodies) {
    expect(b.x).toBeCloseTo(start[b.id][0]);
    expect(b.y).toBeCloseTo(start[b.id][1]);
  }
  expect(w.result?.success).toBe(true);
});
test("uneven populations keep their radii and pass preflight", () => {
  const c = config(13, 61, 4);
  const w = new World(c);
  const radii = w.bodies.map((b) => Math.hypot(b.x, b.y));
  w.advance(2.5);
  for (const b of w.bodies)
    expect(Math.hypot(b.x, b.y)).toBeCloseTo(radii[b.id]);
  expect(preflight(c).warnings).toEqual([]);
  expect(new World(parse({ ...c, pinwheel: false })).system).not.toBeInstanceOf(
    PinwheelPulse,
  );
});
