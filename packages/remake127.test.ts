import { expect, test } from "vitest";
import { World, parse, catalog, preflight } from "./core";
import { Corner } from "./collection/corner";
import { Demolition } from "./collection/courses";

const defaults = (id: string) => catalog.find((t) => t.id === id)!.defaults;
const corner = (seed: number) =>
  parse({
    ...defaults("alignment"),
    alignment_mode: "Corner",
    count: 1,
    rounds: 3,
    duration: 7,
    seed,
  });
const clover = (seed: number) =>
  parse({
    ...defaults("brick"),
    brick_shape: "Clover",
    wall_mode: "Convert",
    tiles: 13,
    count: 142,
    radius: 8,
    speed: 2.1,
    duration: 10,
    seed,
  });

test("the last square fits the open corner on both passes and leaves again", () => {
  const w = new World(corner(126));
  const s = w.system as Corner;
  expect(s).toBeInstanceOf(Corner);
  let fits = 0;
  for (let i = 0; i < 7 * 24; i++) {
    const old = s.label;
    w.advance(i / 24);
    if (s.label === "PERFECT") {
      if (old !== "PERFECT") fits++;
      expect(w.bodies[0]).toMatchObject({ x: 105, y: 105 });
      expect(s.rotation).toBeCloseTo(0);
    }
  }
  expect(fits).toBe(6);
  expect(s.label).toBe("PAUSE");
  expect(w.result?.success).toBe(true);
});

test("the 141 clover bricks release matching marbles one hit at a time", () => {
  const w = new World(clover(127));
  const s = w.system as Demolition;
  expect(s.label).toBe("141 LEFT");
  const rows = [...new Set(s.blocks.map((b) => b.y))];
  expect(rows.map((y) => s.blocks.filter((b) => b.y === y).length)).toEqual([
    8, 12, 12, 12, 13, 11, 5, 11, 13, 12, 12, 12, 8,
  ]);
  expect(s.blocks.every((b) => b.hp === 1)).toBe(true);
  w.advance(4);
  expect(s.active).toBeGreaterThan(1);
  expect(s.active + s.blocks.length).toBe(142);
  w.advance(10);
  expect(w.result?.label).toBe("ALL CLEAR");
  expect(
    s.balls
      .slice(1)
      .map((b) => b.tint)
      .sort(),
  ).toEqual(s.shape.map((b) => b.tone).sort());
});

test.each([13, 42, 126, 127])(
  "both remakes pass preflight at seed %i",
  (seed) => {
    for (const c of [corner(seed), clover(seed)])
      expect(preflight(c).warnings).toEqual([]);
  },
  15000,
);
