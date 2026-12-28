import { test, expect } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { UmbrellaRain } from "./collection/umbrellaRain";
function scene(seed: number, rounds = 5) {
  return parse({
    ...catalog.find((t) => t.id === "rain")!.defaults,
    umbrella_rain: true,
    seed,
    rounds,
    count: 82,
    duration: 8,
  });
}
test.each([3, 5, 7])("all %i canopies receive impact cues", (rounds) => {
  const c = scene(155, rounds),
    w = new World(c),
    s = w.system as UmbrellaRain;
  expect(s).toBeInstanceOf(UmbrellaRain);
  expect(w.result).toBeUndefined();
  w.advance(8);
  expect(s.hits.every((n) => n > 0)).toBe(true);
  expect(w.score).toBe(rounds);
  const hits = w.events.filter(
    (e) => e.kind === "impact" || e.kind === "escape",
  );
  expect(hits.length).toBe(s.hits.reduce((a, b) => a + b, 0));
  expect(
    hits.every((e, i) => i === 0 || e.time - hits[i - 1].time >= 0.09),
  ).toBe(true);
  expect(w.result?.success).toBe(true);
  expect(preflight(c).warnings).toEqual([]);
});
test("rain timing and impact pitches replay", () => {
  const play = (seed: number) => {
    const w = new World(scene(seed));
    w.advance(4);
    return w.events;
  };
  expect(play(10)).toEqual(play(10));
  expect(play(10)).not.toEqual(play(11));
});
