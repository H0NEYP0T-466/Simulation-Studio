import { test, expect } from "vitest";
import { World, parse, catalog, preflight } from "./core";
import ledger from "./review.json";
import type { Machine } from "./collection/machines";
import type { RingDuel } from "./collection/paths";
import type { Demolition } from "./collection/courses";
function scene(cut: string) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed: 42,
  });
}
test("the rocket must clear its exhaust, fins and cabin before release", () => {
  const w = new World(scene("A090-4"));
  const system = w.system as Demolition;
  expect(system.blocks).toHaveLength(134);
  w.advance(3);
  expect(system.blocks.length).toBeGreaterThan(0);
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(w.score).toBe(134);
  expect(w.result?.label).toBe("LIFTOFF");
});
test("the shutter counts each wave once, including the final two apertures", () => {
  const c = scene("B090-3");
  const w = new World(c);
  for (const [i, n] of [1, 22, 64, 186, 508].entries()) {
    w.advance(i * 2 + 1.9);
    expect(w.score).toBe(n);
  }
  expect(w.result?.label).toBe("ONE FOCUS");
  expect(preflight(c).warnings).toEqual([]);
});
test("stacked competitors use separate centers and require nine escapes", () => {
  const w = new World(scene("A091-4"));
  const duel = w.system as RingDuel;
  expect(duel.center(0)).toBe(duel.center(1));
  expect(duel.centerY(1) - duel.centerY(0)).toBeGreaterThan(duel.radius(8) * 2);
  w.advance(10);
  expect(Math.max(...duel.cleared)).toBe(9);
  expect(Math.min(...duel.cleared)).toBeLessThan(9);
});
test("the pin layout and starting population change actual collision geometry", () => {
  for (const [cut, n, initial] of [
    ["A090-3", 18, 1],
    ["A091-3", 27, 2],
  ] as const) {
    const c = scene(cut),
      w = new World(c);
    const system = w.system as Machine;
    expect(system.active).toBe(initial);
    expect(system.bars.filter((b) => b.r === 4 && b.index === 2)).toHaveLength(
      n,
    );
    w.advance(10);
    expect(w.score).toBe(96 - initial);
    expect(system.chamber?.burstAt).toBeGreaterThan(0);
  }
}, 30000);
