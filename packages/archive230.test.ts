import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import ledger from "./review";
function scene(id: string, seed = 40) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
import type { Machine } from "./collection/machines";
import { threadTeams } from "./variation";
const folders = [226, 227, 228, 229, 230];
test.each(folders)("A%i seats every marble before release", (i) => {
  const c = scene("A" + i + "-1"),
    w = new World(c),
    m = w.system as Machine;
  w.advance(c.duration * 0.25);
  expect(m.chamber?.burstAt).toBeNull();
  expect(m.active).toBeLessThan(c.count);
  w.advance(c.duration);
  expect(m.reservoir?.landed.size).toBe(c.count);
  expect(m.chamber?.burstAt).toBeTypeOf("number");
  expect(m.chamber!.burstAt!).toBeLessThan(c.duration - 0.4);
});
test.each(folders)("A%i teams replay", (i) => {
  const c = scene("A" + i + "-4");
  expect(new Set(threadTeams(c)).size).toBe(6);
  expect(threadTeams(c)).toEqual(threadTeams(scene("A" + i + "-2")));
  expect(threadTeams(c)).not.toEqual(threadTeams({ ...c, seed: 41 }));
  expect(preflight(c).warnings).toEqual([]);
});
test.each(folders)("B%i preflight", (i) =>
  expect(preflight(scene("B" + i + "-1")).warnings).toEqual([]),
);
test("mixed rosters respect count and bounds", () => {
  const c = { ...scene("A226-4"), team_set: "Mixed", count: 4 };
  expect(new Set(threadTeams(c)).size).toBe(4);
  expect(() => parse({ ...c, count: 7 })).toThrow();
  expect(() => parse({ ...c, team_set: "bad" })).toThrow();
});
test("trapdoor marbles settle entirely below the gate", () => {
  const c = scene("A227-1"),
    w = new World(c);
  w.advance(0.8 * c.duration);
  const r = (w.system as Machine).reservoir!;
  expect(r.landed.size).toBeGreaterThan(40);
  for (const i of r.landed) expect(w.bodies[i].y).toBeGreaterThan(-52);
});
test("the longer Game Night edit keeps the contest moving", () => {
  const c = scene("A227-4", 46),
    w = new World(c);
  w.advance(c.duration);
  expect(w.result!.at).toBeGreaterThan(c.duration * 0.5);
});
