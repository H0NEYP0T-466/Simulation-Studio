import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { BassDrop, PaintFlood } from "./collection/arcade";
import { Machine } from "./collection/machines";
import { anvilHit, dye, contour } from "./collection/sifters";

function scene(id: string) {
  return catalog.find((t) => t.id === id)!.defaults;
}
test("each pad earns one pitched event at its landing tick", () => {
  const w = new World(scene("bass_drop"));
  const m = w.system as BassDrop;
  w.advance(10);
  const notes = w.events.filter((e) => e.kind === "escape");
  expect(notes).toHaveLength(13);
  expect(notes.at(-1)?.time).toEqual(w.result?.at);
  notes.forEach((e, i) => {
    expect(e.x).toBeCloseTo(m.pads[i].x);
    expect(e.y).toBeCloseTo(0);
    expect(e.hz).toBeCloseTo(220 * 2 ** (m.pads[i].note / 12));
    expect(Math.abs(e.time - m.beat * (i + 1))).toBeLessThanOrEqual(1 / 240);
  });
  const other = new World({ ...w.c, seed: 43 }).system as BassDrop;
  expect(other.pads.map((p) => p.note)).not.toEqual(m.pads.map((p) => p.note));
});
test("paint transfers ownership once and the buzzer freezes both totals", () => {
  const w = new World(scene("paint_flood"));
  const m = w.system as PaintFlood;
  expect(w.grid.every((x) => x === -1)).toBe(true);
  m.stamp(0, 0, 1);
  m.stamp(0, 0, 1);
  expect(m.totals).toEqual([0, 3]);
  m.stamp(1, 1, 0);
  expect(m.totals).toEqual([5, 1]);
  w.advance(m.deadline);
  const grid = [...w.grid];
  w.advance(10);
  expect(w.grid).toEqual(grid);
  expect(m.totals).toEqual(
    [0, 1].map((i) => grid.filter((v) => v === i).length),
  );
  expect(w.result?.at).toBeCloseTo(m.deadline);
});
test("a color shift changes which sector can clone the next marble", () => {
  const m = new World(scene("chroma_shift")).system as Machine;
  const b = m.balls[0];
  Object.assign(b, { x: 0, y: 290 });
  anvilHit(m, b);
  expect(m.active).toBe(5);
  dye(m, b, 1);
  dye(m, b, 1);
  expect(m.shifts).toBe(1);
  anvilHit(m, b);
  expect(m.active).toBe(6);
  expect(m.balls[5].tint).toBe(1);
  expect(m.w.score).toBe(1);
});
test("rocker reverses and the unlit central bearing cannot split", () => {
  const m = new World(scene("anvil_rocker")).system as Machine;
  const b = m.balls[0];
  Object.assign(b, { x: 35, y: 13, vx: 0, vy: -400 });
  m.strike(b, m.bars[0]);
  expect(b.vy).toBeGreaterThan(0);
  expect(m.active).toBe(5);
  const spin = m.bars[0].spin;
  m.w.advance(0.9);
  expect(m.bars[0].spin * spin).toBeLessThan(0);
});
test("the crank moves its pivot and the flex shaft keeps every joint connected", () => {
  const m = new World(scene("orbit_cross")).system as Machine;
  const x = m.bars[0].x;
  m.w.advance(1);
  expect(m.bars[0].x).not.toBeCloseTo(x);
  expect(Math.hypot(m.bars[0].x, m.bars[0].y)).toBeCloseTo(x);
  const flex = new World(scene("flex_bar")).system as Machine;
  flex.w.advance(1.8);
  for (let i = 1; i < flex.bars.length; i++) {
    if (i === flex.c.arms) continue;
    expect(flex.bars[i].x).toBeCloseTo(flex.bars[i - 1].u);
    expect(flex.bars[i].y).toBeCloseTo(flex.bars[i - 1].v);
  }
  expect(contour(0)).toBeCloseTo(contour(Math.PI / 4));
  expect(contour(0)).toBeLessThan(contour(Math.PI / 8));
});
