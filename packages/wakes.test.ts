import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review";
const setups = Array.from({ length: 25 }, (_, i) => 241 + i);
test.each(setups)(
  "A%i wake rotor uses contacts and fills before bursting",
  (i) => {
    const row = ledger.find((r) => r.files.includes("A" + i + "-1"))!;
    const c = parse({
      ...catalog.find((t) => t.id === "field_rotor")!.defaults,
      ...row.settings,
      ...row.presentation,
      seed: 40,
    });
    const w = new World(c),
      m = w.system as Machine;
    w.advance(2);
    expect(m.active).toBeGreaterThan(c.starters);
    expect(m.active).toBeLessThan(c.count);
    expect(m.bars.length).toBeGreaterThanOrEqual(c.arms);
    expect(m.balls[0].trail.length).toBeGreaterThan(0);
    w.advance(c.duration);
    expect(m.active).toBe(c.count);
    expect(m.chamber?.burstAt).toBeTypeOf("number");
    expect(m.balls.every((b) => Number.isFinite(b.x + b.y))).toBe(true);
  },
);
test("wake spokes follow configured shaft reach and paddle geometry", () => {
  const defaults = catalog.find((t) => t.id === "field_rotor")!.defaults;
  function frame(pin_distance: number, paddle: string) {
    const c = parse({
      ...defaults,
      rotor_pins: "Wake spokes",
      wake_style: "Plasma",
      field_mode: "Halo",
      arms: 3,
      pin_distance,
      paddle,
    });
    const w = new World(c);
    w.step();
    return (w.system as Machine).bars;
  }
  const small = frame(85, "Straight"),
    large = frame(165, "Straight");
  expect(Math.hypot(small[0].u, small[0].v)).toBeCloseTo(85);
  expect(Math.hypot(large[0].u, large[0].v)).toBeCloseTo(165);
  expect(frame(165, "Whirl").length).toBeGreaterThan(large.length);
});
