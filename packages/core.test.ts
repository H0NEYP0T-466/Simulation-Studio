import { test, expect } from "vitest";
import { World, catalog, parse, preflight, reflect } from "./core";
import { lengthFor } from "./mechanics";
test("normal reflection conserves tangent and damps normal", () => {
  const b = new World(catalog[0].defaults).bodies[0];
  b.vx = 10;
  b.vy = 3;
  reflect(b, 1, 0, 0.8);
  expect([b.vx, b.vy]).toEqual([-8, 3]);
});
for (const t of catalog) {
  // Each swarm replay checks millions of contact pairs across two frame schedules.
  const swarm = ["infection", "rps", "fusion", "absorb"].includes(t.id);
  test(
    t.id + " is repeatable across frame schedules",
    () => {
      const c = parse(t.defaults),
        a = new World(c),
        b = new World({ ...c, fps: 60 });
      a.advance(5);
      for (let i = 0; i <= 300; i++) b.advance(i / 60);
      expect(a.bodies).toEqual(b.bodies);
      expect(a.events).toEqual(b.events);
      expect(a.events.length).toBeGreaterThan(1);
      expect(a.bodies.length).toBe(c.count);
      expect(a.bodies.every((x) => x.trail.length <= 20)).toBeTruthy();
      if (c.template === "peg_race") expect(a.winner).toBeDefined();
      if (c.template === "escape_circle" || c.template === "vortex")
        expect(a.score).toBeGreaterThan(0);
      if (c.template === "territory")
        expect(a.score).toBe(a.grid.filter((v) => !v).length);
      if (c.template === "pendulum")
        for (const body of a.bodies)
          expect(Math.hypot(body.x, body.y + 255)).toBeCloseTo(
            lengthFor(a, body.id),
          );
    },
    swarm ? 30000 : 5000,
  );
}
test("100 configurations pass the trajectory guard", () => {
  for (let seed = 0; seed < 100; seed++) {
    const c = parse({
      ...catalog[seed % catalog.length].defaults,
      seed,
      count: 1 + seed,
      duration: 3,
    });
    expect(preflight(c).steps).toBe(720);
  }
}, 30000);
test("reject unknown code fields and size bombs", () => {
  for (const change of [
    { script: "evil" },
    { width: 999 },
    { count: 101 },
    { fps: 99 },
    { version: "2" },
  ])
    expect(() => parse({ ...catalog[0].defaults, ...change })).toThrow();
});
test("lifecycle notifications and replay snapshots", () => {
  const kinds: string[] = [];
  const w = new World({ ...catalog[0].defaults, duration: 2 }, (e) =>
    kinds.push(e.kind),
  );
  w.advance(0.81);
  expect(World.restore(w.serialize()).snapshot()).toEqual(w.snapshot());
  w.advance(4);
  expect(kinds).toContain("spawn");
  expect(kinds.at(-1)).toBe("end");
  w.dispose();
  expect(w.listeners.size + w.bodies.length).toBe(0);
});
