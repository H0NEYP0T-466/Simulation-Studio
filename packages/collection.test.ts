import { test, expect } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import { Demolition } from "./collection/courses";
import { Challenge } from "./collection/challenges";
import { Puzzle } from "./collection/puzzles";

function scene(id: string) {
  return parse(catalog.find((t) => t.id === id)!.defaults);
}
test.each(catalog.filter((t) => t.reference || t.id === "sieve"))(
  "$id has a system and stays inside the trajectory budget",
  (t) => {
    const c = parse(t.defaults);
    expect(new World(c).system?.kind).toBe(c.template);
    if (c.goal === "Fill & burst")
      expect(new World(c).system).toBeInstanceOf(Machine);
    expect(preflight(c).steps, c.template).toBe(c.duration * 240);
  },
  15000,
);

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

test("a gear strike splits just the struck marble and recharges both children", () => {
  const events: string[] = [];
  const w = new World(scene("planetary"), (e) => events.push(e.kind));
  const m = w.system as Machine;
  expect(m.active).toBe(1);
  expect(events).toEqual(["spawn", "start"]);
  const sun = m.bars.at(-1)!;
  const b = m.balls[0];
  Object.assign(b, { x: 0, y: -125, vx: 0, vy: 400 });
  m.strike(b, sun);
  expect(m.active).toBe(1);
  Object.assign(b, { x: 0, y: -85, vx: 0, vy: 400 });
  m.strike(b, sun);
  expect(events).toEqual(["spawn", "start", "spawn", "split"]);
  expect(m.active).toBe(2);
  expect(m.balls[1].vx).not.toBe(b.vx);
  for (const child of m.balls.slice(0, 2)) {
    Object.assign(child, { x: 0, y: -85, vx: 0, vy: 400 });
    m.strike(child, sun);
  }
  expect(m.active).toBe(2);
  expect(w.score).toBe(1);
});

test("pool capacity alone cannot break an empty chamber", () => {
  const w = new World(scene("planetary"));
  const m = w.system as Machine;
  m.active = w.c.count;
  for (const b of m.balls) Object.assign(b, { x: 0, y: 0, hidden: false });
  m.chamber!.prepare();
  expect(m.chamber!.packed()).toBe(false);
  const short = preflight({ ...scene("planetary"), duration: 1 });
  expect(short.chamber?.burstAt).toBeNull();
  expect(short.warnings.join()).toContain("did not burst");
});

const chambers = catalog.filter((t) => t.defaults.goal === "Fill & burst");
test("all chamber templates are registered", () => {
  expect(chambers).toHaveLength(105);
});
test.each(chambers)(
  "$id saturates, breaks once and resolves its load",
  (t) => {
    const events: string[] = [];
    const w = new World(t.defaults, (e) => events.push(e.kind));
    const m = w.system as Machine;
    const original = m.active;
    w.advance(w.c.duration);
    expect(m.active, t.id).toBe(w.c.count);
    expect(w.score, t.id).toBe(m.active - original);
    expect(events.filter((e) => e === "spawn")).toHaveLength(w.c.count);
    expect(events.filter((e) => e === "burst")).toHaveLength(1);
    const result = m.outcome()!;
    expect(result.coverage, t.id).toBeGreaterThanOrEqual(0.6);
    expect(result.burstAt, t.id).toBeGreaterThan(0);
    expect(result.burstAt, t.id).toBeLessThan(w.c.duration - 0.4);
    expect(
      w.events.filter((e) => e.kind === "burst").map((e) => e.time),
    ).toEqual([result.burstAt]);
    if (t.id === "pulse_die")
      expect(m.balls.every((b) => Math.hypot(b.x, b.y) <= m.wall)).toBe(true);
    else expect(m.balls.some((b) => Math.hypot(b.x, b.y) > m.wall)).toBe(true);
  },
  15000,
);

test("old mill configs retain continuous mode and chamber events replay", () => {
  const old = parse({
    schema_version: "1.0",
    template: "planetary",
    count: 60,
  });
  expect(old.goal).toBe("Continuous");
  const original = new World(old);
  expect((original.system as Machine).active).toBe(60);
  expect(original.system?.outcome?.()).toBeUndefined();
  expect(() => parse({ ...scene("flag"), goal: "Fill & burst" })).toThrow();
  const w = new World(scene("planetary"));
  w.advance(9);
  const restored = World.restore(w.serialize());
  expect(restored.events).toEqual(w.events);
  expect(restored.system?.outcome?.()).toEqual(w.system?.outcome?.());
  expect(restored.snapshot()).toEqual(w.snapshot());
}, 30000);

