import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { CausticBloom, CuspTriplets } from "./collection/cusps";
import { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
import { PaintFlood, BassDrop } from "./collection/arcade";

test.each(["A065-1", "A065-3", "B065-1", "A066-1", "A066-3", "B066-1"])(
  "%s reaches the ending with room for the release",
  (id) => {
    const report = preflight(config(id));
    const at = report.result?.at ?? report.chamber?.burstAt;
    expect(report.warnings).toEqual([]);
    expect(at).toBeGreaterThan(4);
    expect(at).toBeLessThan(9.5);
  },
  20000,
);
test("a cusp launch starts inside the shell and each split meets the outer curve", () => {
  const w = new World(config("B065-1")),
    s = w.system as CausticBloom;
  expect(s.active).toBe(1);
  w.advance(10);
  expect(w.score).toBe(238);
  expect(s.active).toBe(239);
  for (const e of w.events.filter((e) => e.kind === "split")) {
    const a = Math.atan2(e.x, 155 - e.y);
    expect(Math.hypot(e.x, 155 - e.y)).toBeCloseTo(218 * (1 + Math.cos(a)));
  }
  expect(s.balls.every((b) => b.hidden)).toBe(true);
});
test("both tips create a pair, a lobe contact creates none", () => {
  const w = new World(config("B066-1")),
    s = w.system as CuspTriplets;
  const ball = s.balls[0];
  expect(s.active).toBe(6);
  expect(s.rack.length).toBeGreaterThanOrEqual(w.c.count - s.flyers);
  Object.assign(ball, { x: 220, y: s.center });
  s.touch(ball);
  expect(s.active).toBe(6);
  for (const sign of [1, -1]) {
    Object.assign(ball, { x: sign * s.tip, y: 0 });
    s.touch(ball);
    expect(s.active).toBe(6 + 2 * w.score);
    expect(s.balls[s.active - 1].x).toBe(ball.x);
  }
  expect(w.score).toBe(2);
  w.advance(10);
  expect(w.score).toBe(213);
  expect(s.active).toBe(432);
  expect(w.events.filter((e) => e.kind === "burst")).toHaveLength(1);
});
test.each(["B065-1", "B066-1"])(
  "%s has repeatable routes that vary with the seed",
  (id) => {
    const run = (seed: number) => {
      const w = new World(config(id, seed));
      w.advance(2);
      return w.bodies[0].x;
    };
    expect(run(44)).toEqual(run(44));
    expect(run(45)).not.toEqual(run(44));
  },
);
test("three brushes transfer one tile at a time and can tie for first", () => {
  const c = config("A066-1");
  expect(() => parse({ ...c, count: 2 })).toThrow();
  const w = new World(c),
    s = w.system as PaintFlood;
  s.stamp(2, 2, 0);
  s.stamp(2, 2, 2);
  expect(s.totals).toEqual([0, 0, 1]);
  s.totals = [76, 81, 81];
  s.resolve();
  expect(w.result?.label).toContain("DRAW");
  expect(w.winner).toBeUndefined();
  const other = new World(c),
    race = other.system as PaintFlood;
  other.advance(10);
  for (const [i, n] of race.totals.entries())
    expect(other.grid.filter((t) => t === i)).toHaveLength(n);
});
test("the step run reverses after three jumps and plays 16 notes", () => {
  const w = new World(config("A065-1")),
    s = w.system as BassDrop;
  const path = s.pads.map((p) => p.x);
  expect(path[3]).toBeGreaterThan(path[2]);
  expect(path[4]).toBe(path[2]);
  expect(path[6]).toBe(path[0]);
  w.advance(10);
  expect(s.landed).toBe(16);
  expect(w.events.filter((e) => e.kind === "escape")).toHaveLength(16);
});
test.each([
  ["A065-3", 25],
  ["A066-3", 13],
] as const)("%s uses three moving segments per vane plus the hub", (id, n) => {
  const w = new World(config(id)),
    s = w.system as Machine;
  expect(s.active).toBe(1);
  expect(s.bars).toHaveLength(n);
  const before = s.bars[2].x;
  w.advance(0.5);
  expect(s.bars[2].x).not.toBeCloseTo(before);
  expect(World.restore(w.serialize()).snapshot()).toEqual(w.snapshot());
});
