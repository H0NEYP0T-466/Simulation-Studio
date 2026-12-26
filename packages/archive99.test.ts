import { test, expect } from "vitest";
import { World, parse, catalog, preflight } from "./core";
import { flagChoices } from "./collection/quiz";
import { countries, questions } from "./variation";
import type { Machine } from "./collection/machines";
import type { DispatchRace } from "./collection/dispatch";
import type { Puzzle } from "./collection/puzzles";
import ledger from "./review.json";
function scene(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
test("each flag appears once with two distinct distractor designs", () => {
  for (const [seed, answer] of countries.entries()) {
    const options = flagChoices(answer.code, seed, 0);
    expect(options.filter((c) => c.code === answer.code)).toHaveLength(1);
    expect(new Set(options.map((c) => c.design)).size).toBe(3);
  }
  expect(questions(scene("B098-3", 42))).not.toEqual(
    questions(scene("B098-3", 43)),
  );
});
test("elevator schedules serve the same manifest and finish at ground", () => {
  const w = new World(scene("B099-3")),
    d = w.system as DispatchRace;
  for (const car of d.cars) {
    const riders = car.legs.filter((l) => l.to === 0).flatMap((l) => l.group);
    expect(riders.sort()).toEqual([...d.requests].sort());
  }
  w.advance(4);
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(d.cars.map((c) => [c.floor, c.served])).toEqual([
    [0, 12],
    [0, 12],
  ]);
  expect(w.score).toBe(24);
  expect(w.result?.label).toBe("SORTED WINS");
});
test("area illusion scores the count, and the answer varies", () => {
  const winners = new Set<string>();
  for (let seed = 1; seed <= 10; seed++) {
    const w = new World(scene("B097-1", seed));
    const [a, b] = (w.system as Puzzle).groups;
    w.advance(10);
    const winner = a > b ? "A" : "B";
    expect(w.result?.label).toBe(winner + " WINS  " + a + " / " + b);
    winners.add(winner);
  }
  expect(winners.size).toBe(2);
});
test("rotor fixtures change collision surfaces and hinged ones move", () => {
  for (const [cut, n, moving] of [
    ["A096-3", 38, true],
    ["A097-3", 48, false],
    ["A098-3", 40, true],
    ["A099-3", 36, false],
  ] as const) {
    const w = new World(scene(cut)),
      m = w.system as Machine;
    const bars = () => m.bars.filter((b) => b.index === 2 && b.r <= 4);
    const before = bars();
    expect(before.length, cut).toBe(n);
    w.advance(0.3);
    expect(JSON.stringify(bars()) !== JSON.stringify(before), cut).toBe(moving);
    w.advance(10);
    expect(m.chamber?.burstAt, cut).toBeGreaterThan(0);
  }
}, 60000);
test("arcade counters and contrast reveal resolve by the deadline", () => {
  for (const [cut, value] of [
    ["A096-4", 21],
    ["A097-4", 63],
    ["A098-4", 20],
    ["A099-4", 13],
    ["B096-3", 1],
  ] as const) {
    const r = preflight(scene(cut));
    expect(r.warnings, cut).toEqual([]);
    expect(r.score, cut).toBe(value);
  }
});
