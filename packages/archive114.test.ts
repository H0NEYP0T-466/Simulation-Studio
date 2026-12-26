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
test("four rows of chimes deflect until the rotor bursts", () => {
  const w = new World(scene("A114-1", 114)),
    m = w.system as Machine;
  expect(
    m.bars.filter((b) => b.index === 2 && (b.r === 14 || b.r === 11)),
  ).toHaveLength(22);
  w.advance(10);
  expect(m.chamber?.burstAt).toBeGreaterThan(0);
}, 30000);
test("eleven shared rings each score exactly once", () => {
  const w = new World(scene("A114-6", 114)),
    m = w.system as Machine;
  w.advance(10);
  expect(m.points.reduce((a, b) => a + b, 0)).toBe(11);
  expect(w.result?.success).toBe(true);
});
