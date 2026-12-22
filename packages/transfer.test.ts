import { Challenge } from "./collection/challenges";
import { test, expect } from "vitest";
import { World, catalog, parse } from "./core";
import { Machine } from "./collection/machines";
import { Ferris, Fuse, CamDoor } from "./collection/transport";
import { Demolition } from "./collection/courses";
function create(id: string) {
  return new World(parse(catalog.find((t) => t.id === id)!.defaults));
}
test("a shared ring pays once, with the third ring worth two", () => {
  const w = create("ring_points"),
    m = w.system as Machine;
  for (let i = 0; i < w.c.rings; i++) {
    const { radius, angle } = m.gate(i);
    const b = m.balls[i % 2];
    Object.assign(b, {
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
    });
    m.escape(b);
    m.escape(b);
    expect(m.openings).toBe(i + 1);
  }
  expect(m.points).toEqual([7, 5, 0]);
  expect(w.winner).toBe(0);
  expect(w.result?.label).toContain("7 PTS");
});
test("a tie on the final ring does not invent a winner", () => {
  const w = create("ring_points"),
    m = w.system as Machine;
  m.openings = w.c.rings - 1;
  m.points = [6, 4, 0];
  const { radius, angle } = m.gate(m.openings);
  const b = m.balls[1];
  b.x = radius * Math.cos(angle);
  b.y = radius * Math.sin(angle);
  m.escape(b);
  expect(w.winner).toBeUndefined();
  expect(w.result?.label).toContain("TIE");
});
test("skull ice cracks before it releases a bead", () => {
  const w = create("ice_skull"),
    s = w.system as Demolition;
  const tile = s.blocks.at(-1)!,
    b = s.balls[0];
  const hit = () => {
    Object.assign(b, { x: tile.x + 2, y: tile.y, vx: -350, vy: 0 });
    w.step();
  };
  hit();
  expect(tile.hp).toBe(1);
  expect(s.active).toBe(1);
  hit();
  expect(tile.hp).toBe(1);
  w.tick += 16;
  hit();
  expect(s.blocks.includes(tile)).toBe(false);
  expect(s.active).toBe(2);
});
test("sun contact clears a partially intact shield, breaking a shield alone does not", () => {
  const w = create("solar_shield"),
    s = w.system as Demolition;
  const tile = s.blocks.at(-1)!;
  Object.assign(s.balls[0], { x: tile.x, y: tile.y });
  w.step();
  expect(s.blocks.length).toBe(s.initial - 1);
  expect(w.result).toBeUndefined();
  Object.assign(s.balls[0], { x: 0, y: 0 });
  w.step();
  expect(w.result?.label).toBe("SOLAR FLARE");
  expect(w.score).toBe(1);
});
test("the spiral frees exactly one bead per hit until the pool fills", () => {
  const w = create("orb_spiral"),
    s = w.system as Demolition;
  w.advance(3);
  expect(w.score).toBeGreaterThan(0);
  expect(s.active).toBe(Math.min(w.c.count, w.score + 1));
  expect(s.blocks.length).toBe(s.initial - w.score);
});
test("the fuse crosses both stems, visits each tile once and replays across grid sizes", () => {
  for (const tiles of [8, 12, 16, 19, 21, 24]) {
    const w = new World({ ...create("cherry_fuse").c, tiles, seed: 50 });
    w.advance(4);
    const f = w.system as Fuse;
    expect(f.remaining).toBeGreaterThan(0);
    expect(f.remaining).toBeLessThan(f.tiles.length);
    const restored = World.restore(w.serialize()).system as Fuse;
    expect(restored.tiles).toEqual(f.tiles);
    w.advance(10);
    expect(w.score, String(tiles)).toBe(f.tiles.length);
    expect(f.remaining).toBe(0);
  }
});
test("a cup must pick up and tip before it can award the three new marbles", () => {
  const w = create("ferris_lift"),
    s = w.system as Ferris,
    initial = s.active;
  w.advance(0.9);
  expect(s.balls.some((b) => b.lane)).toBe(true);
  expect(s.dumps).toBe(0);
  w.advance(3);
  expect(s.dumps).toBeGreaterThan(0);
  expect(s.active).toBe(Math.min(w.c.count, initial + s.dumps * 3));
});
test("only the correct grade can cross the slot, with no double pay", () => {
  const w = create("grade_drum"),
    s = w.system as Machine,
    g = s.gates!,
    initial = s.active;
  const { angle, radius } = g.rings[0];
  for (const id of [1, 0]) {
    const b = s.balls[id];
    Object.assign(b, {
      x: (radius + 1) * Math.cos(angle),
      y: (radius + 1) * Math.sin(angle),
    });
    g.contain(b);
    g.contain(b);
    expect(b.lane).toBe(id === 1 ? 0 : 1);
  }
  expect(s.active).toBe(initial + 3);
});
test("alignment and flipper scores count different physical actions", () => {
  for (const kind of ["gyro_nodes", "flipper_drum"]) {
    const w = create(kind),
      s = w.system as Machine,
      g = s.gates!,
      initial = s.active;
    w.advance(2.5);
    const award = g.gyro ? g.nodes * 5 : g.exits * 2;
    expect(award).toBeGreaterThan(0);
    expect(s.active).toBe(initial + award);
    if (!g.gyro) expect(s.bars[0].spin).not.toBe(0);
  }
});
test("spiral payout waits for actual progress on the track", () => {
  const w = create("chute_drum"),
    s = w.system as Machine,
    g = s.gates!,
    initial = s.active,
    b = s.balls[0];
  b.lane = 1;
  g.feed(b);
  expect(s.active).toBe(initial);
  for (let tick = 1; tick <= 420; tick++) {
    w.tick = tick;
    g.ride(b);
    g.ride(b);
  }
  expect(g.switches).toEqual([1, 1, 1, 1]);
  expect(g.jackpot).toBe(1500);
  expect(s.active).toBe(initial + 6);
  expect(g.track.size).toBe(0);
});
test("cams, opposing spindles and persistent vanes use distinct moving contact geometry", () => {
  const twin = create("twin_cams").system as Machine;
  expect(twin.bars[0].spin).toBe(-twin.bars.at(-1)!.spin);
  const tri = create("tri_rotor").system as Machine;
  expect(new Set(tri.bars.map((b) => b.x)).size).toBe(3);
  for (const id of ["square_spiral", "clover_cam"]) {
    const s = create(id).system as Machine,
      b = s.balls[0];
    Object.assign(b, { x: s.edge, y: s.edge, vx: 240, vy: 240 });
    s.contain(b);
    expect(b.x).toBeLessThan(s.edge - 30);
    expect(b.vx).toBeLessThan(0);
    s.chamber!.rupture();
    s.geometry();
    expect(s.bars.length).toBe(id === "clover_cam" ? 4 : 48);
  }
});

