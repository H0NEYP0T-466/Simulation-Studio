import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Puzzle } from "./collection/puzzles";
import type { Machine } from "./collection/machines";
import type { Demolition } from "./collection/courses";
import { HungryAccretion } from "./collection/hungryAccretion";
import ledger from "./review.json";
function scene(ref: string, seed: number) {
  const row = ledger.find((r) => r.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
function rotations(mask: number[]) {
  let cells = mask.map((i) => [i % 5, Math.floor(i / 5)]);
  return Array.from({ length: 4 }, () => {
    cells = cells.map(([x, y]) => [-y, x]);
    const left = Math.min(...cells.map((c) => c[0])),
      top = Math.min(...cells.map((c) => c[1]));
    return cells
      .map(([x, y]) => x - left + 5 * (y - top))
      .sort((a, b) => a - b)
      .join(",");
  });
}
test("ten-cell fit has three distinct rotational shapes and seeded targets", () => {
  const targets = new Set<number>();
  for (let seed = 1; seed <= 9; seed++) {
    const w = new World(scene("B134-1", seed)),
      { target, candidates } = (w.system as Puzzle).fit;
    targets.add(target);
    for (const m of candidates) expect(new Set(m).size).toBe(10);
    expect(new Set(candidates.map((m) => rotations(m).sort()[0])).size).toBe(3);
    w.advance(w.c.duration);
    expect(w.result?.label).toBe("SLOT " + "ABC"[target]);
  }
  expect(targets.size).toBe(3);
});
test.each([13, 40, 134])(
  "growing hub fills and bursts from seed %i",
  (seed) => {
    const c = scene("A134-1", seed),
      w = new World(c),
      m = w.system as Machine;
    const size = () =>
      m.bars.find((b) => b.index === 2 && b.x === 0 && b.y === 0)?.r;
    const start = size();
    w.advance(c.duration * 0.4);
    expect(size()).toBeGreaterThan(start!);
    const q = preflight(c);
    expect(q.chamber?.active).toBe(c.count);
    expect(q.chamber?.burstAt).not.toBeNull();
    expect(q.warnings).toEqual([]);
  },
);
test.each([13, 40, 134])(
  "checker bricks retain the team-scoring rules for seed %i",
  (seed) => {
    const c = scene("A134-2", seed),
      w = new World(c),
      m = w.system as Demolition;
    expect(m.initial).toBe(117);
    w.advance(c.duration);
    expect(m.teams[0] + m.teams[1]).toBe(117);
    expect(w.result?.success).toBe(true);
  },
);
test.each([13, 40, 134])(
  "black hole consumes the entire finite disk for seed %i",
  (seed) => {
    const c = scene("A134-4", seed),
      w = new World(c),
      s = w.system as HungryAccretion;
    expect(s).toBeInstanceOf(HungryAccretion);
    const start = s.horizon;
    w.advance(c.duration * 0.6);
    expect(s.horizon).toBeGreaterThan(start);
    expect(w.score).toBeLessThan(c.count);
    w.advance(c.duration);
    expect(w.score).toBe(c.count);
    expect(w.bodies.every((b) => (b as { hidden?: boolean }).hidden)).toBe(
      true,
    );
    expect(w.result?.success).toBe(true);
    expect(preflight(c).warnings).toEqual([]);
  },
);
