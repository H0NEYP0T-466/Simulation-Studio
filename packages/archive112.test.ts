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
import type { PivotChain } from "./collection/pivot";
import type { Glider } from "./collection/glider";
import { ladderPath } from "./collection/puzzles";
test("the loose tile drops into row six before the chain crosses", () => {
  const w = new World(scene("B111-1")),
    s = w.system as PivotChain;
  expect(s.pivots).toHaveLength(83);
  const lock = s.pivots.find((t) => t.lock)!.body,
    y = s.pivots[64].body.y;
  expect(lock.y).toBeLessThan(y);
  w.advance(10);
  expect(lock.y).toBe(y);
  expect(w.score).toBe(83);
  expect(w.result?.label).toBe("83 TILES DOWN");
});
test("preventing the drop stops the chain", () => {
  const w = new World(scene("B111-2")),
    s = w.system as PivotChain;
  const i = s.pivots.findIndex((t) => t.lock),
    lock = s.pivots[i].body,
    start = lock.y;
  for (let tick = 0; tick < 2400; tick++) {
    lock.y = start;
    w.step();
  }
  expect(s.pivots[i + 1].body.lane).toBe(0);
  expect(s.locked).toBe(false);
});
test("ladder crosses 18 different edges", () => {
  const edges = ladderPath
    .slice(1)
    .map((v, i) => [v, ladderPath[i]].sort().join("/"));
  expect(new Set(edges).size).toBe(18);
  const w = new World({ ...scene("B112-3"), variation: "Classic" });
  w.advance(10);
  expect(w.result?.label).toBe("B / 18 EDGES");
});
test("glider banks before returning", () => {
  const w = new World(scene("A112-7")),
    s = w.system as Glider;
  w.advance(3);
  expect(s.turned).toBe(false);
  w.advance(10);
  expect(s.turned).toBe(true);
  expect(w.result?.label).toBe("BACK AT LAUNCH");
});
test("signal success requires simultaneous greens", () => {
  const w = new World(scene("A112-6"));
  while (!w.result && w.tick < 2400) w.step();
  expect(w.bodies.every((b) => b.lane === 1)).toBe(true);
  expect(w.result?.label).toBe("PERFECT");
  w.advance(6);
  expect(w.system?.label).toBe("CATCH 3 GREENS");
  expect(w.result?.success).toBe(true);
});
test.each(["A111-1", "A112-1"])(
  "%s packs and bursts",
  (cut) => {
    const w = new World(scene(cut));
    w.advance(10);
    expect((w.system as Machine).chamber?.burstAt).toBeGreaterThan(0);
  },
  30000,
);
test.each(["A111-2", "A111-4"])("%s resolves the pattern", (cut) => {
  const w = new World(scene(cut));
  w.advance(10);
  expect(w.result?.success).toBe(true);
});