test("race dots record completed laps and the first third lap earns the win", () => {
  const w = new World({ ...create("orbit_race").c, count: 3 });
  const s = w.system as Challenge;
  w.advance(4);
  expect(s.laps).toHaveLength(3);
  expect(Math.max(...s.laps)).toBeLessThan(3);
  while (!w.result && w.tick < 2400) w.step();
  expect(s.laps[w.winner!]).toBe(3);
});
test("iris pivots ride a fixed radius and the leaf tips change the pocket size", () => {
  const w = create("curl_iris"),
    m = w.system as Machine;
  const radius = () => Math.hypot(m.bars[7].u, m.bars[7].v);
  const initial = radius();
  w.advance(Math.PI / 2 / w.c.speed);
  expect(Math.hypot(m.bars[0].x, m.bars[0].y)).toBeCloseTo(221);
  expect(radius()).toBeLessThan(initial * 0.4);
  expect(m.active).toBeGreaterThan(5);
  m.chamber!.rupture();
  m.geometry();
  expect(m.bars).toHaveLength(0);
});
test("only a crossing through the open fixed arc pays, with a cap on each opening", () => {
  const w = create("cam_door"),
    s = w.system as CamDoor,
    initial = s.active;
  const hit = (i: number, a = s.axis) => {
    const b = s.balls[i];
    Object.assign(b, { x: 262 * Math.cos(a), y: 262 * Math.sin(a) });
    s.outlet(b);
  };
  hit(0);
  expect(s.exits).toBe(0);
  w.tick = Math.round(((Math.PI - s.variant) * 240) / (2 * w.c.speed));
  expect(s.open).toBe(true);
  hit(1, s.axis + Math.PI);
  expect(s.exits).toBe(0);
  hit(0);
  hit(0);
  expect(s.exits).toBe(1);
  expect(s.active).toBe(initial + 3);
  for (let i = 1; i <= s.limit; i++) hit(i);
  expect(s.exits).toBe(s.limit);
  expect(s.open).toBe(false);
});
test("a sealed cam cannot trigger an unearned breakout", () => {
  const w = new World({ ...create("cam_door").c, speed: 0.3, duration: 1 });
  w.advance(1);
  expect(w.result?.success).toBe(false);
  expect(w.events.some((e) => e.kind === "burst")).toBe(false);
});
test("capacity itself holds until the next three-marble payout overflows it", () => {
  const w = new World({ ...create("cam_door").c, count: 17 }),
    s = w.system as CamDoor;
  const strike = () => {
    const b = s.balls[s.exits];
    Object.assign(b, { x: 262 * Math.cos(s.axis), y: 262 * Math.sin(s.axis) });
    w.step();
  };
  w.tick = Math.round(((Math.PI - s.variant) * 240) / (2 * w.c.speed));
  strike();
  expect(s.active).toBe(17);
  expect(w.result).toBeUndefined();
  w.tick += Math.round((Math.PI * 240) / w.c.speed);
  strike();
  expect(s.active).toBe(17);
  expect(w.result?.label).toBe("OVERFLOW 20  •  600 PTS");
});

test("riders complete their descents and earn points after the drum bursts", () => {
  const w = create("chute_drum"),
    m = w.system as Machine,
    g = m.gates!;
  while (m.chamber!.burstAt === null && w.time < w.c.duration) w.step();
  expect(g.track.size).toBeGreaterThan(0);
  const points = g.jackpot;
  expect(g.completed + g.track.size).toBe(g.exits);
  w.advance(w.c.duration);
  expect(g.jackpot).toBeGreaterThan(points);
  expect(g.jackpot).toBe(1500 * g.exits);
  expect(g.switches).toEqual(Array(4).fill(g.exits));
  expect(m.label).toContain(String(g.jackpot));
});
