import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { hookPath, Puzzle } from "./collection/puzzles";
import { PivotChain } from "./collection/pivot";

test("reverse drop starts on the right and seats the fifth-row tile before crossing", () => {
  const w = new World({
    ...catalog.find((t) => t.id === "domino")!.defaults,
    chain_mode: "Reverse drop",
    count: 88,
    rows: 8,
    speed: 1.3,
    duration: 10,
    goal: "Finish",
  });
  const chain = w.system as PivotChain;
  expect(chain.pivots).toHaveLength(95);
  expect(chain.pivots[0].body.x).toBe(255);
  expect(chain.pivots[0].dx).toBeLessThan(0);
  const lock = chain.pivots[54];
  expect(lock.lock).toBe(true);
  expect(lock.body.x).toBe(-51);
  const target = chain.pivots[53].body.y;
  expect(target).toBeCloseTo((510 * 4) / 7 - 255);
  expect(lock.body.y).toBeLessThan(target);
  w.advance(4.45);
  expect(chain.locked).toBe(true);
  expect(lock.body.y).toBe(target);
  expect(lock.body.lane).toBe(0);
  w.advance(9);
  expect(w.result).toMatchObject({ label: "95 TILES DOWN", success: true });
});

test("the hook has 18 distinct unit edges and only one offered odd vertex", () => {
  const edges = new Set<string>();
  const degree = new Map<string, number>();
  for (let i = 1; i < hookPath.length; i++) {
    const a = hookPath[i - 1],
      b = hookPath[i];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBe(154);
    edges.add([String(a), String(b)].sort().join("/"));
    for (const v of [String(a), String(b)])
      degree.set(v, (degree.get(v) ?? 0) + 1);
  }
  expect(edges.size).toBe(18);
  expect([0, 13, 1].map((i) => degree.get(String(hookPath[i]))! % 2)).toEqual([
    1, 0, 0,
  ]);
  expect([...degree.values()].filter((v) => v % 2)).toHaveLength(2);
});

test("the hook follows its seeded start label", () => {
  for (const seed of [122, 123, 124]) {
    const w = new World({
      ...catalog.find((t) => t.id === "one_line")!.defaults,
      stroke_layout: "Hook",
      rounds: 1,
      seed,
      duration: 10,
      goal: "Finish",
    });
    const puzzle = w.system as Puzzle;
    expect(puzzle.startLetter).toBe(seed % 3);
    w.advance(10);
    expect(w.result?.label).toBe("ABC"[seed % 3] + " / 18 EDGES");
  }
});
