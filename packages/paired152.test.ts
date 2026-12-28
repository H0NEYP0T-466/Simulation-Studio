import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { PlusArena } from "./collection/pluses";
const defaults = catalog.find((t) => t.id === "plus_arena")!.defaults;
const config = (seed: number, arms = 4) =>
  parse({
    ...defaults,
    paired_targets: true,
    arms,
    starters: 3,
    radius: 13,
    count: 288,
    speed: 1.4,
    seed,
    duration: 11,
  });
test.each([2, 4, 6])(
  "paired targets keep a constant span across %i targets",
  (arms) => {
    const w = new World(config(152, arms)),
      s = w.system as PlusArena;
    expect(s.targets).toHaveLength(arms);
    const start = s.targets[0].x;
    for (const t of [0, 0.1, 0.4, 1.8]) {
      w.advance(t);
      for (let i = 0; i < arms; i += 2) {
        const a = s.targets[i],
          b = s.targets[i + 1];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(298);
        expect(Math.hypot(a.x, a.y)).toBeLessThan(277);
      }
    }
    expect(s.targets[0].x).not.toBeCloseTo(start);
  },
);
test.each([13, 40, 41, 42, 152])(
  "paired pluses fill the bowl and burst, seed %i",
  (seed) => {
    const r = preflight(config(seed));
    expect(r.warnings).toEqual([]);
    expect(r.result?.label).toBe("NO ROOM LEFT");
    expect(r.score).toBe(285);
    expect(r.result!.at).toBeGreaterThan(6);
  },
  15000,
);
