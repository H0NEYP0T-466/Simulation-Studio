import { wavePoint } from "./collection/waves";
import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import {
  reflectedRay,
  SlitFocus,
  roundTrip,
  MirrorHome,
} from "./collection/slit";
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
  expect(w.events.filter((e) => e.kind === "escape")).toHaveLength(1);
  expect(w.events[1].y).toBe(0);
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

test("the mirror redirects every incident angle back through the starting focus", () => {
  const f = Math.sqrt(300 ** 2 - 182 ** 2);
  for (const tilt of [-1.8, -0.25, 0, 0.32, 1.6]) {
    for (const direction of [0.1, 1.7, 2.5, 4.2, 6]) {
      const { out, back } = roundTrip(direction, tilt);
      expect(out.v + out.ry * (600 - out.length)).toBeCloseTo(f, 8);
      expect(back.u + back.rx * (600 - back.length)).toBeCloseTo(0, 8);
      expect(back.v + back.ry * (600 - back.length)).toBeCloseTo(-f, 8);
      expect(back.dx * Math.cos(tilt) + back.dy * Math.sin(tilt)).toBeCloseTo(
        out.rx * Math.cos(tilt) + out.ry * Math.sin(tilt),
        9,
      );
    }
  }
});
test("home requires both wall contacts and a complete return", () => {
  const w = new World(scene("B082-1")),
    s = w.system as MirrorHome;
  w.advance(2);
  expect(s.trips[0].distance).toBeGreaterThan(600);
  expect(w.score).toBe(0);
  w.advance(3.2);
  expect(w.score).toBe(1);
  w.advance(8);
  expect(w.score).toBeGreaterThan(1);
  expect(w.score).toBeLessThan(281);
  const other = World.restore(w.serialize());
  w.advance(10);
  other.advance(10);
  expect(w.score).toBe(281);
  expect(other.result).toEqual(w.result);
  expect(s.trips.every((r) => r.arrived)).toBe(true);
});
test("a misdirected return cannot claim the last point", () => {
  const w = new World(scene("B082-2")),
    s = w.system as MirrorHome;
  s.trips[0].back.rx += 0.1;
  w.advance(10);
  expect(w.score).toBe(280);
  expect(w.result?.success).toBe(false);
});
test.each(["A082-1", "A082-3", "B082-1"])(
  "%s completes without preflight warnings",
  (id) => {
    const r = preflight(scene(id));
    expect(r.warnings).toEqual([]);
    if (id === "A082-1") expect(r.score).toBe(18);
    if (id === "A082-3") expect(r.chamber?.burstAt).toBeGreaterThan(4);
  },
  15000,
);

test("paired waves cross on the center line and arrive at opposite foci", () => {
  for (const f of [28, 46, 66]) {
    const h = 284 + f;
    for (const x of [-170, -13, 0, 147]) {
      expect(wavePoint(f, x, 0)).toEqual({ x: x * 0, y: f - 284 });
      expect(wavePoint(f, x, h)).toEqual({ x, y: 0 });
      expect(wavePoint(f, x, 2 * h).y).toBeCloseTo(284 - f, 9);
      for (const t of [24, 117, h - 2]) {
        expect(wavePoint(f, x, t).y).toBeCloseTo(
          -wavePoint(f, x, 2 * h - t).y,
          9,
        );
      }
    }
  }
});
test("meetings are counted once per pair, including skipped render frames", () => {
  const w = new World(scene("B083-3"));
  for (const [t, score] of [
    [0.7, 0],
    [1.4, 1],
    [3.3, 7],
    [5.7, 31],
    [7.6, 103],
    [8.5, 103],
    [8.9, 287],
  ]) {
    w.advance(t);
    expect(w.score).toBe(score);
  }
  expect(w.result).toBeUndefined();
  const other = World.restore(w.serialize());
  w.advance(10);
  other.advance(10);
  expect(w.score).toBe(287);
  expect(w.result?.success).toBe(true);
  expect(other.result).toEqual(w.result);
  const small = new World({ ...w.c, count: 8 });
  small.advance(10);
  expect(small.score).toBe(111);
});
test("a 32-marble ring merges all the way to 64", () => {
  const w = new World(scene("A083-2"));
  w.advance(10);
  expect(w.result?.label).toBe("64 REACHED");
  expect(w.bodies.filter((b) => !b.hidden)).toHaveLength(1);
});
test("the rotating saddle splits on contact and releases", () => {
  const p = preflight(scene("A083-3"));
  expect(p.warnings).toEqual([]);
  expect(p.chamber?.burstAt).toBeGreaterThan(4);
}, 15000);
