import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { Demolition } from "./collection/courses";
const scene = (seed: number, tiles = 17) =>
  parse({
    ...catalog.find((t) => t.id === "tile_rivals")!.defaults,
    claim_shape: "Barbell",
    count: 99,
    radius: 7,
    speed: 2,
    duration: 10,
    tiles,
    seed,
  });
test.each([13, 40, 155])(
  "barbell awards every brick to the striking side, seed %i",
  (seed) => {
    const c = scene(seed),
      w = new World(c),
      s = w.system as Demolition;
    expect(s.initial).toBe(97);
    expect(s.blocks.filter((b) => b.y === 90)).toHaveLength(6);
    expect(s.active).toBe(2);
    w.advance(c.duration);
    expect(s.active).toBe(99);
    expect(s.teams[0] + s.teams[1]).toBe(97);
    for (const side of [0, 1])
      expect(s.balls.filter((b) => b.tint === side)).toHaveLength(
        s.teams[side] + 1,
      );
    expect(w.winner).toBe(s.teams[0] > s.teams[1] ? 0 : 1);
    expect(preflight(c).warnings).toEqual([]);
  },
  15000,
);
test.each([8, 12, 19, 24])("barbell stays symmetric at %i columns", (tiles) => {
  const s = new World(scene(40, tiles)).system as Demolition;
  expect(s.blocks.filter((b) => !b.y)).toHaveLength(tiles);
  for (const b of s.blocks)
    expect(
      s.blocks.some((q) => Math.abs(b.x + q.x) < 1e-7 && q.y === -b.y),
    ).toBe(true);
});
