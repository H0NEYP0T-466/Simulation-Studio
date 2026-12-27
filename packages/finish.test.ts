import { test, expect } from "vitest";
import { World, parse, catalog, preflight } from "./core";
import { Machine } from "./collection/machines";
import { Demolition } from "./collection/courses";
import { Challenge } from "./collection/challenges";
import { answers, remix } from "./variation";

function scene(id: string) {
  return parse(catalog.find((t) => t.id === id)!.defaults);
}
function run(id: string) {
  const w = new World(scene(id));
  w.advance(w.c.duration);
  return w;
}

test("every finite default resolves once before the last encoded frame without paint", () => {
  const finite = catalog.filter((t) => t.defaults.goal === "Finish");
  // The archive adds finite templates over time; verify all current defaults.
  expect(finite.length).toBeGreaterThanOrEqual(148);
  for (const t of finite) {
    const w = new World(parse(t.defaults));
    expect(w.result, t.id).toBeUndefined();
    w.advance(w.c.duration - 1 / w.c.fps);
    const result = w.result;
    expect(result?.success, t.id).toBe(true);
    expect(result?.label, t.id).toBeTruthy();
    expect(result?.at, t.id).toBeGreaterThan(0);
    w.advance(w.c.duration);
    expect(w.result, t.id).toBe(result);
    expect(
      w.events.filter((e) => e.kind === "finish").map((e) => e.time),
      t.id,
    ).toEqual([result!.at]);
  }
}, 120000);

test("no fake wins on missed collisions, short clips or legacy scenes", () => {
  const short = preflight({
    ...scene("brick"),
    duration: 1,
    count: 1,
    speed: 0.3,
  });
  expect(short.result?.success).toBe(false);
  expect(short.warnings.join()).toContain("TIME UP");
  const legacy = parse({ schema_version: "1.0", template: "brick" });
  expect(legacy.goal).toBe("Continuous");
  expect(preflight(legacy).result).toBeUndefined();
  expect(() => parse({ ...scene("planetary"), goal: "Finish" })).toThrow();
  const w = new World(scene("repulsor"));
  const s = w.system as Machine;
  for (let i = 0; i < s.strength - 1; i++) s.charge(0);
  expect(s.lit.size).toBe(0);
  s.charge(0);
  expect([...s.lit]).toEqual([0]);
  expect(w.result).toBeUndefined();
});
test("escapes retire exactly once and a shattered shell stays broken", () => {
  for (const id of ["escape_circle", "sieve", "shutter"]) {
    const w = run(id);
    expect(w.bodies.filter((b) => b.lane === 1)).toHaveLength(w.score);
    expect(w.score).toBeLessThanOrEqual(w.c.count);
    expect(w.result?.label).toContain(String(w.score));
  }
  const w = run("nested_escape");
  expect((w.system as Machine).openings).toBe(w.c.rings);
  expect(w.score).toBe(w.c.rings);
});
test("survivors, finish stripes and clearance agree with physical state", () => {
  const s = run("shrink");
  expect(s.bodies.filter((b) => !b.hidden).map((b) => b.id)).toEqual([
    s.winner,
  ]);
  const thread = run("thread");
  expect((thread.system as Challenge).lives[thread.winner!]).toBeGreaterThan(0);
  const d = run("duel");
  expect(d.bodies[d.winner!].level).toBe(1);
  expect(d.bodies[d.winner!].x > 0).toBe(Boolean(d.winner! % 2));
  const brick = run("diamond");
  expect((brick.system as Demolition).blocks).toHaveLength(0);
  expect(brick.score).toBe((brick.system as Demolition).initial);
  const mult = run("multiplier");
  expect(mult.score).toBe(Math.min(mult.c.count, 2 ** mult.c.rows));
  expect(mult.bodies.filter((b) => b.level)).toHaveLength(mult.score);
}, 30000);
test("the supernova releases particles once and its ending replays", () => {
  const w = run("accretion");
  expect(
    new Set(w.bodies.map((b) => Math.round(Math.hypot(b.x, b.y)))).size,
  ).toBeGreaterThan(10);
  expect(World.restore(w.serialize()).snapshot()).toEqual(w.snapshot());
  expect(w.result?.label).toContain(String(w.score));
}, 20000);
test("flag result is the last dealt answer and never appears during the question", () => {
  const c = { ...scene("flag"), seed: 83, question_order: "de,ie" };
  const w = new World(c);
  w.advance(7);
  expect(w.result).toBeUndefined();
  w.advance(9.8);
  expect(w.result?.label).toBe(answers(c).at(-1));
  expect(w.result?.label).toBe("Ireland");
});
test("fast hammer crossings register even between ticks and the last catch is visible", () => {
  for (const [id, seed] of [
    ["cascade", 123],
    ["hourglass", 43],
  ] as const) {
    const t = catalog.find((t) => t.id === id)!;
    const report = preflight({ ...t.defaults, seed, ...remix(seed, t) });
    expect(report.result?.success, id).toBe(true);
    expect(report.warnings, id).toEqual([]);
  }
});

test("both competing colors score only their own broken tiles", () => {
  const w = run("tile_rivals"),
    m = w.system as Demolition;
  const [left, right] = m.teams;
  expect(left + right).toBe(m.initial);
  expect(w.score).toBe(m.initial);
  expect(w.winner).toBe(left === right ? undefined : left > right ? 0 : 1);
  expect(m.active).toBe(Math.min(m.initial + 2, w.c.count));
});
test("a paddle can miss and a single guided marble must still clear all twelve gaps", () => {
  const slow = new World({ ...scene("star_catch"), stroke: 50, speed: 0.3 });
  slow.advance(10);
  expect(slow.score).toBeLessThan(slow.c.count);
  expect(slow.result?.success).toBe(false);
  const w = new World({ ...scene("nested_escape"), rings: 12, count: 1 });
  w.advance(10);
  expect(w.score).toBe(12);
  expect(w.result?.success).toBe(true);
});
