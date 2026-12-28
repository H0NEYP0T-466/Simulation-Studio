import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import type { Repair } from "./collection/repair";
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
test.each(["A165-1", "A165-2", "A165-4", "B165-1"])("preflight %s", (id) =>
  expect(preflight(scene(id)).warnings).toEqual([]),
);
test("segmented halo fills", () => {
  const w = new World(scene("A165-1")),
    m = w.system as Machine;
  w.advance(2);
  expect(m.bars.filter((b) => b.r === 4)).toHaveLength(24);
  w.advance(16);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test.each(["Cat", "Heart"] as const)(
  "seats the missing pixel in %s",
  (repair_shape) => {
    const w = new World({ ...scene("A165-4"), repair_shape }),
      m = w.system as Repair;
    w.advance(3);
    expect(m.seatedAt).toBeNull();
    w.advance(7);
    expect(w.bodies[0]).toMatchObject(m.pixel);
    expect(w.result?.label).toBe("COMPLETE");
  },
);
test("eleven notes", () => {
  const w = new World(scene("B165-1"));
  w.advance(10);
  expect(w.result?.label).toBe("11 NOTES");
});
