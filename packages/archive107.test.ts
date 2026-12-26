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
import type { Demolition } from "./collection/courses";
import type { Train } from "./collection/train";
import type { Puzzle } from "./collection/puzzles";
test("a 5–4 leader loses when the other racer takes the last gap", () => {
  const w = new World({ ...scene("A107-2", 4), duration: 9 });
  w.advance(9);
  expect((w.system as Machine).points).toEqual([5, 4]);
  expect(w.winner).toBe(1);
  expect(w.result?.label).toContain("FIRST OUT");
});
test("every brick in the butterfly converts", () => {
  const w = new World(scene("A106-2")),
    d = w.system as Demolition;
  expect(d.initial).toBe(189);
  w.advance(10);
  expect(d.active).toBe(190);
  expect(w.result?.label).toBe("ALL CLEAR");
}, 30000);
test("the last car clears after the bridge rises", () => {
  const w = new World(scene("A106-4")),
    t = w.system as Train;
  w.advance(3);
  expect(w.result).toBeUndefined();
  expect(t.heights[0]).toBe(1);
  expect(t.heights.at(-1)).toBeLessThan(1);
  w.advance(10);
  expect(t.heights).toEqual(Array(7).fill(1));
  expect(w.result?.label).toBe("TRAIN ACROSS");
});
test("the transit continues after totality", () => {
  const w = new World(scene("A107-4")),
    p = w.system as Puzzle;
  w.advance(6.5);
  expect(p.coverage).toBe(100);
  w.advance(10);
  expect(p.coverage).toBe(75);
  expect(w.result?.success).toBe(true);
});
test.each([
  ["B106-1", "PARALLEL LINES"],
  ["B107-1", "A TIE  28 / 28"],
])("%s reveals the measured answer", (id, label) => {
  const w = new World(scene(id));
  w.advance(10);
  expect(w.result?.label).toBe(label);
});
test.each(["A106-1", "A107-1"])(
  "%s fills before bursting",
  (id) => {
    const w = new World(scene(id));
    w.advance(10);
    expect((w.system as Machine).chamber?.burstAt).toBeGreaterThan(0);
  },
  30000,
);
