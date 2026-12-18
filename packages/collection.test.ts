import { test, expect } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import { Demolition } from "./collection/courses";
import { Challenge } from "./collection/challenges";
import { Puzzle } from "./collection/puzzles";

function scene(id: string) {
  return parse(catalog.find((t) => t.id === id)!.defaults);
}
test("every archive recipe has a system and stays inside the trajectory budget", () => {
  for (const t of catalog.filter((t) => t.reference)) {
    const c = parse(t.defaults);
    expect(new World(c).system?.kind).toBe(c.template);
    expect(preflight(c).steps, c.template).toBe(c.duration * 240);
  }
}, 90000);

test("contact splitters enable pooled marbles up to the configured limit", () => {
  for (const id of ["propeller", "scissor", "vice"]) {
    const w = new World(scene(id)),
      machine = w.system as Machine;
    expect(machine.active).toBe(5);
    w.advance(4);
    expect(machine.active).toBeGreaterThan(5);
    expect(machine.balls.filter((b) => !b.hidden)).toHaveLength(machine.active);
    expect(machine.active).toBeLessThanOrEqual(w.c.count);
  }
});
test("brick impacts clear cells and release extra bodies", () => {
  const w = new World(scene("brick"));
  const system = w.system as Demolition;
  w.advance(1.8);
  expect(system.active).toBeGreaterThan(1);
  expect(system.initial - system.blocks.length).toBe(w.score);
});
test("contact-based transformations require proximity", () => {
  for (const id of ["infection", "fusion", "absorb"]) {
    const w = new World({ ...scene(id), count: 2 });
    const [a, b] = w.bodies;
    Object.assign(a, { x: 0, y: 0, vx: 10, vy: 0 });
    Object.assign(b, { x: 100, y: 0, vx: -10, vy: 0 });
    w.step();
    expect(w.score).toBe(0);
    b.x = 10;
    w.step();
    expect(w.score).toBe(1);
  }
});
test("swap reveal names the slot occupied by the original token", () => {
  const w = new World(scene("shell_game")),
    system = w.system as Challenge;
  w.advance(w.c.duration);
  const x = w.bodies[system.marked].x;
  const slot = Math.round((x / 544 + 0.5) * w.c.count + 0.5);
  expect(system.label).toBe("CUP  " + slot);
});
test("reveal transitions replay at the same tick including hidden answers", () => {
  for (const id of ["fit", "flag", "mosaic", "tile_count", "memory"]) {
    const w = new World(scene(id)),
      system = w.system as Puzzle;
    const first = system.pick;
    w.advance(5.2);
    const restored = World.restore(w.serialize()).system as Puzzle;
    expect(restored.pick).toBe(first + 1);
    expect(restored.noise).toEqual(system.noise);
    expect(restored.phase).toBeCloseTo(0.04);
  }
});
test("fountain hides spent droplets even at maximum gravity", () => {
  expect(preflight({ ...scene("fountain"), gravity: 700 }).steps).toBe(2400);
});

test("every kernel pops exactly once and rebounds inside the pan", () => {
  const w = new World({ ...scene("popcorn"), gravity: 1, duration: 40 });
  w.advance(40);
  expect(w.score).toBe(w.c.count);
  for (const b of w.bodies) {
    expect(Math.abs(b.x)).toBeLessThanOrEqual(229);
    expect(b.y).toBeLessThanOrEqual(172);
    expect(b.y).toBeGreaterThan(-286);
  }
});
test("the pop front visits cells in row order, each once per round", () => {
  const w = new World({ ...scene("wrap"), tiles: 8, rounds: 1 });
  w.advance(10);
  const pops = w.events.filter((e) => e.kind === "impact");
  expect(pops).toHaveLength(64);
  expect(pops[1].x).toBeGreaterThan(pops[0].x);
  expect(pops[8].y).toBeGreaterThan(pops[0].y);
});
