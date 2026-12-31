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
    seed: i - 351 + 40,
    duration: 6,
  });
  const w = new World(c);
  return { w, c, m: w.system as Machine };
}
test.each(Array.from({ length: 10 }, (_, i) => 351 + i))(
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

test("cell fracture records rotor contact and restarts cleanly", () => {
  const { m, w } = setup(356);
  expect(m.rotorField?.tiles.every((t) => !t.stress)).toBe(true);
  w.advance(3);
  expect(m.rotorField?.tiles.some((t) => t.stress > 0)).toBe(true);
  expect(World.restore(w.serialize()).bodies).toEqual(w.bodies);
});
test("center rift changes side and tint", () => {
  const { m } = setup(359);
  const b = m.balls[0];
  b.x = -45;
  m.rotorField!.apply(b);
  const tint = b.tint;
  b.x = 10;
  m.rotorField!.apply(b);
  expect(b.tint).not.toEqual(tint);
});
