import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import type { HeartMeter } from "./collection/meter";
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
test.each([7, 40, 160])("pins register hits before rupture %i", (seed) => {
  const c = scene("A160-1", seed),
    w = new World(c),
    m = w.system as Machine;
  w.advance(5);
  expect(m.lastFlash.size).toBeGreaterThan(0);
  w.advance(16);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test("rain separates and aligns", () => {
  const w = new World(scene("A160-2"));
  w.advance(0.6);
  expect(new Set(w.bodies.map((b) => b.y)).size).toBeGreaterThan(1);
  w.advance(9);
  expect(w.bodies.every((b) => Math.abs(b.y + 300) < 0.01)).toBe(true);
});
test("plug connects before charging", () => {
  const w = new World(scene("A160-4")),
    s = w.system as HeartMeter;
  w.advance(2);
  expect(s.charge).toBe(0);
  w.advance(5);
  expect(s.charge).toBeGreaterThan(0);
  w.advance(8);
  expect(s.charge).toBe(1);
});
test.each(["A160-1", "A160-2", "A160-4", "B160-1"])("preflight %s", (id) =>
  expect(preflight(scene(id)).warnings).toEqual([]),
);
test("seed 4 selects the source arrow position", () => {
  const w = new World(scene("B160-1", 4));
  w.advance(w.c.duration);
  expect(w.result?.label).toBe("ROW 3  COLUMN 5");
});
