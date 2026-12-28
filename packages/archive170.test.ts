import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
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
import type { SquareTracks, MovingGates } from "./collection/tracks168";
import type { LeafBoat, WaxPool, SignalLock } from "./collection/scenes167";
import type { PlusArena } from "./collection/pluses";
const ids = [
  "A167-1",
  "A167-2",
  "A167-4",
  "B167-1",
  "A168-1",
  "A168-2",
  "A168-4",
  "B168-1",
  "A169-1",
  "A169-2",
  "A169-4",
  "B169-1",
  "A170-1",
  "A170-2",
  "B170-1",
];
test.each(ids)("preflight %s", (id) =>
  expect(preflight(scene(id, 40 + ids.indexOf(id))).warnings).toEqual([]),
);
test.each([167, 168, 169, 170])("rotor %i fills before release", (n) => {
  const w = new World(scene("A" + n + "-1")),
    m = w.system as Machine;
  w.advance(2);
  expect(m.active).toBeGreaterThan(8);
  w.advance(16);
  expect(m.chamber?.burstAt).toBeTypeOf("number");
});
test("hexagon shrinks and turns", () => {
  const w = new World(scene("A167-2")),
    m = w.system as PlusArena;
  expect(m.targets.length).toBe(6);
  const { x, y } = m.targets[0];
  w.advance(1);
  expect(Math.hypot(m.targets[0].x, m.targets[0].y)).toBeLessThan(100);
  expect(x * m.targets[0].y - y * m.targets[0].x).toBeGreaterThan(1);
});
test("receiver stabilizes", () => {
  const w = new World(scene("A167-4")),
    m = w.system as SignalLock;
  w.advance(1);
  expect(m.signal).toBe(0);
  w.advance(5);
  expect(m.signal).toBe(1);
});
test("same count after regrouping", () => {
  const w = new World(scene("B167-1"));
  expect((w.system as unknown as { groups: number[] }).groups).toEqual([
    35, 35,
  ]);
});
test("all four square edges hold", () => {
  const m = new World(scene("A168-2")).system as SquareTracks;
  for (let i = 0; i < 40; i++) {
    const p = m.point(0, i / 40);
    expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBe(274);
  }
});
test("leaf lands before sail", () => {
  const w = new World(scene("A168-4")),
    m = w.system as LeafBoat;
  w.advance(2);
  expect(m.landed).toBe(false);
  w.advance(6);
  expect(m.landed).toBe(true);
});
test("gate uses whole marble", () => {
  const w = new World(scene("A169-2")),
    m = w.system as MovingGates;
  for (let i = 1; i <= 60; i++) {
    w.advance(i / 10);
    expect(m.lock).toBe(Math.abs(w.bodies[0].x - m.center) + w.c.radius < 57);
  }
});
test("wax grows as wicks descend", () => {
  const w = new World(scene("A169-4")),
    m = w.system as WaxPool;
  w.advance(1);
  const start = m.melt(0);
  w.advance(5);
  expect(m.melt(0)).toBeGreaterThan(start);
  expect(w.bodies[0].y).toBeGreaterThan(-164 + 364 * start);
});
