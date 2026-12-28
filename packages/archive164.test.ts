import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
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
test.each(["A164-1", "A164-2", "B164-1"])("preflight %s", (id) =>
  expect(preflight(scene(id)).warnings).toEqual([]),
);
test("growing corner rotor has no field pulses", () => {
  const w = new World(scene("A164-1")),
    m = w.system as Machine;
  w.advance(0.2);
  const start = Math.max(...m.bars.map((b) => b.r));
  w.advance(8);
  expect(m.pulsing).toBe(false);
  expect(Math.max(...m.bars.map((b) => b.r))).toBeGreaterThan(start);
  w.advance(16);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test("15 independent rails converge", () => {
  const w = new World(scene("A164-2"));
  w.advance(0.8);
  expect(new Set(w.bodies.map((b) => b.y)).size).toBe(15);
  expect(new Set(w.bodies.map((b) => b.x)).size).toBe(15);
  w.advance(8);
  expect(w.result?.label).toBe("15 RAILS ALIGNED");
});
