import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import { RailWave } from "./collection/railWave";

const defaults = (id: string) => catalog.find((t) => t.id === id)!.defaults;
const shells = (seed: number) =>
  parse({
    ...defaults("nested_escape"),
    shell_layout: "Opposed",
    count: 1,
    rings: 14,
    radius: 11,
    gap: 60,
    gravity: 0,
    speed: 1.6,
    seed,
  });
const waves = (seed: number) =>
  parse({
    ...defaults("alignment"),
    alignment_mode: "Two currents",
    count: 18,
    radius: 15,
    rounds: 6,
    trails: true,
    seed,
  });

test("two gaps rotate clockwise at increasing rates and all 14 shells break", () => {
  const w = new World(shells(121));
  const s = w.system as Machine;
  expect(s.label).toBe("14 RINGS LEFT");
  const inner = s.gate(0),
    outer = s.gate(13);
  expect(inner.amount).toBe(2);
  expect(outer.amount).toBe(2);
  expect(inner.gap).toBeCloseTo(Math.PI / 6);
  w.advance(1);
  expect(s.gate(0).angle - inner.angle).toBeCloseTo(0.72);
  expect(s.gate(13).angle - outer.angle).toBeCloseTo(2.624);
  w.advance(w.c.duration);
  expect(s.openings).toBe(14);
  expect(w.result).toMatchObject({ success: true, label: "ESCAPED" });
});

test("the two groups of nine sliders move in opposition then realign", () => {
  const w = new World(waves(122));
  expect(w.system).toBeInstanceOf(RailWave);
  expect(w.bodies[0].vx).toBeGreaterThan(0);
  w.advance(0.45);
  for (let i = 0; i < 9; i++)
    expect(w.bodies[i].x).toBeCloseTo(-w.bodies[i + 9].x);
  expect(new Set(w.bodies.map((b) => b.x)).size).toBe(18);
  w.advance(w.c.duration);
  expect(w.bodies.every((b) => b.x === 0)).toBe(true);
  expect(w.result?.success).toBe(true);
});

test.each([1, 13, 42, 121, 122, 809])(
  "both remakes pass preflight with seed %i",
  (seed) => {
    for (const scene of [shells(seed), waves(seed)]) {
      const run = preflight(scene);
      expect(run.warnings).toEqual([]);
      expect(run.result?.success).toBe(true);
    }
  },
);
