import { test, expect } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { ConveyorPick, LevelBars } from "./collection/pickup";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function scene(id: string, seed = 40) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([1, 8, 20])(
  "claw centers, grips and lifts among %i parcels",
  (count) => {
    const c = parse({
      ...scene("A158-4", count),
      count,
      radius: 15,
      spread: 1,
    });
    const w = new World(c),
      s = w.system as ConveyorPick;
    w.advance(s.stop * c.duration);
    const b = w.bodies[s.target];
    expect(Math.abs(b.x)).toBeLessThan(1);
    expect(s.held).toBe(false);
    const y = b.y;
    w.advance(c.duration);
    expect(s.held).toBe(true);
    expect(b.y).toBeLessThan(y - 200);
    expect(w.result?.label).toBe("FOUND IT");
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([3, 5, 9])("all %i bars touch the line at completion", (count) => {
  const c = parse({ ...scene("A158-2"), count });
  const w = new World(c);
  w.advance(0.1);
  expect(new Set(w.bodies.map((b) => b.y)).size).toBeGreaterThan(1);
  w.advance(c.duration);
  expect((w.system as LevelBars).perfect).toBe(true);
  expect(w.bodies.every((b) => b.y === 0)).toBe(true);
});
test("one rotating checkpoint alternates between closed and open", () => {
  const w = new World(scene("A158-1")),
    m = w.system as Machine;
  const barriers = () =>
    m.bars.filter((b) => b.index === 2 && (b.x !== b.u || b.y !== b.v)).length;
  w.advance(0.1);
  const initial = barriers();
  w.advance(0.8);
  expect(barriers()).toBe(1 - initial);
  w.advance(16);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test("flag choices reuse the seeded tile quiz", () =>
  expect(scene("B158-1")).toEqual(scene("B098-1")));
