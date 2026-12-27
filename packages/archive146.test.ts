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
test.each([40, 146])(
  "impacts brighten the six-pin chamber before burst %i",
  (seed) => {
    const c = config("A146-1", seed),
      w = new World(c),
      m = w.system as Machine;
    expect(m.balls[1].tint).toEqual(0);
    w.advance(0.1);
    expect(m.bars.filter((b) => b.index === 2 && b.r === 11)).toHaveLength(6);
    w.advance(c.duration * 0.25);
    expect(m.balls.filter((b) => (b.tint ?? 0) > 0.8).length).toBeLessThan(
      m.active / 2,
    );
    w.advance(c.duration);
    expect(m.balls.filter((b) => (b.tint ?? 0) > 0.7).length).toBeGreaterThan(
      c.count / 2,
    );
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("stacked comparison reveals equal circles", () => {
  const c = config("B146-1", 43),
    w = new World(c);
  expect(c.arms).toBe(8);
  w.advance(c.duration);
  expect(w.result?.label).toBe("SAME SIZE");
});
