import { test, expect } from "vitest";
import { World, parse, catalog } from "./core";
import { ForkTree, StarMaze, RingDuel } from "./collection/paths";
import { Machine } from "./collection/machines";
import { HydroLoop } from "./collection/hydro";
import { Demolition } from "./collection/courses";
import { magnet, arcImpact, portal } from "./collection/rotors";
function scene(id: string) {
  return parse(catalog.find((t) => t.id === id)!.defaults);
}

test("each fork doubles the population, nonbinary capacities keep every terminal", () => {
  for (const count of [1, 17, 64, 100, 128]) {
    const w = new World({ ...scene("fork_tree"), count });
    const tree = w.system as ForkTree;
    const counts = [tree.active];
    while (w.time < w.c.duration) {
      w.step();
      if (counts.at(-1) !== tree.active) counts.push(tree.active);
    }
    if (count === 64) expect(counts).toEqual([1, 2, 4, 8, 16, 32, 64]);
    expect(w.score).toBe(count - 1);
    expect(tree.active).toBe(count);
    expect(new Set(w.bodies.map((b) => b.x)).size).toBe(count);
  }
});

test("maze generation connects both starts without walking through a wall", () => {
  for (const tiles of [8, 11, 24]) {
    const w = new World({ ...scene("star_maze"), tiles });
    const m = w.system as StarMaze;
    for (const [i, path] of m.routes.entries()) {
      expect(path[0]).toBe(i ? tiles * tiles - 1 : 0);
      expect(path.at(-1)).toBe(m.goal);
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j];
        expect(m.edges.has(m.edge(a, b))).toBe(true);
        const x = m.point(a),
          y = m.point(b);
        expect(Math.hypot(x.x - y.x, x.y - y.y)).toBeCloseTo(m.pitch);
      }
    }
    w.advance(10);
    expect(w.bodies[w.winner!]).toMatchObject(m.point(m.goal));
    expect(w.score).toBe(1);
    expect((new World(w.c).system as StarMaze).edges).toEqual(m.edges);
    expect(
      (new World({ ...w.c, seed: 43 }).system as StarMaze).edges,
    ).not.toEqual(m.edges);
  }
});

test("outward passage only retires the layer belonging to that team", () => {
  const w = new World(scene("ring_duel")),
    m = w.system as RingDuel;
  const o = m.center(0);
  m.phases[0][0] = Math.PI;
  Object.assign(w.bodies[0], { x: o + m.radius(0), vx: 200, vy: 0 });
  w.step();
  expect(m.hits).toEqual([1, 0]);
  expect(m.cleared).toEqual([0, 0]);
  m.phases[0][0] = 0;
  w.bodies[0].vx = 200;
  w.step();
  expect(m.cleared).toEqual([1, 0]);
  expect(w.score).toBe(1);
  w.advance(10);
  expect(m.cleared[w.winner!]).toBe(w.c.rings);
  expect(m.cleared[1 - w.winner!]).toBeLessThan(w.c.rings);
});

test("broken rind, flesh and seed bricks spawn projectiles of the same color", () => {
  const w = new World(scene("melon_break")),
    m = w.system as Demolition;
  const colors = m.shape.map((b) => b.tone).sort();
  expect(new Set(colors).size).toBe(4);
  w.advance(10);
  expect(m.blocks).toHaveLength(0);
  expect(m.active).toBe(m.initial + 1);
  expect(
    m.balls
      .slice(1, m.active)
      .map((b) => b.tint)
      .sort(),
  ).toEqual(colors);
});

test("the intake feeds a half-turn, then four new marbles per return trip until rupture", () => {
  const w = new World(scene("hydro_loop")),
    m = w.system as HydroLoop;
  const initial = m.angularSpeed;
  let returns = 0;
  while (!w.result && w.time < 10) {
    w.step();
    expect(m.active).toBe(16 + 4 * m.exits);
    if (m.exits !== returns) {
      expect(m.balls.some((b) => b.lane === 2 && b.y === -357)).toBe(true);
      returns++;
    }
  }
  expect(returns).toBe(20);
  expect(m.angularSpeed).toBeGreaterThan(initial);
  expect(w.score).toBe(returns);
  expect(w.events.filter((e) => e.kind === "burst")).toHaveLength(1);
});
test("the poles pull opposite charges in opposite directions and passive studs do not clone", () => {
  const m = new World(scene("pole_motor")).system as Machine;
  const [a, b] = m.balls;
  for (const q of [a, b]) {
    Object.assign(q, { x: 0, y: 95, vx: 0, vy: 0 });
    magnet(m, q);
  }
  expect(a.vx).toBeGreaterThan(0);
  expect(b.vx).toBeCloseTo(-a.vx);
  Object.assign(a, { x: 280, y: 0, vx: 330, vy: 0 });
  m.strike(a, m.bars[0]);
  expect(m.active).toBe(5);
});
test("piston only multiplies at the lit rim and the portal requires a crossing on a lit sector", () => {
  const m = new World(scene("wobble_piston")).system as Machine;
  const b = m.balls[0];
  Object.assign(b, { x: 0, y: 295 });
  arcImpact(m, b);
  expect(m.active).toBe(5);
  Object.assign(b, { x: 295, y: 0 });
  arcImpact(m, b);
  expect(m.active).toBe(6);
  const iris = new World(scene("portal_iris")).system as Machine;
  const a = iris.balls[0];
  Object.assign(a, { x: 112, y: 112 });
  portal(iris, a, 99, 99);
  expect(iris.active).toBe(5);
  Object.assign(a, { x: 152, y: 0 });
  portal(iris, a, 151, 0);
  expect(iris.active).toBe(5);
  portal(iris, a, 143, 0);
  expect(iris.active).toBe(6);
  const q = iris.balls[1];
  Object.assign(q, { x: 143, y: 0 });
  portal(iris, q, 152, 0);
  expect(iris.active).toBe(7);
});
test("teeth on three fixed axles survive release, vanes and spoke hub disappear", () => {
  for (const id of ["gear_cluster", "slot_star", "hub_sweep"]) {
    const w = new World(scene(id)),
      m = w.system as Machine;
    const axles = m.bars.filter((b) => b.r > 48);
    expect(axles).toHaveLength(id === "gear_cluster" ? 3 : 1);
    expect(m.rounded).toBe(id !== "hub_sweep");
    m.chamber!.rupture();
    m.geometry();
    expect(m.bars.length > 0).toBe(id === "gear_cluster");
  }
});
