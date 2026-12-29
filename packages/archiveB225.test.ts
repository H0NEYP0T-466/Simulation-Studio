import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import ledger from "./review";
import { extraRoutes } from "./collection/extraRoutes";
import type { Puzzle } from "./collection/puzzles";
import type { PivotChain } from "./collection/pivot";
function scene(id: string, seed = 40) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each(Object.entries(extraRoutes))(
  "route %s visits each edge once and offers only one legal start",
  (name, route) => {
    const { path, labels } = route!;
    const degree = new Map<string, number>();
    const edges = new Set<string>();
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [u, v] = path[i];
      expect(Math.hypot(x - u, y - v)).toBe(154);
      const vertices = [path[i - 1].join(), path[i].join()];
      edges.add(vertices.sort().join("/"));
      for (const vertex of vertices)
        degree.set(vertex, (degree.get(vertex) ?? 0) + 1);
    }
    expect(edges.size).toBe(path.length - 1);
    expect([...degree.values()].filter((n) => n % 2)).toHaveLength(2);
    expect(labels.map((index) => degree.get(path[index].join())! % 2)).toEqual([
      1, 0, 0,
    ]);
    const row = ledger.find((r) => r.settings?.stroke_layout === name)!;
    for (const seed of [0, 1, 2]) {
      const w = new World(scene(row.files[0], seed));
      const m = w.system as Puzzle;
      w.advance(w.c.duration);
      expect(w.result?.label).toBe(
        "ABC"[m.startLetter] + " / " + edges.size + " EDGES",
      );
    }
  },
);
test.each([
  ["B171-1", 63],
  ["B181-1", 71],
  ["B191-1", 83],
  ["B201-1", 95],
  ["B211-1", 63],
  ["B221-1", 71],
  ["B231-1", 83],
  ["B241-1", 95],
  ["B251-1", 63],
] as const)("bridge on %s locks before finish", (id, count) => {
  const w = new World(scene(id)),
    m = w.system as PivotChain;
  const p = m.pivots.find((v) => v.lock)!;
  expect(m.pivots).toHaveLength(count);
  const axis = m.vertical ? "x" : "y";
  const start = p.body[axis];
  w.advance(w.c.duration);
  expect(m.locked).toBe(true);
  expect(Math.sign(p.body[axis] - start)).toBe(
    ["B171-1", "B191-1", "B231-1"].includes(id) ? 1 : -1,
  );
  expect(w.result?.label).toBe(count + " TILES DOWN");
});
test("wide grid count scales to sixteen", () => {
  const w = new World(scene("B177-1", 1));
  expect((w.system as Puzzle).groups).toEqual([15, 16]);
});
test.each(
  ledger
    .filter((r) =>
      r.files.some((f) =>
        /^B(17\d|18\d|19\d|20\d|21\d|22[0-5]|24\d|25\d|260)-/.test(f),
      ),
    )
    .map((r) => r.files.at(-1)!),
)("B archive preflight %s", (id) => {
  expect(preflight(scene(id)).warnings).toEqual([]);
});
test.each([
  ["B187-1", 0, 10, 9],
  ["B197-3", 0, 24, 24],
  ["B207-1", 1, 15, 16],
  ["B217-3", 0, 16, 15],
  ["B247-1", 0, 15, 14],
  ["B247-3", 0, 21, 20],
  ["B247-3", 1, 20, 21],
] as const)("group comparison for %s", (id, seed, left, right) => {
  expect((new World(scene(id, seed)).system as Puzzle).groups).toEqual([
    left,
    right,
  ]);
});
