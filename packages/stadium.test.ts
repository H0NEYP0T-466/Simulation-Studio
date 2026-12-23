import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Fanout, crossed } from "./collection/fanout";
import { Machine } from "./collection/machines";
import { BoostRace } from "./collection/boostRace";
import { SilkLoop, SunReel } from "./collection/folds";
import ledger from "./review.json";
function config(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
test.each([
  "A067-1",
  "A067-3",
  "B067-1",
  "B067-3",
  "A068-1",
  "A068-3",
  "B068-1",
  "B068-3",
])(
  "%s has a visible ending",
  (cut) => {
    const p = preflight(config(cut));
    expect(p.warnings).toEqual([]);
    const at = p.result?.at ?? p.chamber?.burstAt;
    expect(at).toBeGreaterThan(4);
    expect(at).toBeLessThan(9);
  },
  15000,
);
test("the heart shuttle starts at the notch and returns after 102 unique pins", () => {
  const w = new World(config("A067-1")),
    s = w.system as SilkLoop;
  expect(s.label).toBe("101 PINS LEFT");
  expect(new Set(s.pins.map((p) => JSON.stringify(p))).size).toBe(102);
  expect(s.pins[0].y).toBeGreaterThan(Math.min(...s.pins.map((p) => p.y)));
  w.advance(10);
  expect(w.score).toBe(102);
  expect(w.bodies[0]).toMatchObject(s.pins[0]);
});
test("a group of three rotates as a unit, while the next group turns against it", () => {
  const w = new World(config("B067-1")),
    s = w.system as Machine;
  const angles = [0, 1, 2, 3].map((i) => s.gate(i).angle);
  w.advance(0.4);
  const deltas = angles.map((a, i) => s.gate(i).angle - a);
  expect(deltas[0]).toBeCloseTo(deltas[2]);
  expect(deltas[3]).toBeCloseTo(-deltas[0]);
  w.advance(10);
  expect(s.openings).toBe(15);
  expect(w.bodies[0].hidden).toBe(true);
  expect(w.result?.label).toBe("ESCAPED!");
});
test("a diagonal only pays on the illuminated segment and cannot pay again on departure", () => {
  expect(crossed({ x: 115, y: 85 }, { x: 85, y: 115 }, 80)).toBe(0);
  expect(crossed({ x: 20, y: 10 }, { x: 10, y: 20 }, 80)).toBe(-1);
  expect(crossed({ x: 200, y: 160 }, { x: 160, y: 200 }, 80)).toBe(-1);
  expect(crossed({ x: 100, y: 100 }, { x: 99, y: 110 }, 80)).toBe(-1);
  expect(crossed({ x: -110, y: 90 }, { x: -90, y: 110 }, 80)).toBe(1);
});
test.each(["B067-3", "B068-3"])(
  "%s fills a bounded reservoir then showers once",
  (id) => {
    const w = new World(config(id)),
      s = w.system as Fanout;
    expect(s.active).toBe(6);
    w.advance(10);
    expect(s.active).toBe(405);
    expect(w.score).toBe(399);
    expect(w.events.filter((e) => e.kind === "burst")).toHaveLength(1);
    if (s.portal) expect(s.flashes.every((t) => t > 0)).toBe(true);
    else
      for (const e of w.events.filter((e) => e.kind === "split"))
        expect(s.margin(e.x, e.y)).toBeCloseTo(0);
    for (const stroke of [50, 212]) {
      const big = new World(
        parse({ ...config(id), count: 500, radius: 15, stroke }),
      ).system as Fanout;
      expect(big.slots.length).toBeGreaterThanOrEqual(500 - big.limit);
    }
  },
);
test("two marbles start the three-tier rotor, one starts the carrier", () => {
  const tier = new World(config("A067-3")).system as Machine;
  expect(tier.active).toBe(2);
  expect(new Set(tier.bars.map((b) => b.spin)).size).toBe(3);
  const carrier = new World(config("A068-3")).system as Machine;
  expect(carrier.active).toBe(1);
  expect(carrier.bars.filter((b) => b.r === 21)).toHaveLength(3);
  expect(carrier.bars.filter((b) => b.index === 1)).toHaveLength(6);
});
test("candy retrieval preserves 16 identities in seeded order", () => {
  const w = new World(config("A068-1")),
    s = w.system as SunReel;
  expect(new Set(s.order).size).toBe(16);
  w.advance(10);
  expect(s.caught).toBe(16);
});
test("the leader crosses the finish before a win, and seeds can change the winner", () => {
  const winners = new Set<number>();
  for (let seed = 40; seed <= 47; seed++) {
    const w = new World(config("B068-1", seed)),
      s = w.system as BoostRace;
    w.advance(2);
    expect(w.winner).toBeUndefined();
    expect(World.restore(w.serialize()).snapshot()).toEqual(w.snapshot());
    w.advance(10);
    expect(s.boosts).toBeGreaterThan(0);
    expect(s.distance[w.winner!]).toBeGreaterThanOrEqual(s.finish);
    winners.add(w.winner!);
  }
  expect(winners.size).toBeGreaterThan(1);
});
