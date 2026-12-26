import { test, expect } from "vitest";
import { World, parse, catalog } from "./core";
import ledger from "./review.json";
function scene(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
import type { Machine } from "./collection/machines";
import type { Demolition } from "./collection/courses";
import type { Challenge } from "./collection/challenges";
test("the mosaic awards every brick exactly once and recruits both teams", () => {
  const w = new World(scene("A113-6")),
    s = w.system as Demolition;
  expect(s.initial).toBe(170);
  expect(s.active).toBe(2);
  for (let second = 1; second <= 10; second++) {
    w.advance(second);
    const [blue, red] = s.teams;
    expect(blue + red + s.blocks.length).toBe(170);
    expect(s.active).toBe(2 + blue + red);
  }
  expect(s.blocks).toHaveLength(0);
  const [blue, red] = s.teams;
  expect(w.winner).toBe(blue === red ? undefined : blue > red ? 0 : 1);
  expect(w.result?.success).toBe(true);
}, 30000);
test("the feed and original share a rhythm rule with a seeded drifting lane", () => {
  expect(scene("B113-3")).toEqual(scene("B103-1"));
  const lanes = new Set<number>();
  for (let seed = 1; seed <= 24; seed++) {
    const w = new World(scene("B113-1", seed)),
      s = w.system as Challenge;
    lanes.add(s.marked);
    w.advance(0.45);
    const [a, b] = w.bodies.filter((o) => o.id !== s.marked);
    expect(a.y).toBeCloseTo(b.y);
    expect(w.bodies[s.marked].y).not.toBeCloseTo(a.y);
    w.advance(10);
    expect(w.result?.label).toBe("LANE " + (s.marked + 1));
  }
  expect(lanes.size).toBe(3);
});
test("triangle deflectors survive until packing and the chamber bursts", () => {
  const w = new World(scene("A113-1")),
    m = w.system as Machine;
  expect(m.bars.filter((o) => o.index === 2).length).toBeGreaterThan(18);
  w.advance(10);
  expect(m.chamber?.burstAt).toBeGreaterThan(0);
}, 30000);
test("counting reveals eye pairs rather than individual eyes", () => {
  for (const tiles of [8, 12, 24]) {
    const w = new World({ ...scene("A113-7"), tiles });
    w.advance(4);
    expect(w.result).toBeUndefined();
    w.advance(10);
    expect(w.result?.label).toBe(tiles + " PAIRS");
  }
});
