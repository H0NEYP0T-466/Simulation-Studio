import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import type { Demolition } from "./collection/courses";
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
import { courtyardPath } from "./collection/puzzles";
test.each(["A162-1", "A162-2", "A162-4", "B162-1"])("preflight %s", (id) =>
  expect(preflight(scene(id)).warnings).toEqual([]),
);
test("spiral rails rupture", () => {
  const w = new World(scene("A162-1")),
    m = w.system as Machine;
  w.advance(4);
  expect(m.bars.length).toBeGreaterThan(35);
  w.advance(16);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test("castle has 229 double-hit blocks", () => {
  const w = new World(scene("A162-2")),
    m = w.system as Demolition;
  expect(m.blocks.length).toBe(229);
  expect(m.blocks.every((b) => b.hp === 2)).toBe(true);
  w.advance(10);
  expect(w.result?.label).toBe("ALL CLEAR");
});
test("courtyard uses 19 distinct edges", () => {
  const edges = courtyardPath
    .slice(1)
    .map((v, i) => [v, courtyardPath[i]].map(String).sort().join(":"));
  expect(new Set(edges).size).toBe(19);
  const w = new World(scene("B162-1"));
  w.advance(10);
  expect(w.result?.label).toBe("B / 19 EDGES");
});
test("doors finish", () => {
  const w = new World(scene("A162-4"));
  w.advance(8);
  expect(w.result?.label).toBe("7 DOORS OPEN");
});
test.each([1, 7, 41, 42, 162])("castle clears for seed %i", (seed) =>
  expect(preflight(scene("A162-2", seed)).warnings).toEqual([]),
);
