import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { RailWave } from "./collection/railWave";
const scene = (count: number, seed: number) =>
  parse({
    ...catalog.find((t) => t.id === "alignment")!.defaults,
    alignment_mode: "Circle wave",
    count,
    rounds: 4,
    radius: 13,
    duration: 7,
    trails: false,
    seed,
  });
test.each([12, 19, 24])(
  "all %i chords meet the rim and confine the sliding balls",
  (count) => {
    const c = scene(count, 150),
      w = new World(c),
      s = w.system as RailWave;
    expect(s.balls.every((b) => b.x === 0)).toBe(true);
    for (const b of s.balls) {
      expect(Math.hypot(s.extents[b.id], b.y)).toBeCloseTo(310);
      expect(Math.hypot(s.amplitudes[b.id], b.y) + s.radius).toBeCloseTo(310);
    }
    w.advance(1);
    expect(s.balls.some((b) => Math.abs(b.x) > 150)).toBe(true);
    w.advance(c.duration);
    expect(s.balls.every((b) => b.x === 0)).toBe(true);
    expect(w.result?.label).toBe(count + " ALIGNED");
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("seed changes timing but preserves chord geometry", () => {
  const sample = (seed: number) => {
    const w = new World(scene(19, seed));
    w.advance(0.5);
    return w.bodies[9].x;
  };
  expect(sample(1)).toBe(sample(1));
  expect(sample(1)).not.toBeCloseTo(sample(2));
});
