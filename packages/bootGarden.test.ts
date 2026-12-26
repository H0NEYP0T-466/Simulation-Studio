import { expect, test } from "vitest";
import { catalog, World } from "./core";

function garden(seed: number, tiles = 12, speed = 1) {
  const w = new World({
    ...catalog.find((t) => t.id === "boot_garden")!.defaults,
    template: "boot_garden",
    variation: "Dynamic",
    goal: "Finish",
    count: 1,
    duration: 12,
    seed,
    tiles,
    speed,
  });
  return w;
}

test.each([8, 12, 16, 20, 24])(
  "A114-4/5/7 opens all %i petals before finishing",
  (tiles) => {
    const w = garden(42, tiles);
    w.advance(3);
    expect(w.bodies[0].y).toBeLessThan(93);
    expect(w.score).toBe(0);
    w.advance(8);
    expect(w.score).toBeGreaterThan(0);
    expect(w.score).toBeLessThan(tiles);
    expect(w.result).toBeUndefined();
    w.advance(12);
    expect(w.score).toBe(tiles);
    expect(w.result?.success).toBe(true);
    expect(w.result!.at).toBeLessThan(11);
  },
);

test("same seed replays the stem path and speed changes sprouting time", () => {
  const position = (seed: number, speed = 1) => {
    const w = garden(seed, 12, speed);
    w.advance(5);
    return w.bodies[0];
  };
  expect(position(42)).toEqual(position(42));
  expect(position(42).x).not.toBe(position(43).x);
  expect(position(42, 2).y).toBeLessThan(position(42).y);
});
