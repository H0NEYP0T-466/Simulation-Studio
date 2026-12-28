import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(ref: string, seed: number) {
  const r = ledger.find((row) => row.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === r.template)!.defaults,
    ...r.settings,
    ...r.presentation,
    seed,
  });
}
test.each([6, 8, 10])(
  "polygon containment and takeover for %i sides",
  (arena_sides) => {
    const c = parse({ ...config("A151-1", 40), arena_sides });
    const w = new World(c),
      m = w.system as Machine;
    const b = m.balls[0];
    b.x = 310;
    b.y = 0;
    b.vx = 100;
    expect(m.contain(b)).toBe(true);
    expect(b.vx).toBeLessThan(0);
    expect(b.x).toBeLessThanOrEqual(305 * Math.cos(Math.PI / arena_sides));
    const replay = new World(c);
    replay.advance(c.duration);
    expect((replay.system as Machine).chamber?.burstAt).not.toBeNull();
    expect(
      replay.bodies.filter((b) => "tint" in b && b.tint === 7).length,
    ).toBeGreaterThan(c.count / 2);
  },
);
test.each(["A151-1", "A151-2", "A151-4", "B151-1"])("preflight %s", (id) => {
  const q = preflight(config(id, 40));
  expect(q.warnings).toEqual([]);
  if (id === "B151-1") expect(q.result?.label).toBe("83 TILES DOWN");
});
