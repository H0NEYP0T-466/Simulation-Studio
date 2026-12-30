import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { MergeLab } from "./collection/mergeLab";
import ledger from "./review";
const base = catalog.find((t) => t.id === "fusion")!.defaults;
test.each([271, 272, 273, 274, 275, 276, 277, 278, 279, 280])(
  "B%i conserves drop value and reveals the actual best",
  (id) => {
    const row = ledger.find((r) => r.files.includes("B" + id + "-1"))!;
    const c = parse({
      ...base,
      ...row.settings,
      ...row.presentation,
      seed: 40,
    });
    const w = new World(c),
      m = w.system as MergeLab;
    expect(m).toBeInstanceOf(MergeLab);
    expect(m.emitted).toBe(1);
    w.advance(c.duration * 0.5);
    expect(m.emitted).toBeLessThan(c.count);
    expect(w.result).toBeUndefined();
    w.advance(c.duration);
    expect(m.emitted).toBe(c.count);
    expect(m.merges).toBeGreaterThan(0);
    const values = m.balls.filter((b) => !b.hidden).map((b) => 2 ** b.level!);
    expect(values.length).toBe(c.count - m.merges);
    expect(values.reduce((a, b) => a + b, 0)).toBe(m.total);
    expect(m.best).toBe(Math.max(...values));
    expect(w.result?.label).toBe("BEST " + m.best);
    expect(World.restore(w.serialize()).bodies).toEqual(w.bodies);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("the beaker alternates feeds, rejects unequal ranks and preserves classic routing", () => {
  expect(new World(base).system).not.toBeInstanceOf(MergeLab);
  const w = new World(
    parse({
      ...base,
      fusion_vessel: "Beaker",
      feed_pattern: "Twin",
      min_rank: 2,
      max_rank: 2,
    }),
  );
  const m = w.system as MergeLab;
  m.release();
  const [a, b] = m.balls;
  expect(a.x).toBeLessThan(0);
  expect(b.x).toBeGreaterThan(0);
  b.x = a.x + 1;
  b.level = 1;
  m.contact(a, b);
  expect(m.merges).toBe(0);
  b.level = a.level;
  b.x = a.x + 1;
  m.contact(a, b);
  expect(a.level).toBe(3);
  expect(b.hidden).toBe(true);
  expect(m.merges).toBe(1);
});
