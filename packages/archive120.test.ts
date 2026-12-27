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
test.each([
  ["A119-1", 1, 5],
  ["A120-1", 3, 12],
] as const)(
  "%s impact-driven pivots and burst",
  (id, initial, count) => {
    const w = new World(scene(id, id === "A119-1" ? 8 : 12)),
      m = w.system as Machine;
    expect(m.active).toBe(initial);
    expect(m.feedPivots).toHaveLength(count);
    expect(m.feedPivots.every((p) => p.angle === 0)).toBe(true);
    let motion = 0;
    for (let i = 1; i <= 30; i++) {
      w.advance(i / 10);
      motion = Math.max(motion, ...m.feedPivots.map((p) => Math.abs(p.angle)));
    }
    expect(motion).toBeGreaterThan(0.01);
    w.advance(10);
    expect(m.active).toBe(96);
    expect(m.chamber?.burstAt).toBeGreaterThan(0);
  },
  30000,
);
test("B119 uses the shared dispatch challenge", () =>
  expect(scene("B119-3")).toEqual(scene("B099-1")));