test("fixed gear shafts mesh in opposite directions while the teeth move", () => {
  const w = new World(scene("twin_gears"));
  const m = w.system as Machine;
  const centers = () => m.bars.filter((b) => b.r > 80).map((b) => b.x);
  expect(centers()).toEqual([-106, 106]);
  const tooth = m.bars[1];
  w.advance(0.3);
  expect(centers()).toEqual([-106, 106]);
  expect(m.bars[1].y).not.toBe(tooth.y);
  expect(m.bars[1].spin).toBe(-m.bars.at(-1)!.spin);
});
test("spiral vanes retract only at capacity before the rim opens", () => {
  const w = new World(scene("spiral_mill"));
  const m = w.system as Machine;
  expect(m.active).toBe(1);
  expect(m.bars.length).toBeGreaterThan(6);
  while (m.active < w.c.count && w.time < w.c.duration) w.step();
  w.step();
  expect(m.active).toBe(w.c.count);
  expect(m.bars).toHaveLength(0);
  expect(m.chamber!.burstAt).toBeNull();
});
test("pressure and a moving boundary survive replay after a die's shell breaks", () => {
  const w = new World(scene("pulse_die"));
  const m = w.system as Machine;
  w.advance(9.5);
  const wall = m.wall;
  expect(m.chamber!.burstAt).not.toBeNull();
  w.advance(10);
  expect(m.wall).not.toBe(wall);
  expect(
    m.balls.every((b) => !b.hidden && Math.hypot(b.x, b.y) <= m.wall),
  ).toBe(true);
  expect(World.restore(w.serialize()).snapshot()).toEqual(w.snapshot());
});

test("stud wheel keeps its center closed while an open wheel admits marbles", () => {
  const solid = new World(scene("flywheel"));
  const open = new World(scene("pocket_wheel"));
  const closed = solid.system as Machine,
    pockets = open.system as Machine;
  expect(closed.bars[0].r).toBe(solid.c.stroke);
  expect(pockets.bars).toHaveLength(open.c.arms);
  const entered = (m: Machine) =>
    m.balls.some((b) => !b.hidden && Math.hypot(b.x, b.y) < m.c.stroke * 0.8);
  let inside = false;
  for (let i = 1; i <= 40; i++) {
    open.advance(i * 0.1);
    solid.advance(i * 0.1);
    inside ||= entered(pockets);
    expect(entered(closed)).toBe(false);
  }
  expect(inside).toBe(true);
});

test("a pulse ring releases its load and the marbles settle after rupture", () => {
  const w = new World(scene("pulse_ring"));
  const m = w.system as Machine;
  const initial = m.wall;
  w.advance(0.5);
  expect(m.wall).toBeLessThan(initial);
  w.advance(10);
  expect(m.balls.every((b) => !b.hidden)).toBe(true);
  expect(m.balls.filter((b) => b.y > 310).length).toBeGreaterThan(40);
});

test("opposing cups stay separate and the stamp crosses the shelf throughout the travel range", () => {
  for (const stroke of [50, 152, 212]) {
    const cups = new World({ ...scene("cup_press"), bend: 1.7, stroke });
    const stamp = new World({ ...scene("through_press"), stroke });
    const position = () => {
      const [die, shelf] = (stamp.system as Machine).bars;
      return die.y - shelf.y;
    };
    expect(position()).toBeLessThan(-35);
    cups.advance(Math.PI / (2 * cups.c.speed));
    stamp.advance(Math.PI / (2 * stamp.c.speed));
    expect(position()).toBeGreaterThan(35);
    for (const b of (cups.system as Machine).bars) {
      const side = b.index === 0 ? -1 : 1;
      expect(Math.min(side * b.x, side * b.u)).toBeGreaterThan(b.r);
    }
  }
});

test("a marble compresses a resting spring and the platform rebounds", () => {
  const w = new World(scene("springboard")),
    m = w.system as Machine;
  expect(m.spring.velocity).toBe(0);
  const b = m.balls[0];
  Object.assign(b, { x: 0, y: 57, vy: 270, vx: 0 });
  m.strike(b, m.bars[0]);
  expect(b.vy).toBeLessThan(0);
  expect(m.spring.velocity).toBeGreaterThan(0);
  w.advance(0.04);
  expect(m.spring.position).toBeGreaterThan(0);
  w.advance(0.24);
  expect(m.spring.velocity).toBeLessThan(0);
});
test("the rocking jaw pivots around a stationary hinge and confines the load", () => {
  const w = new World(scene("rocker_jaw")),
    m = w.system as Machine;
  const first = m.bars[1];
  for (const t of [0.3, 0.6, 1, 2, 3, 4]) {
    w.advance(t);
    const jaw = m.bars[1];
    expect([jaw.x, jaw.y]).toEqual([first.x, first.y]);
    expect(jaw.u).not.toBe(first.u);
    for (const b of m.balls.filter((b) => !b.hidden)) {
      const x = jaw.x + ((jaw.u - jaw.x) * (b.y - jaw.y)) / (jaw.v - jaw.y);
      expect(b.x).toBeLessThan(x);
    }
  }
});

