import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Machine } from "./collection/machines";
import { ElevatorGuess } from "./collection/elevatorGuess";
import { TwistedLadder } from "./collection/twistedLadder";
import ledger from "./review.json";
function scene(ref: string, seed: number) {
  const r = ledger.find((row) => row.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === r.template)!.defaults,
    ...r.settings,
    ...r.presentation,
    seed,
  });
}
test.each([13, 40, 136])("dipole rotor reaches the burst, seed %i", (seed) => {
  const c = scene("A136-1", seed),
    w = new World(c),
    m = w.system as Machine;
  expect(m.chamber?.dipole).toBe(true);
  w.advance(c.duration);
  expect(m.chamber?.burstAt).not.toBeNull();
  expect(m.active).toBe(c.count);
  expect(new Set(m.balls.map((b) => b.tint))).toEqual(new Set([0, 1]));
  expect(preflight(c).warnings).toEqual([]);
});
test("dipole attraction and repulsion act symmetrically", () => {
  const w = new World(scene("A136-1", 40)),
    m = w.system as Machine;
  m.active = 2;
  const [a, b] = m.balls;
  Object.assign(a, { x: -15, y: 0, vx: 0, vy: 0, tint: 0 });
  Object.assign(b, { x: 15, y: 0, vx: 0, vy: 0, tint: 1 });
  m.chamber!.cohere();
  expect(a.vx).toBeGreaterThan(0);
  expect(a.vx + b.vx).toBeCloseTo(0);
  a.vx = b.vx = 0;
  b.tint = 0;
  m.chamber!.cohere();
  expect(a.vx).toBeLessThan(0);
  expect(a.vx + b.vx).toBeCloseTo(0);
});
test.each([8, 16, 26])(
  "twisted ladder aligns all %i configurable rungs",
  (count) => {
    const c = { ...scene("A136-2", 40), count },
      w = new World(c),
      s = w.system as TwistedLadder;
    const ends = Array.from({ length: count }, (_, i) => s.endpoints(i).x);
    w.advance(c.duration * 0.4);
    expect(s.endpoints(count - 1).x).not.toBeCloseTo(ends[count - 1]);
    w.advance(c.duration);
    expect(s.rungCount).toBe(count);
    expect(ends.every((x, i) => Math.abs(x - s.endpoints(i).x) < 0.001)).toBe(
      true,
    );
    expect(w.result?.success).toBe(true);
  },
);
test.each([13, 40, 136])(
  "seeded independent clocks reveal precisely one elevator, seed %i",
  (seed) => {
    const c = scene("A136-4", seed),
      w = new World(c),
      s = w.system as ElevatorGuess;
    expect(s.numbers).toEqual([8, 10, 12]);
    w.advance(c.duration * 0.5);
    expect(s.numbers.every((n) => n > 0)).toBe(true);
    w.advance(c.duration);
    expect(s.numbers.filter((n) => n === 0)).toHaveLength(1);
    expect(s.numbers[s.winningDoor]).toBe(0);
    expect(w.result?.success).toBe(true);
    expect(w.result?.label).toContain(String.fromCharCode(65 + s.winningDoor));
    const replay = new World(c);
    expect((replay.system as ElevatorGuess).winningDoor).toBe(s.winningDoor);
  },
);
test("elevator accepts different number of doors and countdown length", () => {
  const c = { ...scene("A136-4", 202), arms: 5, rounds: 16 },
    w = new World(c),
    s = w.system as ElevatorGuess;
  expect(s.numbers).toEqual([8, 10, 12, 14, 16]);
  w.advance(c.duration);
  expect(s.numbers.filter((n) => n === 0)).toHaveLength(1);
});
test("B136 reuses the prior radial gauge recipe", () => {
  const c = scene("B136-1", 40),
    w = new World(c);
  expect(c.radial_gauge).toBe(true);
  w.advance(c.duration);
  expect(w.result?.success).toBe(true);
});
