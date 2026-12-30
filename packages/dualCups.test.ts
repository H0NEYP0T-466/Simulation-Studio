import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { DualCups } from "./collection/dualCups";
import ledger from "./review";
const defaults = catalog.find((t) => t.id === "shell_game")!.defaults;
test.each([261, 262, 263, 264, 265, 266, 267, 268, 269, 270])(
  "B%i both tokens follow actual swaps",
  (i) => {
    const row = ledger.find((r) => r.files.includes("B" + i + "-1"))!;
    const c = parse({
      ...defaults,
      ...row.settings,
      ...row.presentation,
      seed: 40,
    });
    const w = new World(c),
      m = w.system as DualCups;
    expect(m).toBeInstanceOf(DualCups);
    expect(m.paths).toEqual((new World(c).system as DualCups).paths);
    expect(preflight(c).warnings).toEqual([]);
    w.advance(c.duration);
    for (const [r, path] of m.paths.entries()) {
      for (const state of path) expect(new Set(state).size).toBe(c.count);
      expect(m.position(r, m.marked[r]).x).toBeCloseTo(
        546 * ((m.answers[r] - 0.5) / c.count - 0.5),
      );
    }
    expect(w.result?.label).toBe(
      "TOP " + m.answers[0] + "   /   BOTTOM " + m.answers[1],
    );
  },
);
test("split cup limits leave classic mode unchanged", () => {
  for (const count of [1, 7])
    expect(() =>
      parse({ ...defaults, shell_style: "Split cups", count }),
    ).toThrow();
  expect(parse({ ...defaults, count: 7 }).count).toBe(7);
});
