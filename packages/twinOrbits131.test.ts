import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { PlusArena } from "./collection/pluses";

const defaults = catalog.find((t) => t.id === "plus_arena")!.defaults;
const config = (seed: number) =>
  parse({
    ...defaults,
    twin_orbits: true,
    arms: 3,
    starters: 6,
    count: 288,
    radius: 13,
    speed: 1.4,
    seed,
  });

test("an inner pair rocks against an outer triangle", () => {
  const w = new World(config(131));
  const s = w.system as PlusArena;
  expect(s.active).toBe(6);
  expect(s.targets).toHaveLength(5);
  const rates: number[] = [];
  for (const t of [0, 0.5, 1.8, 2.5]) {
    w.advance(t);
    const [a, b, c, d, e] = s.targets;
    for (const target of [a, b, c])
      expect(Math.hypot(target.x, target.y)).toBeCloseTo(212);
    expect(a.x + b.x + c.x).toBeCloseTo(0);
    expect(a.y + b.y + c.y).toBeCloseTo(0);
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(85);
    expect(e.x).toBeCloseTo(-d.x);
    expect(e.y).toBeCloseTo(-d.y);
    const angle = Math.atan2(a.y, a.x);
    expect(Math.atan2(d.y, d.x)).toBeCloseTo(0.85 - 1.2 * (angle + 0.72));
    rates.push(angle);
  }
  expect(rates[1]).toBeGreaterThan(rates[0]);
  expect(rates[3]).toBeLessThan(rates[2]);
});

test.each([13, 42, 131])(
  "six starters fill the arena with one child per hit, seed %i",
  (seed) => {
    const run = preflight(config(seed));
    expect(run.warnings).toEqual([]);
    expect(run.score).toBe(282);
    expect(run.result).toMatchObject({ success: true, label: "NO ROOM LEFT" });
    expect(run.result!.at).toBeGreaterThan(6);
  },
  15000,
);

test("the default layout still starts three marbles", () => {
  const w = new World(parse(defaults));
  expect((w.system as PlusArena).active).toBe(3);
});
