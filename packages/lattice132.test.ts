import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import { latticeSize, latticeRadius } from "./collection/lattice";
import ledger from "./review.json";
function config(seed: number) {
  return parse({
    ...catalog.find((t) => t.id === "field_rotor")!.defaults,
    ...ledger.find((r) => r.files.includes("A132-1"))!.settings,
    seed,
  });
}
test("hexagonal shell growth expands the collision boundary with every layer", () => {
  const m = new World(config(132)).system as Machine;
  expect(latticeSize(m)).toBe(7);
  const r = latticeRadius(m);
  m.active = m.c.count;
  m.geometry();
  expect(latticeSize(m)).toBe(91);
  expect(latticeRadius(m)).toBeGreaterThan(r);
  expect(
    m.bars.find((p) => p.index === 2 && p.x === 0 && p.y === 0)?.r,
  ).toBeCloseTo(latticeRadius(m));
});
test.each([13, 42, 132])("lattice fills and bursts for seed %i", (seed) => {
  const q = preflight(config(seed));
  expect(q.warnings).toEqual([]);
  expect(q.chamber?.active).toBe(96);
  expect(q.chamber?.burstAt).not.toBeNull();
});
