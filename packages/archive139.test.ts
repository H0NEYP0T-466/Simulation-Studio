import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { ArchBuilder } from "./collection/archBuilder";
import { RibbonEngine } from "./collection/ribbonEngine";
import type { Machine } from "./collection/machines";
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
test.each([13, 40, 139])(
  "implosion core grows then bursts, seed %i",
  (seed) => {
    const c = scene("A139-1", seed),
      w = new World(c),
      m = w.system as Machine;
    const initial = Math.max(
      ...m.bars
        .filter((b) => b.x === 0 && b.y === 0 && b.u === 0 && b.v === 0)
        .map((b) => b.r),
    );
    let largest = initial;
    for (let i = 0; i < 80; i++) {
      w.advance((c.duration * i) / 80);
      largest = Math.max(
        largest,
        ...m.bars
          .filter((b) => b.x === 0 && b.y === 0 && b.u === 0 && b.v === 0)
          .map((b) => b.r),
      );
    }
    expect(largest).toBeGreaterThan(initial);
    w.advance(c.duration);
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(m.active).toBe(c.count);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([16, 30, 40])("ribbon connects %i seeded beads", (count) => {
  const c = { ...scene("A139-2", 40), count },
    w = new World(c),
    s = w.system as RibbonEngine;
  expect(w.system).toBeInstanceOf(RibbonEngine);
  const x = s.balls[0].x,
    y = s.balls[0].y;
  w.advance(c.duration * 0.3);
  expect(s.balls[0].x).toBeCloseTo(x);
  expect(s.balls[0].y).not.toBeCloseTo(y);
  w.advance(c.duration);
  expect(w.result?.success).toBe(true);
});
test.each([7, 11, 15])(
  "support stays until all %i wedge stones seat",
  (count) => {
    const c = { ...scene("A139-4", 40), count };
    const w = new World(c),
      s = w.system as ArchBuilder;
    w.advance(c.duration * 0.55);
    expect(s.seated).toBeLessThan(s.pieces);
    expect(s.supportDrop).toBe(0);
    w.advance(c.duration * 0.77);
    expect(s.seated).toBe(count);
    expect(s.supportDrop).toBe(0);
    w.advance(c.duration);
    expect(s.supportDrop).toBeGreaterThan(250);
    expect(w.result?.success).toBe(true);
  },
);
test("B139 is the existing sorted versus mixed dispatch recipe", () => {
  const c = scene("B139-1", 40);
  expect(c.dispatch_mode).toBe("Dispatch");
  expect(c.count).toBe(12);
  expect(preflight(c).warnings).toEqual([]);
});
