import { expect, test } from "vitest";
import { World, catalog, parse } from "./core";
import { RailWave } from "./collection/railWave";

function wave(seed = 115, rounds = 5) {
  const defaults = catalog.find((t) => t.id === "alignment")!.defaults;
  return new World(
    parse({
      ...defaults,
      alignment_mode: "Rail wave",
      seed,
      rounds,
      count: 16,
      radius: 15,
      duration: 7,
    }),
  );
}

test("graded rails cross independently and all lock at the center", () => {
  const w = wave();
  expect(w.system).toBeInstanceOf(RailWave);
  const rows = w.bodies.map((b) => b.y);
  w.advance(1.3);
  expect(new Set(w.bodies.map((b) => Math.round(b.x))).size).toBeGreaterThan(
    10,
  );
  expect(w.result).toBeUndefined();
  w.advance(7);
  expect(w.bodies.map((b) => b.y)).toEqual(rows);
  expect(w.bodies.every((b) => b.x === 0 && b.vx === 0)).toBe(true);
  expect(w.result).toMatchObject({ label: "16 ALIGNED", success: true });
  const hits = w.events.filter((e) => e.kind === "impact");
  expect(hits.length).toBeGreaterThan(20);
  hits.forEach((hit, i) => {
    expect(Math.abs(hit.x)).toBeLessThan(10);
    if (i) expect(hit.time - hits[i - 1].time).toBeGreaterThanOrEqual(0.075);
  });
});

test("seed and round controls alter the wave reproducibly", () => {
  const sample = (seed: number, rounds: number) => {
    const w = wave(seed, rounds);
    w.advance(0.39);
    return w.bodies.map((b) => b.x);
  };
  expect(sample(115, 5)).toEqual(sample(115, 5));
  expect(sample(115, 5)).not.toEqual(sample(116, 5));
  expect(sample(115, 5)).not.toEqual(sample(115, 6));
});
