import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { PlusArena } from "./collection/pluses";
const defaults = catalog.find((t) => t.id === "plus_arena")!.defaults;
const config = (seed: number, arms = 2) =>
  parse({
    ...defaults,
    nested_targets: true,
    arms,
    starters: 4,
    radius: 12,
    count: 302,
    speed: 1.4,
    seed,
  });
test.each([2, 5, 12])(
  "nested plus tracks keep opposite velocities with %i targets",
  (arms) => {
    const w = new World(config(145, arms)),
      s = w.system as PlusArena;
    expect(s.targets.length).toBe(arms);
    const before = s.targets.map((p) => ({ ...p }));
    w.advance(0.1);
    s.targets.forEach((p, i) => {
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(i % 2 ? 79 : 188);
      expect(Math.sign(before[i].x * p.y - before[i].y * p.x)).toBe(
        i % 2 ? -1 : 1,
      );
    });
  },
);
test.each([13, 40, 41, 42, 145])(
  "two moving pluses fill the chamber by impact, seed %i",
  (seed) => {
    const r = preflight(config(seed));
    expect(r.warnings).toEqual([]);
    expect(r.result).toMatchObject({ success: true, label: "NO ROOM LEFT" });
    expect(r.score).toBe(298);
    expect(r.result!.at).toBeGreaterThan(6);
  },
  15000,
);
