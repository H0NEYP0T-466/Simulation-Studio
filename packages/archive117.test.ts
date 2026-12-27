import { test, expect } from "vitest";
import { World, parse, catalog } from "./core";
import ledger from "./review.json";
function scene(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
import type { Machine } from "./collection/machines";
test("two starters feed both shafts below the inverted peg pyramid", () => {
  const w = new World(scene("A117-1", 117)),
    m = w.system as Machine;
  expect(m.active).toBe(2);
  expect(m.bars.filter((b) => b.r === 7)).toHaveLength(17);
  const blades = m.bars.filter((b) => b.index === 2);
  expect(blades.filter((b) => b.spin > 0)).toHaveLength(8);
  expect(blades.filter((b) => b.spin < 0)).toHaveLength(8);
  for (const blade of blades.filter(
    (b) => Math.abs(b.x) === 151 && b.y === 111,
  )) {
    expect(blade.vx - blade.spin * blade.y).toBeCloseTo(0);
    expect(blade.vy + blade.spin * blade.x).toBeCloseTo(0);
  }
  w.advance(10);
  expect(m.chamber?.burstAt).toBeGreaterThan(0);
  expect(m.active).toBe(96);
}, 30000);
