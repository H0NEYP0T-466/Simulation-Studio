import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Machine } from "./collection/machines";
import type { Demolition } from "./collection/courses";
import { NeonSign } from "./collection/neonSign";
import { PivotChain } from "./collection/pivot";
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
test.each([13, 40, 141])(
  "pollination stage creates purple mix and bursts, seed %i",
  (seed) => {
    const c = scene("A141-1", seed),
      w = new World(c),
      m = w.system as Machine;
    expect(m.chamber?.pollination).toBe(true);
    w.advance(c.duration);
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(m.balls.some((b) => b.tint === 2)).toBe(true);
  },
);
test.each([13, 40, 141])(
  "hexagon preserves 131 bricks and recruitment, seed %i",
  (seed) => {
    const c = scene("A141-2", seed),
      w = new World(c),
      s = w.system as Demolition;
    expect(s.initial).toBe(131);
    w.advance(c.duration / 2);
    expect(w.score + s.blocks.length).toBe(131);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(s.blocks).toHaveLength(0);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([2, 3, 6])(
  "neon sign accepts %i steam lines and inscription",
  (arms) => {
    const c = { ...scene("A141-4", 40), arms, inscription: "TEA" },
      w = new World(c),
      s = w.system as NeonSign;
    expect(s.title).toBe("TEA");
    expect(s.steamCount).toBe(arms);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(w.result?.label).toBe("OPEN");
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("reverse drop reaches all 71 pivots", () => {
  const c = scene("B141-1", 40),
    w = new World(c),
    s = w.system as PivotChain;
  expect(s.pivots).toHaveLength(71);
  w.advance(c.duration);
  expect(w.score).toBe(71);
  expect(w.result?.success).toBe(true);
});
