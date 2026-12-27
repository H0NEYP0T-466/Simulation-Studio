import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Machine } from "./collection/machines";
import { RailWave } from "./collection/railWave";
import { DominoShortcut } from "./collection/dominoShortcut";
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
test.each([13, 40, 143])(
  "branching compact rotor fills and bursts, seed %i",
  (seed) => {
    const c = scene("A143-1", seed),
      w = new World(c),
      m = w.system as Machine;
    w.advance(c.duration);
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(m.active).toBe(c.count);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([12, 17, 24])("gold wave aligns all %i rails", (count) => {
  const c = { ...scene("A143-2", 40), count },
    w = new World(c),
    s = w.system as RailWave;
  expect(s.gold).toBe(true);
  w.advance(c.duration);
  expect(w.result?.success).toBe(true);
  expect(s.balls.every((b) => b.x === 0)).toBe(true);
});
test.each([1.05, 1.12, 1.24, 1.34])(
  "shorter domino path wins and both reach the bells, ratio %i",
  (path_ratio) => {
    const c = { ...scene("A143-4", 40), path_ratio, pink_speed: 1 },
      w = new World(c),
      s = w.system as DominoShortcut;
    w.advance(s.finishTimes[0] * s.timeScale + 0.02);
    expect(s.down(0)).toBe(s.perLane);
    expect(w.winner).toBe(0);
    expect(s.down(1)).toBeLessThan(s.perLane);
    w.advance(c.duration);
    expect(s.down(1)).toBe(s.perLane);
    expect(w.result?.success).toBe(true);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("B143 reuses prior rhythm drift", () => {
  const c = scene("B143-1", 40);
  expect(c.template).toBe("rhythm");
  expect(c.beat_shape).toBe("Square");
  expect(preflight(c).warnings).toEqual([]);
});

test("fast pink lane wins while green still completes at low global speed", () => {
  const c = parse({ ...scene("A143-4", 40), speed: 0.3, pink_speed: 1.8 });
  const w = new World(c),
    s = w.system as DominoShortcut;
  w.advance(s.finishTimes[1] * s.timeScale + 0.02);
  expect(w.result?.label).toBe("PINK WINS");
  expect(w.winner).toBe(1);
  expect(s.down(0)).toBeLessThan(s.perLane);
  w.advance(c.duration);
  expect(s.down(0)).toBe(s.perLane);
  expect(w.winner).toBe(1);
  expect(preflight(c).warnings).toEqual([]);
});
test("matched speeds give a seeded race and allow a true draw", () => {
  function result(seed: number) {
    const c = parse({
      ...scene("A143-4", seed),
      variation: "Dynamic",
    });
    const w = new World(c);
    w.advance(c.duration);
    return w.result?.label;
  }
  expect(result(1)).toBe("PINK WINS");
  expect(result(2)).toBe("GREEN WINS");
  expect(result(1)).toBe("PINK WINS");
  const c = parse({
    ...scene("A143-4", 2),
    variation: "Classic",
    pink_speed: 1.24,
  });
  const tied = new World(c);
  tied.advance(c.duration);
  expect(tied.result?.label).toBe("DRAW");
  expect(tied.winner).toBeUndefined();
});
