import { expect, test } from "vitest";
import { World, preflight, catalog, parse } from "./core";
import ledger from "./review";
const rows = ledger.filter((r) =>
  r.files.some((f) => /^A(17\d|18\d|19\d|200|22[1-5])-2$/.test(f)),
);
function scene(id: string, seed = 40) {
  const row = rows.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each(rows.map((r) => r.files[0]))(
  "remake preflight %s",
  (id) => expect(preflight(scene(id)).warnings).toEqual([]),
  30000,
);
test("moon and star release a full chamber", () => {
  const w = new World(scene("A171-2"));
  expect(
    (w.system as import("./collection/courses").Demolition).blocks,
  ).toHaveLength(131);
  w.advance(w.c.duration);
  expect(w.result?.label).toBe("ALL CLEAR");
});
test("gold and blue team accumulate all ten points", () => {
  const w = new World(scene("A172-2"));
  w.advance(w.c.duration);
  const m = w.system as import("./collection/machines").Machine;
  expect(m.points[0] + m.points[1]).toBe(10);
  expect(m.points.slice(2)).toEqual([0, 0]);
});
