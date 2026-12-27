import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(ref: string, seed: number) {
  const r = ledger.find((row) => row.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === r.template)!.defaults,
    ...r.settings,
    ...r.presentation,
    seed,
  });
}
test("reversible tiers divide and step down on a rotor split", () => {
  const w = new World(config("A145-1", 40)),
    m = w.system as Machine;
  const b = m.balls[0],
    n = m.active;
  b.tint = 3;
  b.ready = 0;
  expect(m.chamber!.split(b, 1, 0)).toBe(true);
  expect([b.tint, m.balls[n].tint]).toEqual([2, 2]);
});
test.each([12, 40, 145])(
  "reversible rotor fills then bursts at seed %i",
  (seed) => {
    const q = preflight(config("A145-1", seed));
    expect(q.warnings).toEqual([]);
    expect(q.chamber?.active).toBe(96);
    expect(q.chamber?.burstAt).not.toBeNull();
  },
);
test("needle reads all twelve bars", () => {
  const c = config("B145-1", 40),
    w = new World(c);
  w.advance(c.duration);
  expect(w.result?.label).toBe("12 NOTES");
});
