import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { Spokes } from "./collection/spokes";

function config(seed = 132) {
  return parse({
    ...catalog.find((t) => t.id === "alignment")!.defaults,
    alignment_mode: "Spokes",
    count: 15,
    radius: 15,
    rounds: 3,
    seed,
    duration: 9,
    trails: false,
  });
}
test("the apparent circle rotates clockwise as each marble slides on a fixed diameter", () => {
  const w = new World(config());
  expect(w.system).toBeInstanceOf(Spokes);
  const start = w.bodies.map((b) => [b.x, b.y]);
  const center = () =>
    w.bodies.reduce(([x, y], b) => [x + b.x / 15, y + b.y / 15], [0, 0]);
  const [x, y] = center();
  expect(Math.hypot(x, y)).toBeCloseTo(142.5);
  for (let i = 1; i <= 12; i++) {
    w.advance((i * w.c.duration) / 12);
    const [u, v] = center();
    const a = (i * Math.PI) / 2;
    expect(u).toBeCloseTo(x * Math.cos(a) - y * Math.sin(a), 0);
    expect(v).toBeCloseTo(x * Math.sin(a) + y * Math.cos(a), 0);
    for (const b of w.bodies) {
      const theta = (b.id * Math.PI) / 15;
      expect(b.x * Math.sin(theta) - b.y * Math.cos(theta)).toBeCloseTo(0);
      expect(Math.hypot(b.x - u, b.y - v)).toBeCloseTo(142.5);
      if (i === 12) {
        expect(b.x).toBeCloseTo(start[b.id][0]);
        expect(b.y).toBeCloseTo(start[b.id][1]);
      }
    }
  }
  expect(w.result?.success).toBe(true);
});
test.each([13, 132, 999])("spokes passes preflight for seed %i", (seed) => {
  expect(preflight(config(seed)).warnings).toEqual([]);
});
