import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import type { InkRace } from "./collection/lavaClimb";
import ledger from "./review";
function scene(id: string, seed = 40) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each(["A161-1", "A161-2", "A161-4", "B161-1"])("preflight %s", (id) =>
  expect(preflight(scene(id)).warnings).toEqual([]),
);
test("pulse sectors alternate before rupture", () => {
  const w = new World(scene("A161-1")),
    m = w.system as Machine;
  const states = new Set<boolean>();
  for (let i = 1; i <= 20; i++) {
    w.advance(i / 10);
    states.add(m.pulsing);
  }
  expect(states.size).toBe(2);
  w.advance(16);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test("seven marbles converge", () => {
  const w = new World(scene("A161-2"));
  w.advance(0.65);
  expect(new Set(w.bodies.map((b) => b.x)).size).toBeGreaterThan(1);
  w.advance(7);
  expect(w.bodies.every((b) => b.x === 0)).toBe(true);
});
test.each([
  [1, "SURFACED"],
  [0.3, "CAUGHT BY INK"],
] as const)("ink race speed %s", (speed, label) => {
  const w = new World({ ...scene("A161-4"), speed });
  w.advance(2);
  expect((w.system as InkRace).ink).toBeLessThan(365);
  w.advance(7);
  expect(w.result?.label).toBe(label);
});
test("second column bridge closes before the cascade", () => {
  const w = new World(scene("B161-1"));
  const s = w.system as import("./collection/pivot").PivotChain;
  expect(s.pivots.findIndex((p) => p.lock)).toBe(18);
  w.advance(1.48);
  expect(s.locked).toBe(true);
  w.advance(10);
  expect(w.result?.label).toBe("95 TILES DOWN");
});
