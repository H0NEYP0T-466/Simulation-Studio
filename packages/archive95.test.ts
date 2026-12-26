import { expect, test } from "vitest";
import { World, parse, catalog, preflight } from "./core";
import { branchPath, type Puzzle } from "./collection/puzzles";
import type { Machine } from "./collection/machines";
import type { PaintFlood } from "./collection/arcade";
import type { SilkLoop } from "./collection/folds";
import ledger from "./review.json";
function scene(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
test("the only offered odd vertex starts a trail of fourteen distinct edges", () => {
  const degree = new Map<string, number>(),
    edges = new Set<string>();
  for (let i = 1; i < branchPath.length; i++) {
    const nodes = branchPath.slice(i - 1, i + 1).map((p) => p.join(","));
    for (const v of nodes) degree.set(v, (degree.get(v) ?? 0) + 1);
    edges.add(nodes.sort().join("/"));
  }
  expect(edges.size).toBe(14);
  expect(
    [0, 2, 13].map((i) => degree.get(branchPath[i].join(","))! % 2),
  ).toEqual([1, 0, 0]);
  const w = new World(scene("B092-3"));
  const answer = (w.system as Puzzle).startLetter;
  w.advance(10);
  expect(w.result?.label).toBe("ABC"[answer] + " / 14 EDGES");
});
test("different seeds vary both the turning piece and the correct slot", () => {
  const targets = new Set<number>(),
    pieces = new Set<string>();
  for (let seed = 40; seed < 55; seed++) {
    const w = new World(scene("B094-1", seed));
    const { target, candidates } = (w.system as Puzzle).fit;
    targets.add(target);
    pieces.add(candidates[target].join());
    expect(new Set(candidates.map((p) => p.join())).size).toBe(3);
    expect(candidates[target]).toHaveLength(6);
    w.advance(10);
    expect(w.result?.label).toBe("SLOT " + "ABC"[target]);
  }
  expect(targets.size).toBe(3);
  expect(pieces.size).toBe(5);
});
test("four corners have five cells each and scores reconcile after stealing", () => {
  const c = scene("A094-4");
  expect(() => parse({ ...c, count: 3 })).toThrow();
  const w = new World(c),
    m = w.system as PaintFlood;
  w.step();
  expect(m.totals).toEqual([5, 5, 5, 5]);
  w.advance(10);
  expect(m.totals).toEqual(
    [0, 1, 2, 3].map((i) => w.grid.filter((v) => v === i).length),
  );
  expect(w.result?.success).toBe(true);
});
test("lotus shuttle visits 122 unique pins and returns to the first", () => {
  const w = new World(scene("A095-4")),
    m = w.system as SilkLoop;
  expect(new Set(m.pins.map((p) => p.x + "," + p.y)).size).toBe(122);
  w.advance(10);
  expect(m.visited).toBe(122);
  expect(w.result?.label).toBe("LOOP CLOSED");
  expect(w.bodies[0].x).toBeCloseTo(m.pins[0].x);
});
test("separated paddles rotate independently of fixed rails and pin rows", () => {
  for (const cut of ["A092-3", "A093-3", "A094-3", "A095-3"]) {
    const w = new World(scene(cut)),
      m = w.system as Machine;
    const stationary = () => m.bars.filter((b) => b.r === 4 && b.index === 2);
    const obstacles = stationary();
    expect(obstacles.length).toBeGreaterThanOrEqual(6);
    expect(m.bars.filter((b) => b.index === 0)).toHaveLength(8);
    w.advance(0.5);
    expect(stationary()).toEqual(obstacles);
    w.advance(10);
    expect(m.chamber?.burstAt).toBeGreaterThan(0);
  }
}, 60000);
test("the maze, twenty landings, square rhythm and twelve bar scan finish", () => {
  for (const cut of ["A092-1", "A093-1", "B093-1", "B095-1"]) {
    const r = preflight(scene(cut));
    expect(r.warnings, cut).toEqual([]);
    expect(r.result?.success, cut).toBe(true);
    if (cut === "A093-1") expect(r.score).toBe(20);
    if (cut === "B095-1") expect(r.score).toBe(12);
  }
});
