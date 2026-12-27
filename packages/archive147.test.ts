import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(ref: string, seed: number) {
  const r = ledger.find((row) => row.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === r.template)!.defaults,
    ...r.settings,
    ...r.presentation,
    seed,
  });
}
import type { Puzzle } from "./collection/puzzles";
test.each(["A147-1", "A147-2", "A147-4", "B147-1"])(
  "%s resolves without warnings",
  (id) => {
    const c = config(id, 43),
      q = preflight(c);
    expect(q.warnings).toEqual([]);
    if (id === "A147-1") expect(q.chamber?.burstAt).not.toBeNull();
    else expect(q.result?.success).toBe(true);
  },
);
test("splitting removes a layer", () => {
  const m = new World(config("A147-1", 40)).system as Machine,
    b = m.balls[1];
  b.ready = 0;
  expect(b.tint).toBe(2);
  expect(m.chamber!.split(b, 1, 0)).toBe(true);
  expect(b.tint).toBe(1);
  expect(m.balls[m.active - 1].tint).toBe(0);
});
test.each([42, 43])("seed %i chooses the larger set", (seed) => {
  const s = new World(config("B147-1", seed)).system as Puzzle;
  expect(s.groups).toEqual(seed === 43 ? [14, 15] : [15, 14]);
});
test.each([
  ["A147-2", "PERFECT"],
  ["A147-4", "CLEAR SKIES"],
])("%s final cue", (id, label) => {
  const c = config(id, 41),
    w = new World(c);
  w.advance(c.duration);
  expect(w.result?.label).toBe(label);
});
