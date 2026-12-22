import { expect, test } from "vitest";
import { World, catalog, parse } from "./core";
import { SilkLoop, SunReel, MergeGrid } from "./collection/folds";
import { Resonator } from "./collection/resonator";
import { ReturnFlow } from "./collection/returnFlow";
import { Machine } from "./collection/machines";
import { insideFan } from "./collection/sifters";

function run(id: string, seed = 42) {
  return new World(
    parse({ ...catalog.find((t) => t.id === id)!.defaults, seed }),
  );
}
test("a coprime stride visits every pin and returns to the first one", () => {
  const strides = new Set<number>();
  for (const seed of [42, 43, 44, 45]) {
    const w = run("silk_loop", seed),
      s = w.system as SilkLoop;
    strides.add(s.stride);
    expect(new Set(s.pins.map((p) => p.x + "," + p.y)).size).toBe(90);
    w.advance(8);
    expect(w.score).toBeLessThan(90);
    w.advance(9);
    expect(w.score).toBe(90);
    expect(w.bodies[0]).toMatchObject(s.pins[0]);
  }
  expect(strides.size).toBeGreaterThan(1);
});
test("orbiting stars come back to the necklace once in seeded order", () => {
  const w = run("sun_reel"),
    s = w.system as SunReel;
  expect(s.order).not.toEqual((run("sun_reel", 43).system as SunReel).order);
  w.advance(0.4);
  expect(w.score).toBe(0);
  expect(
    Math.hypot(w.bodies[s.order[0]].x, w.bodies[s.order[0]].y),
  ).toBeLessThan(272);
  w.advance(5);
  expect(w.bodies.filter((b) => b.level)).toHaveLength(w.score);
  w.advance(10);
  expect(w.score).toBe(12);
  for (const b of w.bodies) expect(Math.hypot(b.x, b.y)).toBeCloseTo(67);
});
test("each fold halves the live grid and preserves its sum", () => {
  const w = run("merge_grid"),
    s = w.system as MergeGrid;
  expect(new Set(s.axes).size).toBe(2);
  for (let i = 0; i <= 5; i++) {
    w.advance((8.6 * i) / 5 + 0.1);
    const live = w.bodies.filter((b) => !b.hidden);
    expect(live).toHaveLength(32 >> i);
    expect(live.reduce((n, b) => n + Number(b.mark), 0)).toBe(64);
  }
  expect(w.score).toBe(31);
  expect(w.bodies[0]).toMatchObject({ x: 0, y: 0, mark: "64" });
});
test.each(["spiral_resonator", "binary_resonator"])(
  "%s requires crossings and a full pool before collapse",
  (id) => {
    const w = run(id),
      s = w.system as Resonator;
    for (const b of s.balls) b.ready = 2;
    w.advance(1);
    expect(w.score).toBe(0);
    w.advance(4);
    expect(w.score).toBeGreaterThan(0);
    expect(s.active).toBe(w.score + s.initial);
    w.advance(10);
    expect(s.active).toBe(w.c.count);
    expect(s.balls.every((b) => b.hidden)).toBe(true);
    expect(w.events.filter((e) => e.kind === "burst")).toHaveLength(1);
    expect(w.result!.at).toBeGreaterThan(s.collapse!);
  },
);
test.each(["cone_fountain", "screw_return"])(
  "%s tracks reservoir arrivals separately from splits",
  (id) => {
    const w = run(id),
      s = w.system as ReturnFlow;
    w.advance(3);
    expect(s.active).toBeGreaterThan(s.initial);
    expect(s.eruption).toBeUndefined();
    expect(s.active).toBeLessThan(w.c.count);
    w.advance(10);
    expect(s.bins[0] + s.bins[1]).toBe(w.c.count);
    expect(Math.min(...s.bins)).toBeGreaterThan(0);
    expect(w.score).toBe(w.c.count - s.initial);
    expect(w.result!.at).toBeGreaterThan(s.eruption!);
    expect(World.restore(w.serialize()).snapshot()).toEqual(w.snapshot());
  },
);
test("fan interiors are solid and sliding heads change reach", () => {
  const w = run("sector_trap"),
    m = w.system as Machine;
  const blade = m.bars[5],
    b = m.balls[0];
  b.x = blade.u / 2;
  b.y = blade.v / 2;
  expect(insideFan(m, b.x, b.y, b)).toBe(true);
  expect(insideFan(m, b.x, b.y)).toBe(false);
  const p = run("piston_cross"),
    cross = p.system as Machine;
  const reach = () => Math.hypot(cross.bars[0].u, cross.bars[0].v);
  const before = reach();
  p.advance(0.4);
  expect(Math.abs(reach() - before)).toBeGreaterThan(30);
});
