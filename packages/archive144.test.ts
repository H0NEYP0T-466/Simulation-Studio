import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Machine } from "./collection/machines";
import { CapsuleLanding } from "./collection/capsuleLanding";
import { Puzzle } from "./collection/puzzles";
import ledger from "./review.json";
function scene(ref: string, seed: number) {
  const row = ledger.find((r) => r.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([13, 40, 144])(
  "mass attraction rotor fills and bursts, seed %i",
  (seed) => {
    const c = scene("A144-1", seed),
      w = new World(c),
      m = w.system as Machine;
    expect(c.mass_gravity).toBe(true);
    w.advance(c.duration);
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([2, 4, 6])(
  "capsule lands on central pad at the ending, rounds %i",
  (rounds) => {
    const c = { ...scene("A144-2", 40), rounds, radius: rounds * 2 + 6 },
      w = new World(c),
      s = w.system as CapsuleLanding;
    w.advance(c.duration);
    expect(w.result?.label).toBe("PERFECT");
    expect(w.bodies[0].x).toBe(0);
    expect(w.bodies[0].y + c.radius * 1.8).toBeCloseTo(s.pad);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("inward spider web completes adjustable spokes and rings", () => {
  const c = scene("A144-4", 40),
    w = new World(c);
  expect(c.web_inward).toBe(true);
  w.advance(c.duration);
  expect(w.result?.label).toContain(String(c.arms * c.rings));
  expect(preflight(c).warnings).toEqual([]);
});
function canonical(cells: number[]) {
  let pts = cells.map((x) => [x % 5, Math.floor(x / 5)]);
  const forms: string[] = [];
  for (let i = 0; i < 4; i++) {
    const mnX = Math.min(...pts.map((p) => p[0])),
      mnY = Math.min(...pts.map((p) => p[1]));
    forms.push(
      pts
        .map(([x, y]) => [x - mnX, y - mnY].join(","))
        .sort()
        .join(";"),
    );
    pts = pts.map(([x, y]) => [-y, x]);
  }
  return forms.sort()[0];
}
test.each([13, 40, 144])(
  "eleven-cell options are distinct under rotation, seed %i",
  (seed) => {
    const c = scene("B144-1", seed),
      w = new World(c),
      s = w.system as Puzzle;
    expect(s.fit.candidates.every((a) => a.length === 11)).toBe(true);
    expect(new Set(s.fit.candidates.map(canonical)).size).toBe(3);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(preflight(c).warnings).toEqual([]);
  },
);
