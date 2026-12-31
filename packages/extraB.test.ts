import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { StarTrack } from "./collection/starTrack";
import { InkScene } from "./collection/inkScene";
import { MonthRace } from "./collection/monthRace";
import { MergeLab } from "./collection/mergeLab";
import { PixelCuts } from "./collection/pixelCuts";

function scene(template: string, options: Record<string, unknown>) {
  return parse({
    ...catalog.find((t) => t.id === template)!.defaults,
    duration: 6,
    seed: 42,
    ...options,
  });
}
test.each(["Browsers", "Dev tools"])(
  "matching tiers earn a %s final form",
  (merge_ladder) => {
    const c = scene("fusion", {
      fusion_vessel: "Beaker",
      merge_ladder,
      merge_goal: 5,
      count: 64,
      radius: 10,
      min_rank: 1,
      max_rank: 2,
    });
    const w = new World(c),
      lab = w.system as MergeLab;
    expect(lab.objective).toBe(merge_ladder === "Browsers" ? "FOX" : "CHAT");
    expect(w.result).toBeUndefined();
    w.advance(6);
    expect(lab.best).toBeGreaterThanOrEqual(32);
    expect(w.result?.label).toBe("UNLOCKED  " + lab.objective);
    expect(lab.merges).toBeGreaterThan(0);
    expect(World.restore(w.serialize()).result).toEqual(w.result);
  },
);
test("a missed tier reports the actual best instead of declaring victory", () => {
  const w = new World(
    scene("fusion", {
      fusion_vessel: "Beaker",
      merge_ladder: "Browsers",
      merge_goal: 8,
      count: 1,
      min_rank: 1,
      max_rank: 1,
    }),
  );
  w.advance(6);
  expect(w.result?.label).toBe("BEST IE");
});
test("the mandala tracks 60 distinct positions through 48 shuffles", () => {
  const c = scene("gold_star", {
    star_pattern: "Switch",
    star_swaps: 48,
    count: 60,
    star_lanes: 3,
  });
  const w = new World(c),
    s = w.system as StarTrack;
  expect(s.turns).toHaveLength(48);
  for (const t of s.turns) expect(new Set(t.after).size).toBe(60);
  w.advance(6);
  expect(w.result?.label).toBe("GOLD  #" + s.answer);
  expect(s.last).toBe(48);
});
test("pendulum strikes hit announced targets before revealing the scene", () => {
  const c = scene("landscape", {
    scene_subject: "Seeded",
    ink_style: "Pendulum",
    count: 100,
    rounds: 1,
  });
  const w = new World(c),
    s = w.system as InkScene;
  expect(s.rounds[0]).toHaveLength(100);
  s.rounds[0].forEach((p, i) => {
    const arm = s.arm(0, i + 1);
    expect(Math.hypot(arm.u, arm.v)).toBeCloseTo(112);
    expect(Math.hypot(arm.x - arm.u, arm.y - arm.v)).toBeCloseTo(118);
    expect(p).toMatchObject({ x: arm.x, y: arm.y });
  });
  w.advance(2);
  expect(s.last).toBe(Math.floor(s.amount * 100) - 1);
  w.advance(6);
  expect(s.last).toBe(99);
  expect(w.result?.label).toBe(s.subject.toUpperCase());
  expect(preflight(c).warnings).toEqual([]);
});
test("the last Giza cut reveals the country", () => {
  const w = new World(
    scene("pixel_cuts", { cut_subject: "Giza", cut_grid: "128", rounds: 1 }),
  );
  w.advance(6);
  expect((w.system as PixelCuts).pixels).toBe(16384);
  expect(w.result?.label).toBe("EGYPT");
});
test("one drill stalls while a different drill boosts on each stage", () => {
  const c = scene("sprint", {
    sprint_style: "Drill",
    sprint_hazards: true,
    sprint_boosts: 14,
  });
  const w = new World(c),
    s = w.system as MonthRace;
  expect(s.stalls).toHaveLength(14);
  s.stalls.forEach((id, i) => {
    expect(id).not.toBe(s.boosts[i]);
    expect(s.lanes[id][i + 1] - s.lanes[id][i]).toBeLessThan(0.2);
  });
  w.advance(6);
  expect(new Set(s.ranking).size).toBe(12);
  expect(preflight(c).warnings).toEqual([]);
});
