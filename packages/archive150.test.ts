import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(ref: string, seed: number) {
  const r = ledger.find((row) => row.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === r.template)!.defaults,
    ...r.settings,
    ...r.presentation,
    seed,
  });
}
import type { Challenge } from "./collection/challenges";
test.each([40, 150])("hub expands with the crowd %i", (seed) => {
  const c = config("A150-1", seed),
    w = new World(c),
    m = w.system as Machine;
  const hub = () =>
    m.bars.find(
      (b) => b.index === 2 && b.x === 0 && b.y === 0 && b.u === 0 && b.v === 0,
    )!.r;
  w.advance(0.1);
  const initial = hub();
  w.advance(9);
  expect(hub()).toBeGreaterThan(initial);
  w.advance(c.duration);
  expect(m.chamber?.burstAt).not.toBeNull();
  expect(preflight(c).warnings).toEqual([]);
});
test("five by five rotated gap replay", () => {
  const w = new World(config("B150-1", 29));
  const puzzle = w.system as Challenge;
  expect(puzzle.grid).toBe(5);
  expect(puzzle.marked).toBe(6);
});
