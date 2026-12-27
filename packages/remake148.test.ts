import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { Demolition } from "./collection/courses";
import { Machine } from "./collection/machines";
const defaults = (id: string) => catalog.find((t) => t.id === id)!.defaults;
test.each([13, 40, 148])(
  "hourglass converts every brick into a shot, seed %i",
  (seed) => {
    const c = parse({
      ...defaults("brick"),
      brick_shape: "Hourglass",
      wall_mode: "Convert",
      tiles: 17,
      count: 162,
      radius: 7,
      speed: 2.1,
      duration: 9,
      seed,
    });
    const w = new World(c),
      s = w.system as Demolition;
    expect(s.initial).toBe(161);
    expect(s.blocks.filter((b) => b.y === 0)).toHaveLength(1);
    w.advance(4);
    expect(s.active + s.blocks.length).toBe(162);
    w.advance(c.duration);
    expect(w.result?.label).toBe("ALL CLEAR");
    expect(s.active).toBe(162);
    expect(preflight(c).warnings).toEqual([]);
  },
  15000,
);
test.each([13, 40, 149])(
  "three openings award the last of eight rings to its crosser, seed %i",
  (seed) => {
    const c = parse({
      ...defaults("ring_points"),
      seed,
      last_ring: true,
      ring_value: "Single",
      count: 3,
      rings: 8,
      speed: 1.4,
      radius: 11,
      gravity: 0,
      gap: 36,
      ring_gaps: 3,
      duration: 9,
    });
    const w = new World(c),
      s = w.system as Machine;
    expect(s.gate(0).amount).toBe(3);
    w.advance(c.duration);
    expect(w.result?.label).toContain("FIRST OUT");
    expect(s.points.reduce((a, b) => a + b, 0)).toBe(8);
    expect(w.winner).toBeDefined();
    expect(preflight(c).warnings).toEqual([]);
  },
);
