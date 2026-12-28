import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import type { PlusArena } from "./collection/pluses";
import ledger from "./review";
function config(id: string, seed = 40) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([40, 117, 159])("bowl pin spacing and rupture %i", (seed) => {
  const c = config("A159-1", seed),
    w = new World(c),
    m = w.system as Machine;
  const pins = m.bars.filter((b) => b.index === 2 && b.r === 12);
  expect(pins).toHaveLength(4);
  for (const p of pins) expect(Math.hypot(p.x, p.y)).toBeCloseTo(222);
  w.advance(c.duration);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test.each([41, 159, 200])(
  "square pulse changes radius and leads to burst %i",
  (seed) => {
    const c = config("A159-2", seed),
      w = new World(c),
      s = w.system as PlusArena;
    const a = s.targets[0].x;
    w.advance(1);
    expect(s.targets[0].x).toBeLessThan(a);
    expect(s.targets[0].x).toBeCloseTo(-s.targets[2].x);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([1, 4, 6, 7])("three child triangles per cut %i", (cut_levels) => {
  const c = parse({ ...config("A159-4"), cut_levels });
  expect(preflight(c).result?.label).toBe(3 ** cut_levels + " TRIANGLES");
});
test("sorted lift race reuses B099", () =>
  expect(config("B159-1")).toEqual(config("B099-1")));
