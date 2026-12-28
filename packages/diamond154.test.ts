import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { SquareFrame } from "./collection/squareFrame";
function scene(seed: number, alignment_mode = "Diamond pause") {
  return parse({
    ...catalog.find((t) => t.id === "alignment")!.defaults,
    alignment_mode,
    count: 1,
    radius: 12,
    rounds: 3,
    seed,
    duration: 6,
    trails: false,
  });
}
test.each([13, 40, 154])(
  "diamond sweeps both sides and matches all three coordinates, seed %i",
  (seed) => {
    const c = scene(seed),
      w = new World(c),
      s = w.system as SquareFrame;
    expect(s.diamond).toBe(true);
    expect(s.balls[0].x).toBeLessThan(0);
    w.advance(1.5);
    expect(s.balls[0].x).toBeGreaterThan(0);
    expect(s.scale).toBeGreaterThan(1);
    w.advance(c.duration);
    expect(s.balls[0].x).toBeCloseTo(0);
    expect(s.rotation).toBeCloseTo(0);
    expect(s.scale).toBeCloseTo(1);
    expect(w.result?.label).toBe("PERFECT");
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("original square keeps the center fixed", () => {
  const w = new World(scene(137, "Square frame"));
  w.advance(1.5);
  expect(w.bodies[0].x).toBe(0);
});