test("the rectangular press counts only the moving slot and keeps the load inside", () => {
  const w = new World(scene("bellows")),
    m = w.system as Machine;
  const width = m.bin!.width;
  w.advance(0.68);
  expect(m.bin!.width).toBeLessThan(width);
  for (const b of m.balls.filter((b) => !b.hidden)) {
    expect(Math.abs(b.x)).toBeLessThanOrEqual(m.bin!.width);
    expect(Math.abs(b.y)).toBeLessThanOrEqual(m.bin!.height);
  }
});
test("a full cascade drains below the base, and the orbit well keeps bouncing", () => {
  for (const id of ["staged_jaws", "chute_stamp", "orbit_well"]) {
    const w = new World(scene(id)),
      m = w.system as Machine;
    w.advance(w.c.duration);
    if (id === "orbit_well") expect(m.balls.every((b) => !b.hidden)).toBe(true);
    else
      expect(
        m.balls.filter((b) => b.hidden && b.y === 505).length,
      ).toBeGreaterThan(0.75 * w.c.count);
  }
});

test("only a complete outward transit earns the vernier award", () => {
  const w = new World(scene("vernier_lock")),
    m = w.system as Machine;
  const b = m.balls[0],
    gates = m.gates!;
  const [inner, outer] = gates.rings;
  function place(radius: number, angle: number) {
    b.x = radius * Math.cos(angle);
    b.y = radius * Math.sin(angle);
    gates.contain(b);
  }
  place(inner.radius + 1, inner.angle + Math.PI);
  expect(b.lane).toBe(0);
  expect(m.active).toBe(5);
  place(inner.radius + 1, inner.angle);
  expect(b.lane).toBe(1);
  expect(m.active).toBe(5);
  place(outer.radius + 1, outer.angle);
  expect(b.lane).toBe(2);
  expect(m.active).toBe(10);
  expect(w.score).toBe(5);
  place(outer.radius + 1, outer.angle);
  expect(m.active).toBe(10);
  expect(gates.exits).toBe(1);
});
test("width determines iris payout and a three-port gate holds after a sixty degree step", () => {
  const m = new World(scene("variable_gate")).system as Machine;
  const gate = m.gates!;
  gate.rings[0].half = (49 * Math.PI) / 360;
  expect(gate.reward).toBe(3);
  gate.rings[0].half = (36 * Math.PI) / 360;
  expect(gate.reward).toBe(2);
  const w = new World(scene("index_gate")),
    g = (w.system as Machine).gates!;
  const start = g.rings[0].angle;
  w.advance(0.25);
  expect(g.rings[0].angle - start).toBeCloseTo(Math.PI / 3);
  w.advance(0.58);
  expect(g.rings[0].angle - start).toBeCloseTo(Math.PI / 3);
});
test("rim impacts alone do not split laser marbles", () => {
  const w = new World(scene("laser_drum")),
    m = w.system as Machine;
  const b = m.balls[0],
    peg = m.bars[0];
  const x = peg.x / 278,
    y = peg.y / 278;
  Object.assign(b, { x: x * 271, y: y * 271, vx: x * 300, vy: y * 300 });
  m.strike(b, peg);
  expect(m.active).toBe(5);
  Object.assign(b, { x: 96, y: -0.25, vx: 0, vy: 460 });
  w.step();
  expect(m.active).toBe(6);
  expect(w.score).toBe(1);
});

test("a closed trapdoor holds a marble while an open bottom door pays six", () => {
  const w = new World(scene("trapdoor_drum")),
    m = w.system as Machine,
    gate = m.gates!;
  const door = gate.rings[0],
    b = m.balls[0];
  door.angle = 0;
  Object.assign(b, { x: door.radius + 1, y: 0 });
  gate.contain(b);
  expect(w.score).toBe(0);
  Object.assign(b, { x: 0, y: door.radius + 1 });
  gate.contain(b);
  expect(w.score).toBe(6);
  expect(gate.exits).toBe(1);
});
test("successive geared transfers pay one, two and five", () => {
  const w = new World(scene("tiered_drum")),
    m = w.system as Machine,
    gate = m.gates!;
  const b = m.balls[0];
  for (const [i, { angle, radius }] of gate.rings.entries()) {
    gate.reopen = 0;
    b.x = (radius + 1) * Math.cos(angle);
    b.y = (radius + 1) * Math.sin(angle);
    gate.contain(b);
    expect(w.score).toBe([1, 3, 8][i]);
    expect(gate.exits).toBe(+(i === 2));
  }
  expect(gate.counts).toEqual([1, 1, 1]);
});
test("the crank rocker maintains both connecting rod lengths", () => {
  const w = new World(scene("four_bar")),
    m = w.system as Machine;
  for (const t of [0.1, 0.38, 0.9, 1.45, 2]) {
    w.advance(t);
    const [, rocker, rod] = m.bars;
    expect(Math.hypot(rocker.x - rocker.u, rocker.y - rocker.v)).toBeCloseTo(
      158,
    );
    expect(Math.hypot(rod.x - rocker.u, rod.y - rocker.v)).toBeCloseTo(158);
  }
});
