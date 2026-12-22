import { Fuse } from "./collection/transport";
import { DrainDrum } from "./collection/drain";
import { Challenge } from "./collection/challenges";
import { expect, test } from "vitest";
import { World, parse, catalog } from "./core";
import { ShearTower, CupVote } from "./collection/tower";
import { Machine } from "./collection/machines";
import { carousels, capsuleGap } from "./collection/carousels";

const scene = (id: string, seed = 42) =>
  parse({ ...catalog.find((t) => t.id === id)!.defaults, seed });
test("a cut never creates width and all unsupported material falls", () => {
  const w = new World(scene("shear_tower")),
    tower = w.system as ShearTower;
  w.advance(10);
  expect(w.score).toBe(14);
  expect(tower.offcuts).toHaveLength(14);
  for (const cut of tower.offcuts) {
    const prev = tower.floors[cut.index - 1],
      next = tower.floors[cut.index];
    expect(next.left).toBeGreaterThanOrEqual(prev.left);
    expect(next.right).toBeLessThanOrEqual(prev.right);
    expect(next.right - next.left + cut.right - cut.left).toBeCloseTo(
      prev.right - prev.left,
    );
  }
  expect(
    (new World(scene("shear_tower", 43)).system as ShearTower).offsets,
  ).not.toEqual(tower.offsets);
});
test("a missed landing cannot complete a tower", () => {
  const w = new World(scene("shear_tower"));
  (w.system as ShearTower).offsets[2] = 500;
  w.advance(10);
  expect(w.result?.success).toBe(false);
  expect(w.score).toBe(2);
});
test("each peg drop votes exactly once, with no arbitrary tie breaker", () => {
  const w = new World({ ...scene("cup_vote"), count: 4 });
  const s = w.system as CupVote;
  w.bodies.forEach((b, i) =>
    Object.assign(b, {
      ready: 0,
      x: i % 2 ? 280 : -280,
      y: 284.9,
      vx: 0,
      vy: 200,
    }),
  );
  w.step();
  expect(s.winners).toEqual([1, 7]);
  expect(w.result?.label).toContain("TIE");
  w.advance(10);
  expect(s.cups).toEqual([2, 0, 0, 0, 0, 0, 2]);
  expect(w.score).toBe(4);
});
test("the cup winner comes from actual landing positions", () => {
  const w = new World(scene("cup_vote")),
    s = w.system as CupVote;
  w.advance(10);
  expect(w.score).toBe(7);
  expect(s.cups).toEqual(
    s.cups.map((_, i) => w.bodies.filter((b) => b.level === i + 1).length),
  );
  expect(s.winners).toEqual(
    s.cups.flatMap((v, i) => (v === Math.max(...s.cups) ? [i + 1] : [])),
  );
});
test("capsule has straight sides, round ends and a single starter", () => {
  const w = new World(scene("bumper_capsule")),
    m = w.system as Machine;
  expect(m.active).toBe(1);
  expect(capsuleGap(258, 70)).toBe(0);
  expect(capsuleGap(0, 340)).toBe(0);
  expect(capsuleGap(255, -330)).toBeLessThan(0);
  expect(m.bars).toHaveLength(5);
});
test("a curved blade paints both twins with its own index", () => {
  const w = new World(scene("blade_bloom")),
    m = w.system as Machine;
  const b = w.bodies[0],
    bar = m.bars.find((o) => o.index === 2)!;
  const dx = bar.u - bar.x,
    dy = bar.v - bar.y,
    d = Math.hypot(dx, dy);
  Object.assign(b, {
    x: bar.x + dx / 2 - dy / d,
    y: bar.y + dy / 2 + dx / d,
    vx: dy * 30,
    vy: -dx * 30,
  });
  const next = m.active;
  m.strike(b, bar);
  expect(m.active).toBe(next + 1);
  expect(m.balls[next].tint).toBe(2);
  expect(m.balls[0].tint).toBe(2);
});
test.each([...carousels])(
  "%s requires spatial packing before bursting",
  (id) => {
    const w = new World(scene(id)),
      m = w.system as Machine;
    w.advance(10);
    expect(m.chamber!.burstAt).not.toBeNull();
    expect(m.chamber!.coverage).toBeGreaterThanOrEqual(0.8);
  },
  20000,
);

test("the collector visits the outermost orbit first and releases the entire coil", () => {
  const w = new World(scene("orbit_harvest"));
  expect(w.bodies).toHaveLength(82);
  w.advance(4);
  expect(w.score).toBeGreaterThan(30);
  expect(Math.hypot(w.bodies[0].x, w.bodies[0].y)).toBeLessThan(20);
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(w.score).toBe(82);
  expect(w.result?.label).toBe("82 / 82");
});
test("pressure plate produces children before venting at capacity", () => {
  const w = new World(scene("pressure_column"));
  w.advance(3);
  expect(w.score).toBeGreaterThan(0);
  expect(w.score).toBeLessThan(93);
  w.advance(10);
  expect(w.score).toBe(93);
  expect(w.events.filter((e) => e.kind === "burst")).toHaveLength(1);
  expect(w.result?.success).toBe(true);
});
test("side impacts in the flipping capsule never divide the marble", () => {
  const w = new World(scene("flip_capsule")),
    s = w.system as Machine,
    b = w.bodies[0];
  Object.assign(b, { x: 260, y: 0, vx: 320, vy: 0 });
  s.contain(b);
  expect(w.score).toBe(0);
  Object.assign(b, { x: 0, y: 344, vx: 0, vy: 320 });
  s.contain(b);
  expect(w.score).toBe(1);
});

test("the crown fuse consumes 159 connected tiles starting from the middle", () => {
  const w = new World({ ...scene("cherry_fuse"), fuse_shape: "Crown" });
  const s = w.system as Fuse;
  expect(s.tiles).toHaveLength(159);
  w.advance(1);
  expect(s.remaining).toBeLessThan(159);
  expect(s.remaining).toBeGreaterThan(0);
  w.advance(10);
  expect(w.score).toBe(159);
  expect(s.remaining).toBe(0);
});
test("each rotor scores only when an impact creates a twin", () => {
  const w = new World(scene("rotor_duel"));
  const s = w.system as Machine;
  w.advance(10);
  expect(s.rotorPoints[0] + s.rotorPoints[1]).toBe(w.score);
  expect(Math.min(...s.rotorPoints)).toBeGreaterThan(0);
  const [ice, fire] = s.rotorPoints;
  expect(s.label).toContain(
    ice === fire ? "TIE" : ice > fire ? "ICE WINS" : "FIRE WINS",
  );
});
test("the hatch stays closed until capacity and each marble drains once", () => {
  const w = new World(scene("drain_drum")),
    s = w.system as DrainDrum;
  w.advance(2);
  expect(s.opened).toBeUndefined();
  expect(s.discharged).toBe(0);
  w.advance(10);
  expect(s.discharged).toBe(100);
  expect(w.bodies.every((b) => b.lane === 2)).toBe(true);
  expect(w.result!.at).toBeGreaterThan(s.opened!);
});
test("the fourth lane participates in the same three lap race", () => {
  const w = new World({ ...scene("orbit_race"), count: 4, arms: 3 });
  w.advance(10);
  const laps = (w.system as Challenge).laps;
  expect(laps).toHaveLength(4);
  expect(laps[w.winner!]).toBe(3);
});
