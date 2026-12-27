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
import { flagChoices } from "./collection/quiz";
import { questions } from "./variation";
test("rocking ramps reverse, retain fixed pivots and deliver a full burst", () => {
  const w = new World(scene("A118-1", 11513456)),
    m = w.system as Machine;
  const ramps = () => m.bars.filter((b) => b.index === 1);
  const before = ramps();
  expect(before).toHaveLength(3);
  expect(m.bars.filter((b) => b.index === 0)).toHaveLength(12);
  expect(m.active).toBe(2);
  w.advance(Math.PI / (0.73 * w.c.speed));
  expect(ramps()[0].spin * before[0].spin).toBeLessThan(0);
  for (const b of ramps()) {
    expect(b.vx - (b.spin * (b.v + b.y)) / 2).toBeCloseTo(0);
    expect(b.vy + (b.spin * (b.u + b.x)) / 2).toBeCloseTo(0);
  }
  w.advance(10);
  expect(m.chamber?.burstAt).toBeGreaterThan(0);
  expect(m.active).toBe(96);
}, 30000);
test("B118 shares the flag quiz and can reproduce its three choices", () => {
  const c = scene("B118-3", 11513459);
  expect(c).toEqual(scene("B098-1", c.seed));
  const [answer] = questions(c);
  expect(answer).toBe("it");
  expect(flagChoices(answer, c.seed, 0).map((o) => o.code)).toEqual([
    "it",
    "de",
    "fr",
  ]);
});
