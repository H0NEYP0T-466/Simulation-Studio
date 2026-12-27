import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Machine } from "./collection/machines";
import { PlusArena } from "./collection/pluses";
import { TeaWhale } from "./collection/teaWhale";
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
test.each([13, 40, 138])(
  "compound-color rotor reaches burst with mixed masks, seed %i",
  (seed) => {
    const c = scene("A138-1", seed),
      w = new World(c),
      m = w.system as Machine;
    w.advance(c.duration);
    expect(m.chamber?.compound).toBe(true);
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(
      m.balls.some((b) => ((b.tint ?? 0) & ((b.tint ?? 0) - 1)) !== 0),
    ).toBe(true);
  },
);
test.each([13, 40, 138])(
  "collinear targets increase by hit and burst, seed %i",
  (seed) => {
    const c = scene("A138-2", seed),
      w = new World(c),
      p = w.system as PlusArena;
    expect(p.targets.length).toBe(5);
    const [a, b, d] = p.targets;
    expect((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)).toBeCloseTo(
      0,
    );
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(p.active).toBe(c.count);
  },
);
test.each([0.3, 1, 4])(
  "tea changes color and whale returns at speed %i",
  (speed) => {
    const c = { ...scene("A138-4", 40), speed },
      w = new World(c),
      s = w.system as TeaWhale;
    expect(s.water).toBe(0);
    w.advance(c.duration * 0.46);
    expect(s.water).toBe(1);
    w.advance((c.duration * (s.riseStart + s.riseEnd)) / 2);
    expect(s.jump).toBeCloseTo(0.5, 2);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(s.jump).toBe(1);
  },
);
test("flag variant is the existing seeded nine-column quiz", () => {
  const c = scene("B138-1", 40);
  expect(c.flag_choices).toBe(true);
  expect(c.tiles).toBe(9);
  expect(preflight(c).warnings).toEqual([]);
});
