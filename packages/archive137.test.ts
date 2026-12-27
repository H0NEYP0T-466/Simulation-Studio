import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { SquareFrame } from "./collection/squareFrame";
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
test.each([13, 40, 137])(
  "hierarchical tier rotor reuses its existing completion rule, seed %i",
  (seed) => {
    const c = scene("A137-1", seed);
    expect(c.rotor_pins).toBe("Tier pins");
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([2, 3, 6])(
  "rotated square frame finishes in alignment after %i configurable cycles",
  (rounds) => {
    const c = { ...scene("A137-2", 40), rounds },
      w = new World(c),
      s = w.system as SquareFrame;
    let moved = false;
    for (const f of [0.13, 0.23, 0.33, 0.43]) {
      w.advance(c.duration * f);
      moved ||= s.scale !== 1;
    }
    expect(moved).toBe(true);
    w.advance(c.duration);
    expect(s.rotation).toBe(0);
    expect(s.scale).toBe(1);
    expect(w.result?.success).toBe(true);
  },
);
test("the existing moire scene runs through the two configurable cycles", () => {
  const c = scene("A137-4", 40),
    w = new World(c);
  w.advance(c.duration);
  expect(w.result?.success).toBe(true);
});
test.each([12, 20, 24])(
  "equal square layouts reveal %i tiles each",
  (tiles) => {
    const c = { ...scene("B137-1", 40), tiles },
      w = new World(c),
      p = w.system as Puzzle;
    expect(p.groups).toEqual([tiles, tiles]);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(w.result?.label).toContain("TIE");
  },
);
