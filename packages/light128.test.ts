import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import { lightColor, lightScale } from "./collection/rotorFixtures";
import ledger from "./review.json";
function config(seed: number) {
  return parse({
    ...catalog.find((t) => t.id === "field_rotor")!.defaults,
    ...ledger.find((r) => r.files.includes("A128-1"))!.settings,
    seed,
  });
}
test("all seven light pins contribute once to a bright shell", () => {
  const m = new World(config(128)).system as Machine;
  const pins = m.bars.filter((p) => p.index === 2 && p.r === 10);
  expect(pins).toHaveLength(7);
  const b = m.balls[0];
  for (const p of pins) {
    Object.assign(b, { x: p.x + p.r + 2, y: p.y, vx: -300, vy: 0 });
    m.strike(b, p);
  }
  expect(b.tint).toBe(127);
  expect(lightColor(127)).toBe("rgb(255,255,255)");
  expect(lightScale[127]).toBeGreaterThan(lightScale[1]);
});
test.each([13, 42, 128])("light pins fill and burst for seed %i", (seed) => {
  const q = preflight(config(seed));
  expect(q.warnings).toEqual([]);
  expect(q.chamber?.active).toBe(96);
  expect(q.chamber?.burstAt).not.toBeNull();
});
