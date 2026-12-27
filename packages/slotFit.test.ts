import { expect, test } from "vitest";
import { catalog, World } from "./core";
import type { Puzzle } from "./collection/puzzles";

function quiz(seed: number, fit_motion: "Eight" | "Nine" = "Eight") {
  const defaults = catalog.find((t) => t.id === "fit")!.defaults;
  return new World({
    ...defaults,
    seed,
    fit_motion,
    rounds: 1,
    goal: "Finish",
  });
}

function rotations(mask: number[]) {
  let cells = mask.map((i) => [i % 4, Math.floor(i / 4)]);
  return Array.from({ length: 4 }, () => {
    cells = cells.map(([x, y]) => [-y, x]);
    const left = Math.min(...cells.map(([x]) => x));
    const top = Math.min(...cells.map(([, y]) => y));
    return cells
      .map(([x, y]) => x - left + 4 * (y - top))
      .sort((a, b) => a - b)
      .join(",");
  });
}

test.each(["Eight", "Nine"] as const)(
  "%s-square slots have exactly one match across all quarter turns",
  (motion) => {
    const positions = new Set<number>();
    for (let seed = 1; seed <= 9; seed++) {
      const { target, candidates } = (quiz(seed, motion).system as Puzzle).fit;
      positions.add(target);
      for (const mask of candidates)
        expect(new Set(mask).size).toBe(motion === "Eight" ? 8 : 9);
      const forms = candidates.map((mask) => rotations(mask).sort()[0]);
      expect(new Set(forms).size).toBe(3);
    }
    expect(positions.size).toBe(3);
  },
);

test("the eight-square boot lands in B before the finish", () => {
  const world = quiz(114);
  const fit = (world.system as Puzzle).fit;
  expect(fit.candidates[fit.target]).toEqual([0, 1, 4, 5, 8, 9, 10, 11]);
  world.advance(world.c.duration / 2);
  expect(world.result).toBeUndefined();
  world.advance(world.c.duration);
  expect(world.result).toMatchObject({ success: true, label: "SLOT B" });
});

test("the blue nine-square piece fits only C for the source seed", () => {
  const world = quiz(119, "Nine");
  const { target, candidates } = (world.system as Puzzle).fit;
  expect(target).toBe(2);
  expect(candidates[target]).toEqual([1, 4, 5, 6, 7, 8, 9, 12, 13]);
  world.advance(world.c.duration);
  expect(world.result).toMatchObject({ success: true, label: "SLOT C" });
});
