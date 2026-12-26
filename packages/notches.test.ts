import { expect, test } from "vitest";
import { World, catalog, parse } from "./core";
import { Notches } from "./collection/notches";

function notches(seed = 116, rounds = 2) {
  const defaults = catalog.find((t) => t.id === "alignment")!.defaults;
  return new World(
    parse({
      ...defaults,
      alignment_mode: "Notches",
      seed,
      rounds,
      count: 3,
      radius: 10,
      duration: 8,
    }),
  );
}

test("each round brings three counter-rotating beads to noon and releases them", () => {
  const w = notches();
  expect(w.system).toBeInstanceOf(Notches);
  const locks: number[] = [];
  for (let i = 0; i < 8 * 24; i++) {
    w.advance(i / 24);
    if (w.system!.label === "PERFECT") {
      if (!locks.length || w.time - locks.at(-1)! > 1) locks.push(w.time);
      expect(w.bodies.map((b) => [Math.abs(b.x), b.y])).toEqual([
        [0, -281],
        [0, -210],
        [0, -139],
      ]);
    }
  }
  expect(locks).toHaveLength(2);
  expect(locks[1] - locks[0]).toBeCloseTo(4);
  expect(w.result).toMatchObject({ label: "PERFECT", success: true });
  expect(w.result!.at).toBeCloseTo(locks[1], 1);
  expect(w.system!.label).toBe("PAUSE");
  expect(w.bodies.map((b) => Math.sign(b.x * b.vy - b.y * b.vx))).toEqual([
    1, -1, 1,
  ]);
});

test("seed and rounds reproducibly change notch positions", () => {
  const sample = (seed: number, rounds: number) =>
    notches(seed, rounds).bodies.map((b) => b.x);
  expect(sample(116, 2)).toEqual(sample(116, 2));
  expect(sample(116, 2)).not.toEqual(sample(118, 2));
  expect(sample(116, 2)).not.toEqual(sample(116, 3));
});
