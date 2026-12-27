import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(id: string, seed = 127) {
  return parse({
    ...catalog.find((t) => t.id === "field_rotor")!.defaults,
    ...ledger.find((r) => r.files.includes(id))!.settings,
    seed,
  });
}
test("shells take the dye of each pin and transmit it on a split", () => {
  const m = new World(config("A126-1")).system as Machine;
  const b = m.balls[2];
  expect(m.active).toBe(5);
  const colors = new Set();
  for (const p of m.bars.filter((p) => p.index === 2 && p.r === 13)) {
    Object.assign(b, { x: p.x + p.r + 2, y: p.y, vx: -300, vy: 0 });
    m.strike(b, p);
    colors.add(b.tint);
  }
  expect(colors).toEqual(new Set([1, 2, 3, 4]));
  b.ready = 0;
  expect(m.chamber!.split(b, 1, 0)).toBe(true);
  expect(m.balls[5].tint).toBe(b.tint);
});
test("equal tiers promote on impact but unequal tiers stay separate", () => {
  const m = new World(config("A127-1")).system as Machine;
  expect(m.active).toBe(6);
  const [a, b] = m.balls;
  for (const tier of [0, 2]) {
    Object.assign(a, { x: 90, y: 0, vx: 400, vy: 0, tint: 2 });
    Object.assign(b, { x: 92, y: 0, vx: -100, vy: 0, tint: tier });
    m.chamber!.separate();
    expect([a.tint, b.tint]).toEqual([tier === 2 ? 3 : 2, 0]);
  }
});
test.each(["A126-1", "A127-1"])(
  "%s fills and bursts",
  (id) => {
    for (const seed of [13, 42, 127]) {
      const q = preflight(config(id, seed));
      expect(q.warnings).toEqual([]);
      expect(q.chamber?.active).toBe(96);
      expect(q.chamber?.burstAt).not.toBeNull();
    }
  },
  30000,
);
