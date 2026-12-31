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
    seed: i - 326 + 40,
    duration: 6,
  });
  const w = new World(c);
  return { w, c, m: w.system as Machine };
}
test.each(Array.from({ length: 25 }, (_, i) => 326 + i))(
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
test("portal wrap retains direction while inversion reflects the transverse velocity", () => {
  for (const i of [342, 344]) {
    const { m } = setup(i);
    const b = m.balls[0];
    Object.assign(b, { x: 304, y: 35, vx: 400, vy: 40 });
    expect(m.contain(b)).toBe(true);
    expect(b.x).toBeLessThan(0);
    expect(b.vy).toBe(i === 342 ? -40 : 40);
    expect(b.trail).toEqual([]);
  }
});
test("cube projection moves deterministically", () => {
  const { w, m } = setup(335);
  const initial = structuredClone(m.bars);
  w.advance(0.8);
  expect(m.bars).not.toEqual(initial);
  expect(World.restore(w.serialize()).bodies).toEqual(w.bodies);
});
