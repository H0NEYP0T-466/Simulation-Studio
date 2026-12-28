import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import type { Machine } from "./collection/machines";
import type { SockEscape } from "./collection/sockEscape";
import ledger from "./review.json";
function scene(id: string, seed: number) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([7, 40, 156])("bumpers orbit and release %i", (seed) => {
  const c = scene("A156-1", seed),
    w = new World(c),
    m = w.system as Machine;
  const pins = () => m.bars.filter((b) => b.index === 2 && b.r === 17);
  expect(pins()).toHaveLength(3);
  const x = pins()[0].x;
  w.advance(0.3);
  expect(pins()[0].x).not.toBeCloseTo(x);
  w.advance(c.duration);
  expect(m.chamber?.burstAt).not.toBeNull();
});
test.each([1, 41, 156])("eleven shrinking gaps remain passable %i", (seed) => {
  const c = scene("A156-2", seed),
    w = new World(c),
    m = w.system as Machine;
  for (let i = 1; i < c.rings; i++)
    expect(m.gate(i).gap).toBeLessThan(m.gate(i - 1).gap);
  w.advance(c.duration);
  expect(m.openings).toBe(11);
  expect(w.result?.label).toBe("ESCAPED!");
});
test.each([2, 42, 156])("sock stays inside until door opens %i", (seed) => {
  const c = scene("A156-4", seed),
    w = new World(c),
    s = w.system as SockEscape;
  w.advance(4);
  expect(s.door).toBe(0);
  expect(s.flight).toBe(0);
  w.advance(c.duration);
  expect(s.door).toBe(1);
  expect(w.bodies[0].x + 103).toBeLessThan(340);
  expect(w.result?.label).toBe("ESCAPED");
});
test("green stripe illusion reuses B096", () =>
  expect(scene("B156-1", 43)).toEqual(scene("B096-1", 43)));
