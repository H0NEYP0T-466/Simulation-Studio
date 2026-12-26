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
test("eight stepped shelves terminate in lips and the chamber bursts", () => {
  const w = new World(scene("A116-1", 116)),
    m = w.system as Machine;
  const lips = m.bars.filter((b) => b.index === 2 && b.r === 5 && b.x !== b.u);
  expect(lips).toHaveLength(8);
  expect(lips.every((b) => b.v < b.y && Math.abs(b.u) < Math.abs(b.x))).toBe(
    true,
  );
  expect(m.bars.filter((b) => b.index === 2 && b.r === 8)).toHaveLength(6);
  w.advance(10);
  expect(m.chamber?.burstAt).toBeGreaterThan(0);
}, 30000);
test("alternate framings resolve to the same config", () => {
  for (const [cut, feed] of [
    ["A116-2", "A116-6"],
    ["A116-4", "A116-7"],
    ["B116-1", "B116-3"],
  ]) {
    expect(scene(feed)).toEqual(scene(cut));
  }
});
