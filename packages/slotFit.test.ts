import { expect, test } from "vitest";
import { catalog, World } from "./core";
import type { Puzzle } from "./collection/puzzles";

function quiz(seed: number) {
  const defaults = catalog.find((t) => t.id === "fit")!.defaults;
  return new World({
    ...defaults,
    seed,
    fit_motion: "Eight",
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

test("eight-square slots have exactly one match across all quarter turns", () => {
  const positions = new Set<number>();
  for (let seed = 1; seed <= 9; seed++) {
    const { target, candidates } = (quiz(seed).system as Puzzle).fit;
    positions.add(target);
    for (const mask of candidates) expect(new Set(mask).size).toBe(8);
    const forms = candidates.map((mask) => rotations(mask).sort()[0]);
    expect(new Set(forms).size).toBe(3);
  }
  expect(positions.size).toBe(3);
});

test("the eight-square boot lands in B before the finish", () => {
  const world = quiz(114);
  const fit = (world.system as Puzzle).fit;
  expect(fit.candidates[fit.target]).toEqual([0, 1, 4, 5, 8, 9, 10, 11]);
  world.advance(world.c.duration / 2);
  expect(world.result).toBeUndefined();
  world.advance(world.c.duration);
  expect(world.result).toMatchObject({ success: true, label: "SLOT B" });
});
