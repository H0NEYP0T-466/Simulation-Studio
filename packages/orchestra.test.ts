import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import { noteAt, orchestral, pluck } from "./collection/orchestra";
import profiles from "./impact-tones.json";
import type { Machine } from "./collection/machines";
const base = catalog.find((t) => t.id === "field_rotor")!.defaults;
function model(
  wake_style: string,
  arms = 6,
  pin_distance = 146,
  rotor_pins = "Wake spokes",
) {
  const c = parse({
    ...base,
    wake_style,
    arms,
    pin_distance,
    rotor_pins,
    seed: 40,
    starters: 4,
    count: 96,
    paddle: "Straight",
    field_mode: "Halo",
    speed: 2.4,
    gravity: 200,
    duration: 6,
  });
  return new World(c);
}

test.each(Object.keys(profiles).filter(orchestral))(
  "%s produces indexed contact notes and a full burst",
  (style) => {
    const w = model(style);
    const m = w.system as Machine;
    expect(m.bars.length).toBeGreaterThanOrEqual(6);
    w.advance(6);
    expect(m.wakeHits.length).toBeGreaterThan(0);
    expect(
      m.wakeHits.every(
        (h) => Number.isFinite(h.x + h.y) && h.tip >= 0 && h.tip < 12,
      ),
    ).toBe(true);
    expect(m.chamber?.burstAt).toBeTypeOf("number");
    expect(m.active).toBe(96);
    expect(m.balls.every((b) => Number.isFinite(b.x + b.y + b.vx + b.vy))).toBe(
      true,
    );
  },
);
test("harp and guitar emit on orthogonal crossings without deflecting the marble", () => {
  for (const [style, vertical] of [
    ["Laser harp", true],
    ["Guitar", false],
  ] as const) {
    const m = model(style).system as Machine;
    const b = { ...m.balls[0], x: 0, y: 0 };
    pluck(m, b, vertical ? 0 : -45, vertical ? -45 : 0);
    expect(m.wakeHits).toHaveLength(0);
    pluck(m, b, vertical ? -45 : 0, vertical ? 0 : -45);
    expect(m.wakeHits).toHaveLength(1);
    expect(m.wakeHits[0].string).toBe(true);
    expect([b.x, b.y]).toEqual([0, 0]);
  }
});
test("tuned mounts have eccentric keys, opposing sweeps or moving rails", () => {
  const rig = (s: string, n = 6, r = 150) =>
    (model(s, n, r, "Wake rim").system as Machine).bars;
  const spiral = rig("Chime tubes", 7);
  expect(Math.hypot(spiral[0].x, spiral[0].y)).toBeLessThan(70);
  expect(Math.hypot(spiral[6].x, spiral[6].y)).toBeCloseTo(150);
  expect(noteAt("Chime tubes", 0, 7)).toBeGreaterThan(
    noteAt("Chime tubes", 6, 7),
  );
  const celesta = rig("Celesta");
  expect(
    celesta.some((b) => b.spin > 0) && celesta.some((b) => b.spin < 0),
  ).toBe(true);
  expect(new Set(rig("Symphony").map((b) => b.spin)).size).toBe(3);
  expect(rig("Xylophone").some((b) => b.vy > 0)).toBe(true);
  expect(rig("Bass marimba").some((b) => b.spin < 0)).toBe(true);
});
