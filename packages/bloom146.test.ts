import { test, expect } from "vitest";
import { catalog, World, parse, preflight } from "./core";
function scene(petals: number, seed = 146) {
  return parse({
    ...catalog.find((t) => t.id === "strands")!.defaults,
    radial_clock: true,
    count: 48,
    radius: 7,
    speed: 1.4,
    spread: 0.94,
    duration: 8,
    trails: false,
    petals,
    seed,
  });
}
test.each([3, 5, 7])("fixed spokes return with %i petals", (petals) => {
  const c = scene(petals),
    w = new World(c);
  const start = w.bodies.map((b) => Math.hypot(b.x, b.y));
  expect(start).toHaveLength(48);
  expect(
    start.filter((r, i) => r > start[(i + 47) % 48] && r > start[(i + 1) % 48]),
  ).toHaveLength(petals);
  w.advance(2);
  expect(Math.hypot(w.bodies[0].x, w.bodies[0].y)).not.toBeCloseTo(start[0]);
  for (const b of w.bodies)
    expect(
      b.x * Math.sin((2 * Math.PI * b.id) / 48) -
        b.y * Math.cos((2 * Math.PI * b.id) / 48),
    ).toBeCloseTo(0);
  w.advance(c.duration);
  for (const b of w.bodies)
    expect(Math.hypot(b.x, b.y)).toBeCloseTo(start[b.id]);
  expect(w.result?.label).toBe(petals + " PETALS");
  expect(preflight(c).warnings).toEqual([]);
});
test("seeds change the breadth reproducibly", () => {
  const sample = (seed: number) => new World(scene(5, seed)).bodies[3].x;
  expect(sample(41)).toBe(sample(41));
  expect(sample(41)).not.toBeCloseTo(sample(42));
});
