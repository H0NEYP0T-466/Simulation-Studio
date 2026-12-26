import { test, expect } from "vitest";
import { World, parse, catalog } from "./core";
import ledger from "./review.json";
function scene(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
import type { Machine } from "./collection/machines";
import type { PlusArena } from "./collection/pluses";
import type { Storm } from "./collection/storm";
import type { Repair } from "./collection/repair";
import type { Challenge } from "./collection/challenges";
test("fold has one bead on each mirrored track", () => {
  const w = new World(scene("A108-6"));
  w.advance(2);
  expect(new Set(w.bodies.map((b) => b.y)).size).toBe(19);
  for (let i = 0; i < 9; i++)
    expect(w.bodies[i].x).toBeCloseTo(w.bodies[18 - i].x);
  w.advance(10);
  expect(w.result?.label).toBe("19 RAILS ALIGNED");
});
test("water recedes before the lightning strike", () => {
  const w = new World(scene("A108-7")),
    s = w.system as Storm,
    start = s.waterline;
  w.advance(5);
  expect(s.waterline).toBeGreaterThan(start);
  expect(s.lightning).toBe(false);
  w.advance(10);
  expect(s.lightning).toBe(true);
  expect(w.result?.label).toBe("LIGHTNING");
});
test("the loose tooth seats once and the gap varies", () => {
  const holes = new Set<number>();
  for (const seed of [4, 12, 27, 66]) {
    const w = new World(scene("A109-7", seed)),
      r = w.system as Repair;
    holes.add(r.missing);
    w.advance(3);
    expect(r.seatedAt).toBeNull();
    w.advance(10);
    expect(w.score).toBe(1);
    expect(w.result?.label).toBe("14 / 14 TEETH");
  }
  expect(holes.size).toBeGreaterThan(1);
});
test("heart halves meet then separate", () => {
  const w = new World(scene("A109-2"));
  w.advance(7.8);
  expect(w.bodies[0].y).toBeCloseTo(0);
  w.advance(9);
  expect(Math.abs(w.bodies[0].y)).toBeGreaterThan(10);
  expect(w.bodies[1].y).toBeCloseTo(-w.bodies[0].y);
  expect(w.result?.label).toBe("PERFECT");
});
test("mirrored pluses add exactly one marble per accepted hit", () => {
  const w = new World(scene("A110-2")),
    s = w.system as PlusArena;
  w.advance(4);
  const [a, b] = s.targets;
  expect(a.x).toBeCloseTo(-b.x);
  expect(a.y).toBeCloseTo(b.y);
  expect(w.score).toBe(s.active - 3);
  w.advance(10);
  expect(w.score).toBe(299);
  expect(w.result?.label).toBe("NO ROOM LEFT");
}, 30000);
test("the odd opening is inside a six by six grid", () => {
  const w = new World(scene("B110-3")),
    s = w.system as Challenge;
  expect(s.grid).toBe(6);
  w.advance(10);
  expect(w.result?.label).toBe(
    "ROW " +
      (1 + Math.floor(s.marked / 6)) +
      "  COLUMN " +
      (1 + (s.marked % 6)),
  );
});
test("the shell opens before the end", () => {
  const w = new World(scene("A110-7"));
  w.advance(4);
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(w.result?.label).toBe("HATCHED");
});
test.each([
  ["A108-1", 34],
  ["A109-1", 26],
  ["A110-1", 32],
] as const)(
  "%s has its own deflectors and bursts",
  (cut, n) => {
    const w = new World(scene(cut)),
      m = w.system as Machine;
    expect(m.bars.filter((b) => b.index === 2 && b.r <= 4)).toHaveLength(n);
    w.advance(10);
    expect(m.chamber?.burstAt).toBeGreaterThan(0);
  },
  30000,
);
