import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(seed: number) {
  return parse({
    ...catalog.find((t) => t.id === "field_rotor")!.defaults,
    ...ledger.find((r) => r.files.includes("A125-1"))!.settings,
    seed,
  });
}
test("upper pins cool, lower pins heat and splits inherit temperature", () => {
  const m = new World(config(125)).system as Machine;
  const pins = m.bars.filter((p) => p.index === 2 && p.r === 13);
  expect(pins).toHaveLength(4);
  const b = m.balls[0];
  for (const [side, tint] of [
    [1, 1],
    [1, 2],
    [1, 2],
    [-1, 1],
    [-1, 0],
    [-1, 0],
    [1, 1],
  ]) {
    const p = pins.find((o) => o.y * side > 0)!;
    Object.assign(b, { x: p.x + p.r + 2, y: p.y, vx: -300, vy: 0 });
    m.strike(b, p);
    expect(b.tint).toBe(tint);
  }
  b.ready = 0;
  expect(m.chamber!.split(b, 1, 0)).toBe(true);
  expect(m.balls[4].tint).toBe(1);
});
test.each([13, 42, 125])("thermal rotor bursts for seed %i", (seed) => {
  const q = preflight(config(seed));
  expect(q.warnings).toEqual([]);
  expect(q.chamber?.active).toBe(96);
  expect(q.chamber?.burstAt).not.toBeNull();
});
