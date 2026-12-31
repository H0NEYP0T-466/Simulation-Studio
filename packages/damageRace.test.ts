import { test, expect } from "vitest";
import { parse, World, catalog } from "./core";
import { DamageRace } from "./collection/damageRace";
import review from "./review";
const defaults = catalog.find((t) => t.id === "tile_rivals")!.defaults;
const scene = (settings: object = {}) =>
  parse({
    ...defaults,
    claim_shape: "Damage race",
    duration: 6,
    seed: 42,
    ...settings,
  });
const run = (settings: object = {}) =>
  new World(scene(settings)).system as DamageRace;
test.each([
  ["Fibonacci", [1, 1, 2, 3, 5, 8, 13, 21]],
  ["Double", [1, 2, 4, 8, 16]],
  ["Triple", [1, 3, 9, 27, 81]],
  ["Square", [1, 4, 9, 16, 25]],
  ["Cube", [1, 8, 27, 64, 125]],
  ["Prime square", [1, 4, 9, 25, 49, 121, 169, 289]],
  ["Factorial", [1, 2, 6, 24, 120]],
  ["Combo", [1, 12, 24, 36, 480, 60, 72, 84, 960]],
] as const)("escalating damage for %s", (rule, hits) => {
  expect(run({ damage_rule: rule }).damage.slice(0, hits.length)).toEqual(hits);
});
test("only wall impacts apply damage and excess is discarded", () => {
  const s = run({ first_hp: 2, second_hp: 100, swarm_damage: 10 });
  const b = s.balls[0];
  b.y = -140;
  b.vy = 10000;
  s.moveInLane(b, 0);
  expect(s.lanes[0].hp).toEqual([0, 100, 4329]);
  expect(s.lanes[1].hits).toBe(0);
  s.moveInLane(b, 0);
  expect(s.lanes[0].hits).toBe(1);
});
test("seeded sequence replays exactly", () => {
  const rules = new Set<string>();
  for (let seed = 1; seed <= 8; seed++) {
    const a = run({ damage_rule: "Seeded", seed }),
      b = run({ damage_rule: "Seeded", seed });
    a.w.advance(6);
    b.w.advance(6);
    rules.add(a.rule);
    expect(a.lanes).toEqual(b.lanes);
    expect(a.w.result).toEqual(b.w.result);
  }
  expect(rules.size).toBeGreaterThan(1);
});
test.each(Array.from({ length: 10 }, (_, i) => 351 + i))(
  "A%i finishes on a real strike at its authored settings",
  (i) => {
    const row = review.find((r) => r.files.includes("A" + i + "-2"))!;
    const s = run({ ...row.presentation, ...row.settings });
    s.w.advance(s.c.duration);
    expect(s.w.result?.success).toBe(true);
    expect(s.lanes.some((l) => l.broken === 3)).toBe(true);
  },
);
test("the default pack supports wins by both lanes", () => {
  const winners = new Set<string>();
  for (const row of review.filter(
    (r) => r.settings?.claim_shape === "Damage race",
  )) {
    const s = run({ ...row.settings, seed: 42 });
    s.w.advance(6);
    expect(s.w.result?.at).toBeGreaterThan(3);
    winners.add(s.label === "SWARM WINS" ? "swarm" : "solo");
  }
  expect(winners.size).toBe(2);
});
