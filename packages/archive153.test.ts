import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(id: string, seed: number) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([40, 153, 7])("bowl bursts with seed %i", (seed) => {
  const c = config("A153-1", seed);
  const w = new World(c),
    m = w.system as Machine;
  w.advance(c.duration);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test("all three lanes are possible", () => {
  const labels = Array.from(
    { length: 16 },
    (_, seed) => preflight(config("B153-1", seed)).result?.label,
  );
  expect(labels[7]).toBe("LANE 3");
  expect(new Set(labels)).toEqual(new Set(["LANE 1", "LANE 2", "LANE 3"]));
});
