import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { MeltingClock } from "./collection/meltingClock";
function config(seed: number, pull = 75) {
  return parse({
    ...catalog.find((t) => t.id === "melting_clock")!.defaults,
    seed,
    pull,
    duration: 9,
  });
}
test.each([13, 40, 145])(
  "supported dial stays round before overhang melts at seed %i",
  (seed) => {
    const c = config(seed),
      w = new World(c),
      s = w.system as MeltingClock;
    expect(s).toBeInstanceOf(MeltingClock);
    expect(s.balls).toHaveLength(12);
    const initial = s.balls[3].y;
    w.advance(1);
    expect(s.balls[3].y).toBe(initial);
    w.advance(6);
    expect(s.balls[3].y).toBeGreaterThan(initial + 80);
    expect(w.result).toBeUndefined();
    w.advance(9);
    expect(s.balls[3].y).toBeGreaterThan(initial + 170);
    expect(s.balls[8].y).toBeCloseTo(-65);
    expect(w.result?.label).toBe("MELTED");
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("pull controls sag, seed replays the dial", () => {
  const scene = (seed: number, pull: number) => {
    const w = new World(config(seed, pull));
    w.advance(9);
    const s = w.system as MeltingClock;
    return [s.balls[3].y, s.delay, s.tilt];
  };
  expect(scene(1, 50)).toEqual(scene(1, 50));
  expect(scene(2, 50)).not.toEqual(scene(1, 50));
  expect(scene(1, 120)[0]).toBeGreaterThan(scene(1, 15)[0]);
});
