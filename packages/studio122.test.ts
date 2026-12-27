import { expect, test } from "vitest";
import { catalog, World } from "./core";
import type { GiftSwing } from "./collection/giftSwing";
import type { TowerLights } from "./collection/towerLights";

function tower(tower_symbol: string, seed = 42) {
  const w = new World({
    ...catalog.find((t) => t.id === "tower_lights")!.defaults,
    count: 11,
    tiles: 15,
    tower_symbol,
    seed,
    speed: 1,
    duration: 8,
    goal: "Finish",
  });
  return { w, s: w.system as TowerLights };
}
test.each(["Heart", "Star", "Moon"])(
  "A121 lights every window before revealing the %s",
  (symbol) => {
    const { w, s } = tower(symbol);
    expect(s.illuminated).toBe(0);
    w.advance(4.4);
    expect(s.illuminated).toBe(165);
    expect(s.scanned).toBe(0);
    w.advance(6);
    expect(s.scanned).toBeGreaterThan(0);
    expect(s.scanned).toBeLessThan(165);
    w.advance(8);
    expect(s.scanned).toBe(165);
    expect(w.result?.success).toBe(true);
    expect(s.mask).toContain(true);
    expect(s.mask).toContain(false);
  },
);
test("seeded window patterns are repeatable and distinct", () => {
  expect(tower("Seeded", 42).s.mask).toEqual(tower("Seeded", 42).s.mask);
  expect(
    new Set([42, 43, 44].map((seed) => tower("Seeded", seed).s.mask.join("")))
      .size,
  ).toBe(3);
});

function gift(seed: number, gravity = 540, speed = 1) {
  const w = new World({
    ...catalog.find((t) => t.id === "gift_swing")!.defaults,
    count: 1,
    variation: "Dynamic",
    seed,
    speed,
    gravity,
    duration: 7,
    goal: "Finish",
  });
  return { w, s: w.system as GiftSwing, b: w.bodies[0] };
}
test.each([42, 43, 104, 297])(
  "A122 seed %i holds the rope taut until the apex, then falls inside the basket",
  (seed) => {
    for (const gravity of [40, 540, 700]) {
      const { w, s, b } = gift(seed, gravity);
      w.advance(0.7);
      expect(b.x).toBe(s.start);
      w.advance(3);
      expect(Math.hypot(b.x, b.y + 240)).toBeCloseTo(s.length, 7);
      expect(b.vx * s.side).toBeGreaterThan(0);
      w.advance(5.4);
      expect(s.releasedAt).toBeGreaterThan(3);
      expect(b.vy).toBeGreaterThan(0);
      expect(w.result).toBeUndefined();
      w.advance(7);
      expect(Math.abs(b.x - s.basket)).toBeLessThan(42);
      expect(s.caughtAt).toBeGreaterThan(s.releasedAt);
      expect(w.result?.success).toBe(true);
    }
  },
);
test("gift misses if the basket is moved away", () => {
  const { w, s } = gift(44);
  s.basket = s.start;
  w.advance(7);
  expect(s.caughtAt).toBe(-1);
  expect(w.result?.success).toBe(false);
});
