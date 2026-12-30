import { test, expect } from "vitest";
import { World, parse, catalog } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review";
const defaults = catalog.find((t) => t.id === "field_rotor")!.defaults;
function setup(i: number) {
  const row = ledger.find((r) => r.files.includes("A" + i + "-1"))!;
  const c = parse({
    ...defaults,
    ...row.settings,
    ...row.presentation,
    seed: i - 301 + 40,
    duration: 6,
  });
  const w = new World(c);
  return { w, c, m: w.system as Machine };
}
test.each(Array.from({ length: 25 }, (_, i) => 301 + i))(
  "A%i earns a burst from live contacts",
  (i) => {
    const { w, c, m } = setup(i);
    expect(m.rig).toBeDefined();
    expect(m.active).toBe(c.starters);
    w.advance(c.duration);
    expect(
      m.chamber?.burstAt,
      i + " active=" + m.active + " coverage=" + m.chamber?.coverage,
    ).toBeTruthy();
    expect(m.active).toBe(c.count);
    expect(w.score).toBe(c.count - c.starters);
  },
);
test("speed filter admits fast traffic but splits a slow entrant", () => {
  const { c, m } = setup(313);
  const b = m.balls[0],
    beam = m.bars[0];
  Object.assign(b, {
    x: beam.x + 2,
    y: 0,
    vx: c.split_speed + 1,
    vy: 0,
    ready: 0,
  });
  m.strike(b, beam);
  expect(m.active).toBe(c.starters);
  b.vx = c.split_speed - 1;
  m.strike(b, beam);
  expect(m.active).toBe(c.starters + 1);
});
test("only an outward crossing inside the vent creates twins", () => {
  const { m, c } = setup(317);
  const b = m.balls[0],
    ch = m.chamber!;
  Object.assign(b, { x: 0, y: m.wall, vx: 0, vy: 300, ready: 0 });
  expect(ch.vent(b)).toBe(false);
  Object.assign(b, { x: m.wall, y: 0, vx: -300, vy: 0 });
  expect(ch.vent(b)).toBe(false);
  b.vx = 300;
  expect(ch.vent(b)).toBe(true);
  expect(ch.exits).toHaveLength(1);
  expect(m.active).toBe(c.starters + 1);
});
test("closing cell contracts its collision faces and replays the same impacts", () => {
  const { w, m } = setup(304);
  const start = m.wall;
  w.advance(1.4);
  expect(m.wall).toBeLessThan(start);
  expect(m.chamber?.faces).toHaveLength(12);
  expect(World.restore(w.serialize()).bodies).toEqual(w.bodies);
});
