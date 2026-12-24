import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import { reflectedRay, SlitFocus } from "./collection/slit";
import { SilkLoop } from "./collection/folds";
import ledger from "./review.json";

function scene(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}

test("the ellipse reflects the entire aperture range to its second focus", () => {
  for (const x of [-164, -95, -32, 0, 32, 95, 164]) {
    const r = reflectedRay(x);
    expect((r.u / 182) ** 2 + (r.v / 300) ** 2).toBeCloseTo(1, 10);
    expect(Math.hypot(r.rx, r.ry)).toBeCloseTo(1, 10);
    expect(r.u + r.rx * (600 - r.length)).toBeCloseTo(0, 9);
    expect(r.v + r.ry * (600 - r.length)).toBeCloseTo(
      Math.sqrt(300 ** 2 - 182 ** 2),
      9,
    );
  }
});

test("one static slit blocks seven rays, then the moving slit admits two full fans", () => {
  const w = new World(scene("B081-2")),
    s = w.system as SlitFocus;
  w.advance(1.4);
  expect(w.score).toBe(1);
  w.advance(3.2);
  expect(s.rays).toHaveLength(8);
  expect(w.score).toBe(1);
  expect(
    s.rays.filter((r) => r.status === "blocked" && Math.abs(r.y) < 1e-8),
  ).toHaveLength(7);
  w.advance(5.6);
  expect(w.score).toBe(15);
  w.advance(7.5);
  expect(w.score).toBeGreaterThan(0);
  expect(w.score).toBeLessThan(211);
  const other = World.restore(w.serialize());
  w.advance(8.3);
  expect(w.score).toBe(211);
  expect(w.result).toBeUndefined();
  w.advance(10);
  other.advance(10);
  expect(w.result?.success).toBe(true);
  expect(other.result).toEqual(w.result);
  expect(other.score).toEqual(w.score);
});

test("the physical opening and timing determine passage", () => {
  const w = new World(scene("B081-1"));
  const s = w.system as SlitFocus;
  w.advance(6);
  // A jammed shutter cannot award the full score or trigger a focus.
  s.slot = () => 0;
  w.advance(10);
  expect(w.score).toBe(0);
  expect(w.result).toMatchObject({ success: false, at: 10 });
  expect(w.result?.label).toContain("TIME UP");
  expect(w.events.some((e) => e.kind === "finish")).toBe(false);
  const wide = new World({ ...w.c, slit_width: 30 });
  wide.advance(3);
  expect(wide.score).toBeGreaterThan(1);
});
test("the seed changes slit motion and path geometry, preserving convergence", () => {
  const openings = new Set<number>();
  for (const seed of [40, 41, 42, 43]) {
    const w = new World({
      ...scene("B081-1", seed),
      slit_width: 2,
      count: 256,
    });
    w.advance(7.6);
    openings.add((w.system as SlitFocus).aperture);
    w.advance(10);
    expect(w.score).toBe(256);
    expect(w.result?.success).toBe(true);
  }
  expect(openings.size).toBe(4);
});
test("the butterfly closes both wings without revisiting a pin", () => {
  const w = new World(scene("A081-2")),
    s = w.system as SilkLoop;
  expect(
    new Set(s.pins.map((p) => p.x.toFixed(6) + "," + p.y.toFixed(6))).size,
  ).toBe(114);
  expect(s.pins.filter((p) => p.x > 0)).toHaveLength(57);
  w.advance(10);
  expect(w.score).toBe(114);
  expect(w.bodies[0]).toMatchObject(s.pins[0]);
});
test("an outward pressure wave changes the flow and releases the chamber", () => {
  const c = scene("A081-3");
  const w = new World(c),
    other = new World({ ...c, field_mode: "Halo" });
  w.advance(1);
  other.advance(1);
  expect(w.bodies[0].x).not.toBe(other.bodies[0].x);
  const p = preflight(c);
  expect(p.chamber?.burstAt).toBeGreaterThan(4);
  expect(p.warnings).toEqual([]);
}, 15000);
