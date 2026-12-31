import { test, expect } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { SquareEscape } from "./collection/squareEscape";
import ledger from "./review";

const defaults = catalog.find((t) => t.id === "square_escape")!.defaults;
const cases = Array.from({ length: 20 }, (_, i) => [
  241 + i,
  [1, 2, 1, 3, 1, 2, 1, 2, 1, 2, 1, 1, 3, 2, 1, 3, 1, 2, 3, 2][i],
  [0, 1, 11, 2, 5, 2, 7, 2, 5, 8, 10, 4, 9, 2, 4, 9, 17, 5, 18, 0][i],
]);
test.each(cases)(
  "A%i reproduces its drains, pegs and replacement tally",
  (i, slots, pegs) => {
    const recipe = ledger.find((row) => row.files.includes("A" + i + "-2"))!;
    const c = parse({
      ...defaults,
      ...recipe.settings,
      ...recipe.presentation,
      seed: 40,
    });
    const w = new World(c),
      system = w.system as SquareEscape;
    expect(system.slots).toHaveLength(slots);
    expect(system.pegs).toHaveLength(pegs);
    expect(system.active).toBe(1);
    w.advance(c.duration * 0.5);
    expect(system.active).toBeGreaterThan(1);
    expect(system.active).toBe(1 + w.score * (c.escape_yield - 1));
    expect(w.result).toBeUndefined();
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(system.active).toBe(c.count);
    expect(w.score).toBe(Math.ceil((c.count - 1) / (c.escape_yield - 1)));
    expect(w.result!.at).toBeLessThan(c.duration - 0.4);
  },
);
test("only a crossing awards a group, and a short last group is capped", () => {
  const w = new World(
    parse({ ...defaults, count: 5, escape_yield: 4, starters: 1 }),
  );
  const s = w.system as SquareEscape;
  const b = w.bodies[0];
  const [left, right] = s.slots[0];
  Object.assign(b, { x: left + 1, y: 275, vy: 300, vx: 0 });
  s.advanceBall(b, 1 / 240);
  expect(b.vy).toBeLessThan(0);
  expect(s.active).toBe(1);
  for (const active of [4, 5]) {
    Object.assign(b, { x: (left + right) / 2, y: 275, vy: 300, vx: 0 });
    s.advanceBall(b, 1 / 240);
    expect(s.active).toBe(active);
  }
});
test("escape controls validate and replay", () => {
  expect(() => parse({ ...defaults, escape_yield: 1 })).toThrow();
  expect(() => parse({ ...defaults, drain_layout: "unknown" })).toThrow();
  const c = parse({ ...defaults, seed: 42 });
  expect(preflight(c).warnings).toEqual([]);
  const w = new World(c);
  w.advance(c.duration * 0.4);
  const replay = World.restore(w.serialize());
  expect(replay.bodies).toEqual(w.bodies);
  expect(new World({ ...c, seed: 41 }).bodies[0].x).not.toBe(
    new World(c).bodies[0].x,
  );
});

test("each of four sliding exits is finite, disjoint and pays out", () => {
  const w = new World(
    parse({ ...defaults, drain_count: 4, escape_yield: 3, starters: 1 }),
  );
  const system = w.system as SquareEscape;
  expect(system.slots).toHaveLength(4);
  let last = -282;
  for (const [l, u] of system.slots) {
    expect(l).toBeGreaterThanOrEqual(last);
    expect(u).toBeLessThanOrEqual(282);
    expect(u - l).toBeGreaterThan(2 * w.c.radius);
    last = u;
    const b = w.bodies[0];
    Object.assign(b, { x: (l + u) / 2, y: 275, vy: 300, vx: 0 });
    system.advanceBall(b, 1 / 240);
  }
  expect(system.active).toBe(9);
});

test("overflow reset restores the starting drop after filling from real exits", () => {
  const row = ledger.find((r) => r.files.includes("Aext-21"))!;
  const c = parse({
    ...defaults,
    ...row.settings,
    ...row.presentation,
    seed: 40,
    duration: 6,
  });
  const w = new World(c),
    system = w.system as SquareEscape;
  w.advance(3);
  expect(system.active).toBeGreaterThan(c.starters);
  w.advance(6);
  expect(w.result?.label).toBe("RESET AT " + c.count);
  expect(system.active).toBe(c.starters);
  expect(w.bodies.filter((b) => !b.hidden)).toHaveLength(c.starters);
  expect(system.fullAt).toBeUndefined();
});
