import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { IceStack } from "./collection/iceStack";
import { BeaconSweep } from "./collection/beaconSweep";
const defaults = (id: string) => catalog.find((t) => t.id === id)!.defaults;
function cone(count = 8, gravity = 540, seed = 42) {
  const w = new World({
    ...defaults("ice_stack"),
    count,
    gravity,
    seed,
    speed: 1,
    variation: "Dynamic",
    duration: 8,
    goal: "Finish",
  });
  return { w, s: w.system as IceStack };
}
test.each([4, 8, 12])(
  "A126 lands %i scoops in order without skipping a layer",
  (count) => {
    const { w, s } = cone(count);
    expect(s).toBeInstanceOf(IceStack);
    expect(s.landed).toBe(0);
    for (let i = 1; i <= count; i++) {
      w.advance(i * s.interval);
      expect(s.landed).toBe(i);
      expect(w.score).toBe(i);
      if (i > 1)
        expect(w.bodies[i - 2].y - w.bodies[i - 1].y).toBeCloseTo(s.spacing);
    }
    expect(w.result?.success).toBe(true);
  },
);
test("higher gravity shortens the drop and seeds change the stack sway", () => {
  expect(cone(8, 500).s.fall).toBeLessThan(cone(8, 280).s.fall);
  const first = cone(),
    second = cone(8, 540, 43);
  first.w.advance(7);
  second.w.advance(7);
  expect(first.w.bodies[7].x).not.toBe(second.w.bodies[7].x);
});
test.each([1, 3])(
  "A127 points overhead then acquires a moving sail on each of %i sweeps",
  (rounds) => {
    const w = new World({
      ...defaults("beacon"),
      beacon_sweep: true,
      arms: 3,
      rounds,
      duration: 9,
      goal: "Finish",
    });
    const s = w.system as BeaconSweep;
    expect(s).toBeInstanceOf(BeaconSweep);
    expect(s.angle).toBeCloseTo(-Math.PI / 2);
    for (let i = 0; i < rounds; i++) {
      w.advance(((i + 0.35) * 9) / rounds);
      expect(s.tracking).toBe(false);
      w.advance(((i + 0.85) * 9) / rounds);
      expect(s.tracking).toBe(true);
      expect(s.angle).toBeCloseTo(
        Math.atan2(w.bodies[0].y + 121, w.bodies[0].x + 175),
      );
      expect(s.detected).toBe(i + 1);
    }
    expect(w.result?.success).toBe(true);
  },
);
test("beacon keeps the original motion by default", () => {
  expect(defaults("beacon").beacon_sweep).toBe(false);
  expect(new World(defaults("beacon")).system).not.toBeInstanceOf(BeaconSweep);
});
