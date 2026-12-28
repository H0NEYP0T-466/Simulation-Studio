import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import type { BottleFlip } from "./collection/bottleFlip";
import ledger from "./review";
function scene(id: string, seed = 40) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each(["A163-1", "A163-2", "A163-4", "B163-1"])("preflight %s", (id) =>
  expect(preflight(scene(id)).warnings).toEqual([]),
);
test("paired ramps rupture", () => {
  const w = new World(scene("A163-1")),
    m = w.system as Machine;
  w.advance(16);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test.each([2, 3, 5])("first to %i stops on a scoring passage", (first_to) => {
  const w = new World({ ...scene("A163-2", 41), first_to }),
    m = w.system as Machine;
  w.advance(9);
  expect(Math.max(...m.points)).toBe(first_to);
  expect(m.openings).toBeLessThan(10);
  expect(m.points[w.winner!]).toBe(first_to);
});
test("butter falls after the landing", () => {
  const w = new World(scene("A163-4")),
    m = w.system as BottleFlip;
  w.advance(5.5);
  expect(m.landedAt).toBeGreaterThan(0);
  expect(m.butterAt).toBe(-1);
  w.advance(7);
  expect(m.butterAt).toBeGreaterThan(m.landedAt);
  expect(w.result?.label).toBe("BUTTER ON TOP");
});
