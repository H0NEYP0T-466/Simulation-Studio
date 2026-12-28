import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { cornersPath } from "./collection/puzzles";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(id: string, seed: number) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([1, 2, 3, 4])(
  "rotating rim with %i gaps ejects and bursts",
  (ring_gaps) => {
    const c = parse({ ...config("A152-1", 40), ring_gaps });
    const w = new World(c),
      m = w.system as Machine;
    w.advance(c.duration);
    expect(m.chamber?.exits.length).toBeGreaterThan(0);
    expect(m.wall).toBe(240);
    expect(m.chamber?.burstAt).not.toBeNull();
  },
);
test("corner route uses twelve unique edges with seeded answers", () => {
  const edges = cornersPath
    .slice(1)
    .map((p, i) => [p.join(), cornersPath[i].join()].sort().join("/"));
  expect(new Set(edges).size).toBe(12);
  for (const seed of [39, 40, 41])
    expect(preflight(config("B152-1", seed)).result?.label).toBe(
      "ABC"[seed % 3] + " / 12 EDGES",
    );
});
