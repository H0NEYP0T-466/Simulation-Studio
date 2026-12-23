import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { FocalRelay, GravityReactor } from "./collection/orbits";
import { Demolition } from "./collection/courses";
import ledger from "./review.json";
function scene(id: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
test.each([
  "A061-1",
  "A061-3",
  "A062-1",
  "A062-3",
  "B061-1",
  "B061-3",
  "B062-1",
  "B062-3",
])("%s respects local pool limits and resolves from a seeded scene", (id) => {
  const c = scene(id);
  const report = preflight(c);
  expect(report.warnings).toEqual([]);
  expect(report.result?.success).toBe(true);
  expect(report.result!.at).toBeGreaterThan(4);
  expect(() =>
    parse({
      ...c,
      count: catalog.find((t) => t.id === c.template)!.body_limit + 1,
    }),
  ).toThrow();
});
test.each(["B061-1", "B062-3"])(
  "%s travels exactly two semi-major axes per bounce and only splits at F2",
  (id) => {
    const w = new World(scene(id)),
      relay = w.system as FocalRelay;
    const ray = relay.rays[0];
    expect(ray.wall + Math.hypot(ray.x, ray.y + ray.from)).toBeCloseTo(
      2 * relay.major,
      8,
    );
    w.advance((ray.wall + 1) / ray.rate);
    expect(relay.active).toBe(1);
    while (relay.active === 1 && w.time < 2) w.step();
    expect(relay.transits).toBe(1);
    expect(relay.active).toBe(2);
    for (const b of w.bodies.slice(0, 2)) {
      expect(b.x).toBeCloseTo(-Math.sin(relay.spin) * relay.focal, 6);
      expect(b.y).toBeCloseTo(Math.cos(relay.spin) * relay.focal, 6);
    }
    w.advance(10);
    expect(w.score).toBe(relay.active - 1);
    expect(w.events.filter((e) => e.kind === "burst")).toHaveLength(1);
    expect(w.bodies.every((b) => b.hidden)).toBe(!relay.shower);
  },
);
test.each(["A061-3", "A062-3"])(
  "%s regrows from captured particles and keeps a bounded pool",
  (id) => {
    const w = new World(scene(id, 67)),
      system = w.system as GravityReactor;
    const initial = system.pair ? 1 : 4;
    expect(system.active).toBe(initial);
    w.advance(4);
    expect(system.active).toBe(w.score + initial);
    expect(system.active).toBeGreaterThan(initial);
    expect(system.released).toBeUndefined();
    expect(World.restore(w.serialize()).snapshot()).toEqual(w.snapshot());
    w.advance(10);
    expect(w.score).toBe(w.c.count - initial);
    expect(w.bodies.every((b) => b.hidden)).toBe(true);
  },
);
test("a tiny reactor releases without attempting to allocate another body", () => {
  const w = new World({ ...scene("A061-3"), count: 1 });
  w.advance(2);
  expect(w.score).toBe(0);
  expect(w.bodies).toHaveLength(1);
});
test("every brick in the double loop converts to exactly one colored attacker", () => {
  const w = new World(scene("A062-1")),
    system = w.system as Demolition;
  expect(system.initial).toBe(137);
  w.advance(5);
  expect(system.active).toBeGreaterThan(1);
  expect(system.active + system.blocks.length).toBe(138);
  w.advance(10);
  expect(system.blocks).toHaveLength(0);
  expect(system.active).toBe(138);
  expect(system.balls.slice(1).every((b) => b.tint !== undefined)).toBe(true);
});

test.each([
  ["B061-3", 83, 84],
  ["B062-3", 97, 96],
] as const)(
  "transits and population are independent in %s",
  (id, hits, bodies) => {
    const world = new World(scene(id));
    world.advance(10);
    const relay = world.system as FocalRelay;
    expect(relay.transits).toBe(hits);
    expect(world.result?.label).toBe(
      "TRANSITS " + hits + "  •  " + bodies + " / 96",
    );
    expect(relay.active).toBe(bodies);
    expect(world.score).toBe(bodies - 1);
  },
);
