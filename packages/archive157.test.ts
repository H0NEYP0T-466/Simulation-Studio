import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import type { Machine } from "./collection/machines";
import type { Puzzle } from "./collection/puzzles";
import ledger from "./review.json";
function scene(id: string, seed = 40) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([7, 40, 157])("four teams start separately and burst %i", (seed) => {
  const c = scene("A157-1", seed),
    w = new World(c),
    m = w.system as Machine;
  for (const b of w.bodies.slice(0, 8))
    expect(+(b.x > 0) + 2 * +(b.y > 0)).toBe(b.id % 4);
  w.advance(c.duration);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test("alternating rails separate then align", () => {
  const w = new World(scene("A157-2"));
  w.advance(0.04);
  expect(w.bodies[0].x * w.bodies[1].x).toBeLessThan(0);
  w.advance(8);
  expect(w.result?.label).toBe("14 RAILS ALIGNED");
});
test("roller finishes a sunrise", () => {
  const w = new World(scene("A157-4"));
  w.advance(8);
  expect(w.result?.label).toBe("SUNRISE");
});
test.each([42, 43])("strip winner depends on seed %i", (seed) => {
  const w = new World(scene("B157-1", seed));
  expect((w.system as Puzzle).groups).toEqual(seed % 2 ? [14, 15] : [15, 14]);
});
