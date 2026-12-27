import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Machine } from "./collection/machines";
import { CometMatch } from "./collection/cometMatch";
import { ShadowDance } from "./collection/shadowDance";
import { Challenge } from "./collection/challenges";
import ledger from "./review.json";
function scene(ref: string, seed: number) {
  const row = ledger.find((r) => r.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([13, 40, 140])(
  "osmotic sizes progress and chamber bursts, seed %i",
  (seed) => {
    const c = scene("A140-1", seed),
      w = new World(c),
      m = w.system as Machine;
    expect(m.chamber?.osmosis).toBe(true);
    w.advance(c.duration * 0.7);
    expect(
      new Set(m.balls.filter((b) => !b.hidden).map((b) => b.tint)).size,
    ).toBeGreaterThan(1);
    w.advance(c.duration);
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([2, 3, 5])(
  "comets repeatedly cross and lock after %i cycles",
  (rounds) => {
    const c = { ...scene("A140-2", 40), rounds },
      w = new World(c),
      s = w.system as CometMatch;
    w.advance(c.duration * 0.25);
    expect(w.bodies[0].x).not.toBeCloseTo(w.bodies[1].x);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(w.bodies[0].x).toBeCloseTo(w.bodies[1].x);
    expect(w.bodies[0].y).toBeCloseTo(w.bodies[1].y);
  },
);
test("shadow delay is configurable, same choreography but phase-shifted", () => {
  const c = scene("A140-4", 40),
    a = new World(c),
    b = new World({ ...c, spread: 0.9 });
  const s = a.system as ShadowDance,
    t = b.system as ShadowDance;
  expect(t.delay).toBeGreaterThan(s.delay);
  expect(s.pose(2)).toEqual(t.pose(2));
  expect(s.pose(2)).not.toEqual(s.pose(2 - s.delay * c.duration));
  a.advance(c.duration);
  expect(a.result?.success).toBe(true);
  expect(preflight(c).warnings).toEqual([]);
});
test.each([8, 9, 12])("turned ring puzzle supports a %ix grid", (tiles) => {
  const c = { ...scene("B140-1", 40), tiles },
    w = new World(c),
    s = w.system as Challenge;
  expect(s.grid).toBe(tiles);
  w.advance(c.duration);
  expect(w.result?.success).toBe(true);
  expect(w.result?.label).toContain("ROW");
});
