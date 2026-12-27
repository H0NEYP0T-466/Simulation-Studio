import { expect, test } from "vitest";
import { World, catalog, parse } from "./core";
import { PlusArena } from "./collection/pluses";

function arena(center_target = true, arms = 4, mirror_targets = false) {
  const defaults = catalog.find((t) => t.id === "plus_arena")!.defaults;
  return new World(
    parse({
      ...defaults,
      center_target,
      arms,
      mirror_targets,
      count: 267,
      radius: 14,
      speed: 1.7,
    }),
  );
}

test("four targets rock around a fixed plus that can also split a marble", () => {
  const w = arena();
  const s = w.system as PlusArena;
  expect(s.targets).toHaveLength(5);
  const b = w.bodies[0];
  Object.assign(b, { x: 42, y: 0, vx: -300, vy: 0 });
  w.step();
  expect(s.targets[4].ready).toBeGreaterThan(0);
  expect(s.active).toBe(4);
  const positions = [0.2, 0.7, 1.2].map((t) => {
    w.advance(t);
    const [a, b, c, d, center] = s.targets;
    expect(center).toMatchObject({ x: 0, y: 0 });
    expect(Math.hypot(a.x, a.y)).toBeCloseTo(158);
    expect(a.x).toBeCloseTo(b.y);
    expect(c.x).toBeCloseTo(-a.x);
    expect(d.y).toBeCloseTo(-b.y);
    return a.x;
  });
  expect(positions[1]).toBeLessThan(Math.min(positions[0], positions[2]));
});

test("the full chamber bursts and settles after one split per added marble", () => {
  const w = arena();
  w.advance(w.c.duration);
  expect(w.result).toMatchObject({ success: true, label: "NO ROOM LEFT" });
  expect(w.score).toBe(264);
  expect(w.result!.at).toBeGreaterThan(7);
  expect(w.bodies.every((b) => Number.isFinite(b.x) && b.y <= 409)).toBe(true);
});

test("original and mirrored layouts keep their target counts", () => {
  for (const mirror of [false, true]) {
    const w = arena(false, 2, mirror);
    const s = w.system as PlusArena;
    expect(s.targets).toHaveLength(2);
    expect(s.targets[0].x).toBeCloseTo(mirror ? -209 : 146 * Math.cos(-0.75));
  }
});
