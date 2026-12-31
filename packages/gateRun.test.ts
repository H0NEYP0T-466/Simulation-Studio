import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import ledger from "./review";
import { Kingdoms } from "./collection/kingdoms";
import { GateRun } from "./collection/gateRun";

function config(id: number, seed = 42) {
  const row = ledger.find((r) => r.files.includes("A" + id + "-2"))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
    duration: 6,
  });
}

test.each([326, 327, 328, 329, 330])(
  "A%i conserves population through conversion",
  (id) => {
    const c = config(id),
      w = new World(c),
      m = w.system as Kingdoms;
    expect(m.posts.length).toBeGreaterThan(0);
    if (id === 326) expect(m.census[1]).toBe(2);
    if (id === 328) expect(m.census[0]).toBeGreaterThan(c.count * 0.7);
    if (id === 330) expect(m.census[2]).toBe(1);
    w.advance(6);
    expect(m.conversions).toBeGreaterThan(0);
    expect(m.census.reduce((a, b) => a + b, 0)).toBe(c.count);
    expect(w.result?.success).toBe(true);
    expect(preflight(c).warnings).toEqual([]);
  },
);

const quantities = [
  48, 54, 48, 40, 72, 48, 60, 64, 60, 72, 1000, 729, 128, 1372, 1024, 300, 630,
  576, 240, 1200,
];
test.each(quantities.map((n, i) => [331 + i, n]))(
  "A%i collects %i through the chosen gates",
  (id, target) => {
    const c = config(id),
      w = new World(c),
      m = w.system as GateRun;
    expect(m.target).toBe(target);
    expect(m.total).toBe(1);
    w.advance(3);
    expect(m.total).toBeGreaterThan(1);
    expect(w.score).toBe(0);
    expect(m.passed).toBeLessThan(m.factors.length);
    w.advance(5);
    expect(w.score).toBeGreaterThan(0);
    expect(w.score).toBeLessThan(target);
    w.advance(6);
    expect(w.score).toBe(target);
    expect(w.result?.success).toBe(true);
    expect(m.total).toBe(target);
    expect(m.stages.every((s) => s.blocks.every((b) => !b.hp))).toBe(true);
    expect(World.restore(w.serialize()).events).toEqual(w.events);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("route mirror and seed control geometry and factor sequence", () => {
  const c = config(336);
  const m = new World(c).system as GateRun;
  const mirror = new World({ ...c, gate_reverse: !c.gate_reverse })
    .system as GateRun;
  expect(m.point(0.2).x).toBe(-mirror.point(0.2).x);
  const totals = new Set(
    Array.from(
      { length: 12 },
      (_, seed) =>
        (new World({ ...c, seed, gate_factors: "Seeded" }).system as GateRun)
          .target,
    ),
  );
  expect(totals.size).toBeGreaterThan(1);
  expect(() => parse({ ...c, gate_factors: "0x1000000000" })).toThrow();
});
