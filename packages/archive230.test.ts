import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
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
import type { Machine } from "./collection/machines";
import { threadTeams } from "./variation";
const folders = Array.from({ length: 15 }, (_, i) => 226 + i);
test.each(folders)("A%i seats every marble before release", (i) => {
  const c = scene("A" + i + "-1"),
    w = new World(c),
    m = w.system as Machine;
  w.advance(c.duration * 0.25);
  expect(m.chamber?.burstAt).toBeNull();
  expect(m.active).toBeLessThan(c.count);
  w.advance(c.duration);
  expect(m.reservoir?.landed.size).toBe(c.count);
  expect(m.chamber?.burstAt).toBeTypeOf("number");
  expect(m.chamber!.burstAt!).toBeLessThan(c.duration - 0.4);
});
test.each(folders)("A%i teams replay", (i) => {
  const c = scene("A" + i + "-4");
  expect(new Set(threadTeams(c)).size).toBe(6);
  expect(threadTeams(c)).toEqual(threadTeams(scene("A" + i + "-2")));
  expect(threadTeams(c)).not.toEqual(threadTeams({ ...c, seed: 41 }));
  expect(preflight(c).warnings).toEqual([]);
});
test.each(folders)("B%i preflight", (i) =>
  expect(preflight(scene("B" + i + "-1")).warnings).toEqual([]),
);
test("mixed rosters respect count and bounds", () => {
  const c = { ...scene("A226-4"), team_set: "Mixed", count: 4 };
  expect(new Set(threadTeams(c)).size).toBe(4);
  expect(() => parse({ ...c, count: 7 })).toThrow();
  expect(() => parse({ ...c, team_set: "bad" })).toThrow();
});
test("trapdoor marbles settle entirely below the gate", () => {
  const c = scene("A227-1"),
    w = new World(c);
  w.advance(0.8 * c.duration);
  const r = (w.system as Machine).reservoir!;
  expect(r.landed.size).toBeGreaterThan(40);
  for (const i of r.landed) expect(w.bodies[i].y).toBeGreaterThan(-52);
});
test("the longer Game Night edit keeps the contest moving", () => {
  const c = scene("A227-4", 46),
    w = new World(c);
  w.advance(c.duration);
  expect(w.result!.at).toBeGreaterThan(c.duration * 0.5);
});
test("diamond vertices and side centers share the square collision geometry", async () => {
  const { endpoint } = await import("./collection/threadArena");
  expect(endpoint(4, 0, 45)[0]).toBeCloseTo(300);
  expect(endpoint(4, 0, 0)[0]).toBeCloseTo(300 / Math.sqrt(2));
  expect(() => parse({ ...scene("A237-4"), arena_turn: 181 })).toThrow();
});
test.each([
  ["B237-1", 14, 15],
  ["B237-3", 15, 16],
] as const)("comparison %s preserves both group sizes", (id, a, b) => {
  const w = new World(scene(id, 41));
  expect((w.system as import("./collection/puzzles").Puzzle).groups).toEqual([
    a,
    b,
  ]);
});

test("the old rotating shelves keep their collision system", () => {
  const old = new World(scene("A109-1")).system as Machine;
  expect(old.reservoir).toBeUndefined();
  expect((new World(scene("A232-1")).system as Machine).reservoir?.mode).toBe(
    "Spill shelves",
  );
});
