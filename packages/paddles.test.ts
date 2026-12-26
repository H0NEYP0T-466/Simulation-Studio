import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { Machine } from "./collection/machines";
import { paddleProfile } from "./collection/paddles";
const profiles = ["Straight", "Elbow", "Whirl", "Hook", "Ripple", "Fork"];
for (const id of ["propeller", "blade_bloom", "field_rotor"]) {
  const c = parse(catalog.find((t) => t.id === id)!.defaults);
  test(
    id + " has six different colliders under one set of rules",
    () => {
      const shapes = new Set<string>();
      for (const [i, paddle] of profiles.entries()) {
        const scene = { ...c, paddle, arms: 3, seed: 42 + i };
        const w = new World(scene);
        const bars = (w.system as Machine).bars;
        shapes.add(JSON.stringify(bars));
        const auto = { ...scene, paddle: "Seeded" };
        expect(paddleProfile(auto)).toBe(paddle);
        expect((new World(auto).system as Machine).bars).toEqual(bars);
        const check = preflight(auto);
        expect(check.score, paddle).toBeGreaterThan(1);
        expect(check.chamber?.burstAt, paddle).toBeGreaterThan(0);
        expect(check.warnings, paddle).toEqual([]);
      }
      expect(shapes.size).toBe(6);
    },
    90000,
  );
}
test("one straight diameter, a triple whirl and a four-armed fork share a template", () => {
  const c = parse(catalog.find((t) => t.id === "propeller")!.defaults);
  for (const [arms, paddle, parts] of [
    [2, "Straight", 2],
    [3, "Whirl", 30],
    [4, "Fork", 12],
  ] as const) {
    const w = new World({ ...c, arms, paddle });
    expect((w.system as Machine).bars).toHaveLength(parts);
    w.advance(1);
    expect(World.restore(w.serialize()).bodies).toEqual(w.bodies);
  }
  expect(() => parse({ ...c, paddle: "bad" })).toThrow();
});
