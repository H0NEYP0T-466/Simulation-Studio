import { expect, test } from "vitest";
import { catalog, World } from "./core";
import type { Keys } from "./collection/keys";
import type { MidnightSnack } from "./collection/midnightSnack";

function keys(seed: number, rounds = 1) {
  const w = new World({
    ...catalog.find((t) => t.id === "fit")!.defaults,
    fit_motion: "Keys",
    seed,
    rounds,
    duration: 9,
    goal: "Finish",
  });
  return { w, s: w.system as Keys };
}

test("A119 rejects both wrong tooth profiles before lifting the shackle", () => {
  const winners = new Set<number>();
  const profiles = new Set<string>();
  for (const seed of [42, 43, 44, 45, 46, 47]) {
    const { w, s } = keys(seed);
    expect(s.profiles).toEqual(keys(seed).s.profiles);
    profiles.add(JSON.stringify(s.profiles));
    expect(s.profiles.filter((_, i) => s.fits(i))).toEqual([s.lock]);
    w.advance(5);
    expect(s.tried).toBe(2);
    expect(s.unlocked).toBe(false);
    expect(w.result).toBeUndefined();
    w.advance(9);
    expect(s.profiles[s.active]).toEqual(s.lock);
    expect(s.unlocked).toBe(true);
    expect(w.result?.label).toBe("KEY " + (s.active + 1) + " FITS");
    winners.add(s.active);
  }
  expect(winners.size).toBe(3);
  expect(profiles.size).toBeGreaterThan(1);
});

test("each key round resets and only the last round resolves", () => {
  const { w, s } = keys(42, 2);
  w.advance(4);
  expect(s.unlocked).toBe(true);
  expect(w.result).toBeUndefined();
  w.advance(5);
  expect(s.unlocked).toBe(false);
  w.advance(9);
  expect(w.score).toBe(2);
  expect(w.result?.success).toBe(true);
});

function snack(seed: number, rounds = 4) {
  const w = new World({
    ...catalog.find((t) => t.id === "midnight_snack")!.defaults,
    count: 15,
    seed,
    rounds,
    duration: 8,
    variation: "Dynamic",
    goal: "Finish",
  });
  return { w, s: w.system as MidnightSnack };
}
test.each([1, 4, 7])("A120 consumes all chips in %i bites", (rounds) => {
  const { w, s } = snack(42, rounds);
  let before = 15;
  for (let i = 1; i <= rounds; i++) {
    w.advance((8 * 0.72 * i) / rounds);
    const visible = w.bodies.filter((b) => !b.hidden).length;
    expect(s.bites).toBe(i);
    expect(visible).toBeLessThanOrEqual(before);
    before = visible;
  }
  expect(before).toBe(0);
  w.advance(8);
  expect(w.score).toBe(rounds);
  expect(w.result?.success).toBe(true);
});
test("seeded stars and chips replay", () => {
  expect(snack(22).s.stars).toEqual(snack(22).s.stars);
  expect(snack(22).w.bodies).not.toEqual(snack(21).w.bodies);
});
