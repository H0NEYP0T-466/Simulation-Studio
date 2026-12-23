import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Hourglass, PrismRain } from "./collection/conics";
import { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
test.each([
  "A063-1",
  "A063-3",
  "B063-1",
  "B063-3",
  "A064-1",
  "A064-3",
  "B064-1",
])(
  "%s finishes from a reviewed configuration",
  (id) => {
    const report = preflight(config(id));
    const at = report.result?.at ?? report.chamber?.burstAt;
    expect(report.warnings).toEqual([]);
    expect(at).toBeGreaterThan(4);
    expect(at).toBeLessThan(9.5);
  },
  20000,
);
test("only the prism creates children, and strikes continue at capacity", () => {
  const w = new World(config("B063-3")),
    s = w.system as PrismRain;
  const b = s.balls[0];
  Object.assign(b, { x: 0, y: s.floor - s.radius, vy: 500, vx: 0 });
  w.step();
  expect(s.active).toBe(1);
  expect(b.vy).toBeLessThan(0);
  Object.assign(b, { x: 0, y: s.top + s.radius, vy: -500, vx: 0 });
  w.step();
  expect(s.strikes).toBe(1);
  expect(s.active).toBe(2);
  expect(s.balls[1].tint).toBe(2);
  w.advance(10);
  expect(s.strikes).toBe(124);
  expect(w.score).toBe(95);
  expect(s.balls.every((ball) => ball.hidden)).toBe(true);
});
test("the shower fills outside-in and leaves no twin without a slot", () => {
  const w = new World(config("B063-1")),
    s = w.system as PrismRain;
  expect(s.slots.length).toBeGreaterThanOrEqual(w.c.count - s.flying);
  w.advance(10);
  expect(w.score).toBe(879);
  expect(s.strikes).toBe(879);
  expect(s.balls.filter((ball) => ball.lane === 1)).toHaveLength(
    880 - s.flying,
  );
  expect(w.events.filter((e) => e.kind === "burst")).toHaveLength(1);
});
test("flat caps reflect and only a curved wall makes twins", () => {
  const w = new World(config("B064-1")),
    s = w.system as Hourglass;
  const b = s.balls[0];
  Object.assign(b, { x: 0, y: s.height - w.c.radius, vx: 0, vy: 400 });
  w.step();
  expect(s.active).toBe(1);
  expect(b.vy).toBeLessThan(0);
  Object.assign(b, { x: s.width(0) - w.c.radius, y: 0, vx: 400, vy: 0 });
  w.step();
  expect(s.active).toBe(2);
  expect(b.vx).toBeLessThan(0);
  expect(s.balls[1].vy * b.vy).toBeLessThan(0);
  w.advance(10);
  expect(w.score).toBe(127);
  expect(s.balls.every((ball) => ball.hidden)).toBe(true);
});
test("four moving hubs carry opposing pairs of hinged blades", () => {
  const w = new World(config("A063-3")),
    s = w.system as Machine;
  const hubs = () => s.bars.filter((b) => b.r === 20);
  expect(s.active).toBe(1);
  expect(hubs()).toHaveLength(4);
  expect(s.bars.filter((b) => b.index !== 2)).toHaveLength(16);
  const before = hubs()[0].x;
  w.advance(1);
  expect(hubs()[0].x).not.toBeCloseTo(before);
  for (const hub of hubs()) expect(Math.hypot(hub.x, hub.y)).toBeCloseTo(109);
  expect(World.restore(w.serialize()).snapshot()).toEqual(w.snapshot());
});
