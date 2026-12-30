import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { FusionCircuit } from "./collection/fusionCircuit";
import { StarTrack } from "./collection/starTrack";
import { MergeLab } from "./collection/mergeLab";
import ledger from "./review";

function recipe(id: number) {
  const row = ledger.find((r) => r.files.includes("B" + id + "-1"))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed: 40,
  });
}

test.each(Array.from({ length: 10 }, (_, i) => i + 281))(
  "B%i keeps every light identifiable and reveals its destination",
  (id) => {
    const c = recipe(id),
      w = new World(c),
      m = w.system as StarTrack;
    expect(m).toBeInstanceOf(StarTrack);
    for (const turn of m.turns) {
      expect(new Set(turn.after).size).toBe(c.count);
      expect(turn.after).not.toEqual(turn.rotated);
    }
    w.advance(0.8 * c.duration);
    expect(w.result).toBeUndefined();
    expect(m.label).toBe("WHICH NUMBER?");
    const slot = m.slots[m.answer - 1],
      b = m.balls[m.marked];
    expect(b.x).toBeCloseTo(slot.r * Math.cos(slot.a));
    expect(b.y).toBeCloseTo(slot.r * Math.sin(slot.a));
    w.advance(c.duration);
    expect(w.result?.label).toBe("GOLD  #" + m.answer);
    expect(World.restore(w.serialize()).result).toEqual(w.result);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each(Array.from({ length: 10 }, (_, i) => i + 291))(
  "B%i preserves the initial tally in each reduction",
  (id) => {
    const c = recipe(id),
      w = new World(c),
      m = w.system as FusionCircuit;
    expect(m).toBeInstanceOf(FusionCircuit);
    const first = m.layers[0].filter((d) => d.first).length;
    expect(Math.abs(first - c.count / 2)).toBe(c.team_margin);
    m.layers.forEach((row, j) => {
      expect(row).toHaveLength(c.count / 2 ** j);
      expect(row.reduce((a, d) => a + d.total, 0)).toBe(c.count);
      expect(row.reduce((a, d) => a + d.first, 0)).toBe(first);
    });
    w.advance(c.duration * 0.5);
    expect(w.result).toBeUndefined();
    expect(m.balls.filter((b) => !b.hidden)).toHaveLength(
      m.layers[m.stage].length,
    );
    w.advance(c.duration);
    expect(w.result?.label).toBe(
      m.teams[first > c.count / 2 ? 0 : 1] + " WINS",
    );
    expect(World.restore(w.serialize()).result).toEqual(w.result);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("odd circuits advance the unmatched node and vary outcomes across seeds", () => {
  const wins = new Set<number>();
  for (let seed = 1; seed <= 20; seed++) {
    const m = new World(parse({ ...recipe(291), count: 17, seed }))
      .system as FusionCircuit;
    expect(m.layers.map((a) => a.length)).toEqual([17, 9, 5, 3, 2, 1]);
    expect(m.final.total).toBe(17);
    wins.add(m.winner);
  }
  expect(wins.size).toBe(2);
});
test("pins deflect a falling disk, and pulse clusters drops", () => {
  const m = new World(recipe(276)).system as MergeLab;
  const b = m.balls[0],
    pin = m.bumpers[0];
  b.x = pin.x;
  b.y = pin.y - b.size! - 18;
  b.vy = 170;
  m.boundary(b);
  expect(b.vy).toBeLessThan(0);
  expect(pin.flash).toBe(0);
  const pulse = recipe(278),
    w = new World(pulse),
    control = new World(parse({ ...pulse, feed_pattern: "Center" }));
  w.advance(0.15);
  control.advance(0.15);
  expect((w.system as MergeLab).emitted).toBe(2);
  expect((control.system as MergeLab).emitted).toBe(1);
});
test.each([6, 12])("B276 triggers its pegs during %i seconds", (duration) => {
  const w = new World(parse({ ...recipe(276), duration }));
  w.advance(duration);
  expect((w.system as MergeLab).bumpers.some((pin) => pin.flash >= 0)).toBe(
    true,
  );
});

test.each([
  [291, 3],
  [281, 6],
])("B%i rejects undersized contests", (id, minimum) => {
  const c = recipe(id);
  expect(() => parse({ ...c, count: minimum - 1 })).toThrow();
  const w = new World(parse({ ...c, count: minimum }));
  w.advance(c.duration);
  expect(w.result?.success).toBe(true);
});
