import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(id: string, seed = 129) {
  return parse({
    ...catalog.find((t) => t.id === "field_rotor")!.defaults,
    ...ledger.find((r) => r.files.includes(id))!.settings,
    seed,
  });
}
test("tier pins promote blue to pink to gold without spawning", () => {
  const m = new World(config("A129-1")).system as Machine;
  const pins = m.bars.filter((p) => p.index === 2 && p.r === 12);
  expect(pins).toHaveLength(5);
  const b = m.balls[1];
  for (const [i, p] of pins.entries()) {
    Object.assign(b, { x: p.x + p.r + 2, y: p.y, vx: -300, vy: 0 });
    m.strike(b, p);
    expect(b.tint).toBe(Math.min(i + 1, 2));
  }
  expect(m.active).toBe(5);
});
test("only matching neighbors attract, conserving momentum until release", () => {
  const m = new World(config("A130-1")).system as Machine;
  const [a, b] = m.balls;
  Object.assign(a, { x: 0, y: 0, vx: 0, vy: 0 });
  Object.assign(b, { x: 20, y: 0, vx: 0, vy: 0 });
  const c = m.chamber!;
  c.cohere();
  expect(a.vx).toBe(0);
  b.tint = a.tint;
  c.cohere();
  expect(a.vx).toBeGreaterThan(0);
  expect(a.vx + b.vx).toBeCloseTo(0);
  const speed = a.vx;
  c.released = true;
  c.cohere();
  expect(a.vx).toBe(speed);
});
test.each(["A129-1", "A130-1"])(
  "%s fills and bursts",
  (id) => {
    for (const seed of [13, 42, 129, 130]) {
      const q = preflight(config(id, seed));
      expect(q.warnings).toEqual([]);
      expect(q.chamber?.active).toBe(96);
      expect(q.chamber?.burstAt).not.toBeNull();
    }
  },
  30000,
);
