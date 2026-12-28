import { test, expect } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { PixelReveal } from "./collection/pixelReveal";
function config(seed: number, inscription: string, rounds = 1) {
  return parse({
    ...catalog.find((t) => t.id === "combination")!.defaults,
    seed,
    inscription,
    rounds,
    pixel_reveal: true,
    duration: 8,
    speed: 1,
  });
}
test.each(["HELLO", "A1", "READ ME!"])(
  "depth reaches zero and locks %s",
  (word) => {
    const c = config(151, word);
    const w = new World(c),
      s = w.system as PixelReveal;
    expect(s).toBeInstanceOf(PixelReveal);
    expect(s.points.length).toBeGreaterThan(40);
    expect(s.rotation.depth).toBe(1);
    w.advance(5);
    expect(w.result).toBeUndefined();
    expect(s.rotation.yaw).toBeGreaterThan(0);
    w.advance(8);
    expect(s.rotation).toEqual({ depth: 0, roll: 0, pitch: 0, yaw: 0 });
    expect(w.result?.label).toBe(word);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("blank words vary with seed and replay the same geometry", () => {
  const make = (seed: number) =>
    new World(config(seed, "")).system as PixelReveal;
  expect(make(42).word).not.toEqual(make(43).word);
  expect(make(42).points).toEqual(make(42).points);
  expect(make(42).points).not.toEqual(make(54).points);
});
