import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { MonthRace } from "./collection/monthRace";

function setup(style: string, seed = 99, boosts = 9, count = 12) {
  const scene = parse({
    ...catalog.find((t) => t.id === "sprint")!.defaults,
    sprint_style: style,
    seed,
    sprint_boosts: boosts,
    count,
    duration: 6,
  });
  const w = new World(scene);
  return { w, scene, m: w.system as MonthRace };
}
test.each([
  "Grand Prix",
  "Stadium",
  "Drill",
  "Ocean",
  "Rocket",
  "Downhill",
  "Buggy",
  "Penguin",
  "Bike",
  "Meteor",
])("Month race %s finishes with twelve ranked racers", (style) => {
  const { w, scene, m } = setup(style);
  expect(m.style).toBe(style);
  expect(preflight(scene).warnings).toEqual([]);
  expect(m.boosts).toHaveLength(9);
  expect(m.boosts.every((b, i) => i === 0 || b !== m.boosts[i - 1])).toBe(true);
  w.advance(0.74);
  expect(m.leader).toBe(m.boosts[0]);
  w.advance(2);
  const positions = m.distance.slice();
  expect(w.result).toBeUndefined();
  w.advance(3.9);
  expect(m.distance.every((d, i) => d >= positions[i])).toBe(true);
  w.advance(6);
  expect(w.result?.success).toBe(true);
  expect(new Set(m.ranking).size).toBe(12);
  expect(w.score).toBe(12);
  expect(m.ranking[0]).toBe(w.winner);
});
test("Seeded course, boosts and results are reproducible and vary by seed", () => {
  function race(seed: number) {
    const { w, m } = setup("Seeded", seed, 24, 1);
    w.advance(6);
    return [m.style, m.boosts, m.ranking];
  }
  expect(race(9)).toEqual(race(9));
  expect(race(9)).not.toEqual(race(15));
});
test("Single boost ranks by crossing time even within the same simulation step", () => {
  const { w, m } = setup("Stadium", 42, 1);
  w.advance(6);
  expect(m.ranking).toEqual(
    m.lanes.map((_, i) => i).sort((a, b) => m.lanes[b][1] - m.lanes[a][1]),
  );
});

test("race speed alters pacing while preserving the seeded podium", () => {
  const { scene } = setup("Ocean");
  const races = [0.3, 4].map((speed) => new World(parse({ ...scene, speed })));
  races.forEach((w) => w.advance(2));
  const [slow, fast] = races.map((w) => w.system as MonthRace);
  expect(fast.phase).toBeGreaterThan(slow.phase);
  races.forEach((w) => w.advance(6));
  expect(fast.ranking).toEqual(slow.ranking);
  expect(slow.ranking).toHaveLength(12);
});
