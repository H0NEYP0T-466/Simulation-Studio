import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import { inkAt } from "./collection/rotorFixtures";
function scene(ink: boolean, seed = 13) {
  const starters = ink ? 3 : 4;
  return parse({
    ...catalog.find((t) => t.id === "field_rotor")!.defaults,
    field_mode: "Halo",
    rotor_pins: ink ? "Ink pins" : "Growth pins",
    paddle: "Straight",
    paddle_color: "Ice",
    arms: starters,
    starters,
    speed: 2.3,
    gravity: 470,
    retain_rotor: false,
    count: 96,
    radius: 8,
    seed,
  });
}

function hit(s: Machine, pin: Machine["bars"][number]) {
  const b = s.balls[0];
  Object.assign(b, { x: pin.x + pin.r + 2, y: pin.y, vx: -300, vy: 0 });
  s.strike(b, pin);
}

test("pink pin hits grow the same marble through four stages without spawning", () => {
  const s = new World(scene(false)).system as Machine;
  const pins = s.bars.filter((p) => p.index === 2 && p.r === 12);
  expect(pins).toHaveLength(4);
  expect(s.bars.filter((p) => p.index === 2)).toHaveLength(5);
  expect(
    pins.every((p) => Math.abs(p.x) === 141 && Math.abs(p.y) === 141),
  ).toBe(true);
  const b = s.balls[0];
  for (let i = 1; i <= 3; i++) {
    const r = b.size ?? s.c.radius;
    hit(s, pins[i]);
    expect(b.size).toBeGreaterThan(r);
    expect(b.tint).toBe(i);
  }
  expect(s.active).toBe(4);
});

test("three dyes combine on pin contact and the child inherits the mixture", () => {
  const s = new World(scene(true)).system as Machine;
  const pins = s.bars.filter((p) => p.index === 2 && p.r === 16);
  expect(pins).toHaveLength(3);
  expect(s.bars.filter((p) => p.index === 2)).toHaveLength(4);
  expect(s.balls.slice(0, 3).map((b) => b.tint)).toEqual([1, 2, 4]);
  hit(
    s,
    pins.find((p) => inkAt(p.x, p.y) === 2)!,
  );
  const b = s.balls[0];
  expect(b.tint).toBe(3);
  expect(s.active).toBe(3);
  b.ready = 0;
  expect(s.chamber!.split(b, 1, 0)).toBe(true);
  expect(s.balls[3].tint).toBe(3);
});

test.each([13, 42, 121])(
  "both pin modes pack and burst on seed %i",
  (seed) => {
    for (const ink of [false, true]) {
      const run = preflight(scene(ink, seed));
      expect(run.warnings).toEqual([]);
      expect(run.chamber?.active).toBe(96);
      expect(run.chamber?.burstAt).not.toBeNull();
    }
  },
  30000,
);
