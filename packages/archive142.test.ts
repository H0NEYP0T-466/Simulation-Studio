import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Machine } from "./collection/machines";
import { OrigamiFlight } from "./collection/origamiFlight";
import { steppedPath } from "./collection/puzzles";
import ledger from "./review.json";
function scene(ref: string, seed: number) {
  const row = ledger.find((r) => r.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([13, 40, 142])(
  "mercury-like beads merge and burst, seed %i",
  (seed) => {
    const c = scene("A142-1", seed),
      w = new World(c),
      m = w.system as Machine;
    expect(m.chamber?.pair).toBe(true);
    w.advance(c.duration);
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(new Set(m.balls.map((b) => b.tint)).size).toBeGreaterThan(1);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([13, 40, 142])(
  "reversing shell gaps can all be passed, seed %i",
  (seed) => {
    const c = scene("A142-2", seed),
      w = new World(c),
      m = w.system as Machine;
    expect(m.reversing).toBe(true);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(m.openings).toBe(c.rings);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("four folds finish before paper flight", () => {
  const c = scene("A142-4", 40),
    w = new World(c),
    s = w.system as OrigamiFlight;
  expect(s.folds).toBe(0);
  w.advance(c.duration * 0.3);
  expect(s.folds).toBeGreaterThan(1);
  expect(s.folds).toBeLessThan(4);
  w.advance(c.duration);
  expect(s.folds).toBe(4);
  expect(w.result?.success).toBe(true);
  expect(preflight(c).warnings).toEqual([]);
});
test("stepped graph is a valid 14-edge Euler trail with only first offered vertex odd", () => {
  const edges = new Set<string>(),
    degree = new Map<string, number>();
  for (let i = 1; i < steppedPath.length; i++) {
    const a = steppedPath[i - 1].join(","),
      b = steppedPath[i].join(",");
    edges.add([a, b].sort().join("|"));
    degree.set(a, (degree.get(a) ?? 0) + 1);
    degree.set(b, (degree.get(b) ?? 0) + 1);
  }
  expect(edges.size).toBe(14);
  expect([...degree.values()].filter((v) => v % 2)).toHaveLength(2);
  expect(degree.get(steppedPath[0].join(","))! % 2).toBe(1);
  for (const i of [4, 5])
    expect(degree.get(steppedPath[i].join(","))! % 2).toBe(0);
  const c = scene("B142-1", 40),
    w = new World(c);
  w.advance(c.duration);
  expect(w.result?.label).toContain("14 EDGES");
});
