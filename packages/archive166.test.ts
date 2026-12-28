import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import type { ClockHands } from "./collection/edgeRescue";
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
test.each(["A166-1", "A166-2", "A166-4", "B166-1"])("preflight %s", (id) =>
  expect(preflight(scene(id)).warnings).toEqual([]),
);
test("rails fill before release", () => {
  const w = new World(scene("A166-1")),
    m = w.system as Machine;
  w.advance(16);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test("clock lines up at noon", () => {
  const w = new World(scene("A166-2")),
    m = w.system as ClockHands;
  w.advance(1);
  expect(m.lock).toBe(false);
  w.advance(7);
  expect(m.lock).toBe(true);
});
test.each([
  [1, 0.9, "SAVED"],
  [1.8, 0.9, "DROPPED"],
  [1, 0.3, "DROPPED"],
] as const)("push %s reach %s", (speed, spread, outcome) => {
  const w = new World({ ...scene("A166-4"), speed, spread });
  w.advance(8);
  expect(w.result?.label).toBe(outcome);
});
