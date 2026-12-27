import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(seed: number) {
  return parse({
    ...catalog.find((t) => t.id === "field_rotor")!.defaults,
    ...ledger.find((r) => r.files.includes("A131-1"))!.settings,
    seed,
  });
}
test("immiscible color groups are replaced by short range attraction across colors", () => {
  const m = new World(config(131)).system as Machine;
  expect(m.bars.filter((p) => p.index === 2 && p.r === 11)).toHaveLength(6);
  const [a, b] = m.balls;
  Object.assign(a, { x: 0, y: 0, vx: 0, vy: 0 });
  Object.assign(b, { x: 18, y: 0, vx: 0, vy: 0 });
  expect(a.tint).not.toEqual(b.tint);
  m.chamber!.cohere();
  expect(a.vx).toBeGreaterThan(0);
  expect(a.vx + b.vx).toBeCloseTo(0);
});
test.each([13, 42, 131])("droplets fill and burst for seed %i", (seed) => {
  const q = preflight(config(seed));
  expect(q.warnings).toEqual([]);
  expect(q.chamber?.active).toBe(96);
  expect(q.chamber?.burstAt).not.toBeNull();
});
