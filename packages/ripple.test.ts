import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Fanout } from "./collection/fanout";
import { Machine } from "./collection/machines";
import { RippleGates } from "./collection/ripple";
import { Demolition, Swarm } from "./collection/courses";
import ledger from "./review.json";
function config(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}

test.each([
  "A069-1",
  "A069-3",
  "B069-1",
  "B069-3",
  "A070-1",
  "A070-3",
  "B070-1",
  "B070-3",
])(
  "%s resolves before the end",
  (id) => {
    const p = preflight(config(id));
    expect(p.warnings).toEqual([]);
    const at = p.result?.at ?? p.chamber?.burstAt;
    expect(at).toBeGreaterThan(4);
    expect(at).toBeLessThan(9.5);
  },
  20000,
);
test("the ring preserves 128 through every merge", () => {
  const w = new World(config("A069-1"));
  const radii = w.bodies.map((b) => Math.hypot(b.x, b.y));
  expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(0.001);
  for (let t = 1; t <= 10; t++) {
    w.advance(t);
    const total = w.bodies.reduce(
      (sum, b) => sum + (b.hidden ? 0 : Number(b.mark)),
      0,
    );
    expect(total).toBe(128);
  }
  expect(w.score).toBe(63);
  expect(w.bodies[0].mark).toBe("128");
});
test("switching field changes acceleration without changing the starting body or blades", () => {
  const dip = new World(config("A069-3")),
    tor = new World(config("A070-3"));
  for (const w of [dip, tor]) {
    const m = w.system as Machine;
    expect(m.active).toBe(1);
    expect(m.bars).toHaveLength(9);
  }
  expect(dip.bodies[0].y).toBe(tor.bodies[0].y);
  dip.step();
  tor.step();
  expect(dip.bodies[0].vy).not.toBeCloseTo(tor.bodies[0].vy);
});
test("the heart is only awarded after 138 conversions", () => {
  const w = new World(config("B069-1")),
    s = w.system as Swarm;
  expect(s.balls.filter((b) => b.tint === 1)).toHaveLength(138);
  w.advance(10);
  expect(w.score).toBe(138);
  expect(w.result?.label).toBe("ALL RED");
  for (const [i, b] of s.balls.entries()) {
    expect(b.tint).toBe(3);
    expect(Math.hypot(b.x - s.heart[i].x, b.y - s.heart[i].y)).toBeLessThan(18);
  }
}, 15000);
test("unlit diamond edges do not split", () => {
  const w = new World(config("B069-3")),
    s = w.system as Fanout;
  expect(s.corner({ x: s.edge(0.5), y: 150 })).toBe(-1);
  expect(s.corner({ x: 300, y: 0 })).toBe(0);
  expect(s.corner({ x: 0, y: -300 })).toBe(3);
  expect(s.slots.length).toBeGreaterThanOrEqual(w.c.count - s.limit);
  w.advance(10);
  expect(s.flashes.every((t) => t >= 0)).toBe(true);
  expect(w.score).toBe(358);
});
test("three illuminated pairs of gates reject hits off the gap or from another lane", () => {
  const w = new World(config("B070-3")),
    s = w.system as RippleGates;
  const b = s.balls[0];
  b.x = s.axis(0).x;
  b.y = 80;
  s.cross(b, 0);
  expect(w.score).toBe(0);
  b.y = 0;
  b.x = s.axis(2).x;
  s.cross(b, 2);
  expect(w.score).toBe(0);
  b.x = s.axis(0).x;
  s.cross(b, 0);
  expect(s.active).toBe(7);
  expect(s.routes[6].lane).toBe(1);
  expect(s.routes[6].turn).toBe(-s.routes[0].turn);
  const run = new World(config("B070-3"));
  run.advance(10);
  expect(run.score).toBe(674);
  expect(run.events.filter((e) => e.kind === "burst")).toHaveLength(1);
  expect((run.system as RippleGates).flashes.filter((t) => t > 0)).toHaveLength(
    6,
  );
});
test("all 182 bricks become their own projectiles at matching hues", () => {
  const w = new World(config("B070-1")),
    s = w.system as Demolition;
  const tones = s.blocks.map((b) => b.tone).sort();
  expect(tones).toHaveLength(182);
  w.advance(10);
  expect(s.active).toBe(183);
  expect(w.score).toBe(182);
  expect(
    s.balls
      .slice(1)
      .map((b) => b.tint)
      .sort(),
  ).toEqual(tones);
}, 15000);
