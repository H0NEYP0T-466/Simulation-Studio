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
const ids = Array.from({ length: 55 }, (_, index) => {
  const folder = index + 171;
  return "A" + folder + (folder >= 201 && folder <= 220 ? "-2" : "-4");
});
test.each(ids)("studio %s completes", (id) =>
  expect(preflight(scene(id)).warnings).toEqual([]),
);
test("skater reveals the eyes", () => {
  const w = new World(scene("A171-4"));
  w.advance(9);
  expect(w.result?.label).toBe("AWAKE");
});
test.each([
  ["A201-2", 610],
  ["A203-2", 466],
  ["A211-2", 377],
] as const)("light sequence %s counts rays at convergence", (id, count) => {
  const c = scene(id);
  const w = new World(c);
  w.advance(c.duration);
  expect(w.system).toMatchObject({ population: count, stage: c.rounds });
  expect(w.result?.label).toBe("IN SYNC");
});
test("unknown light paths fail validation", () =>
  expect(() => parse({ ...scene("A201-2"), light_path: "missing" })).toThrow());

test("country thread pools validate, vary by seed and replay", () => {
  const c = { ...scene("A221-4"), countries: "" };
  const teams = (seed: number) =>
    (
      new World(parse({ ...c, seed }))
        .system as import("./collection/challenges").Challenge
    ).teams;
  expect(teams(12)).toEqual(teams(12));
  expect(teams(12)).not.toEqual(teams(14));
  expect(() => parse({ ...c, countries: "pk,in" })).toThrow();
});
test.each([221, 222, 223, 224, 225])(
  "flag arena %i removes the struck strands",
  (folder) => {
    const c = scene("A" + folder + "-4");
    const world = new World(c);
    const game = world.system as import("./collection/challenges").Challenge;
    expect(new Set(game.teams)).toEqual(new Set(c.countries.split(",")));
    world.advance(c.duration);
    expect(game.anchors.map((a) => a.length)).toEqual(game.lives);
    expect(game.lives.some((n) => n < c.arms)).toBe(true);
    expect(world.result).toBeTruthy();
  },
);
