import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { StarBounce } from "./collection/starBounce";
test.each([1, 42, 153])(
  "rainbow net stretches and launches the star for seed %i",
  (seed) => {
    const c = parse({
      ...catalog.find((t) => t.id === "star_catch")!.defaults,
      star_bounce: true,
      seed,
      duration: 8,
    });
    const w = new World(c),
      s = w.system as StarBounce,
      b = w.bodies[0];
    expect(s).toBeInstanceOf(StarBounce);
    expect(s.hit).toBe(false);
    const start = b.x;
    w.advance(4);
    expect(s.hit).toBe(true);
    expect(s.sag).toBeGreaterThan(s.rest);
    expect(b.y + s.radius * 0.82).toBeCloseTo(s.surface(b.x));
    expect(s.released).toBe(false);
    w.advance(8);
    expect(b.x).toBeCloseTo(-start);
    expect(s.sag).toBeCloseTo(s.rest);
    expect(s.released).toBe(true);
    expect(w.result?.label).toBe("STAR LAUNCHED");
    expect(preflight(c).warnings).toEqual([]);
  },
);
