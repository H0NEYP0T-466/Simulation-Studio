import { Challenge } from "./collection/challenges";
import { BentFocus, FlatFocus } from "./collection/facets";
import { Harvest } from "./collection/harvest";
import { Fuse } from "./collection/transport";
import { ConfocalDuet, Quartets } from "./collection/duet";
import { CupVote } from "./collection/tower";
import { wavePoint } from "./collection/waves";
import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import {
  reflectedRay,
  SlitFocus,
  roundTrip,
  MirrorHome,
  LeafRelay,
  RainbowStore,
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

test("each reflected fan fills the store and every ray is accounted for during release", () => {
  const w = new World(scene("B084-2")),
    s = w.system as RainbowStore;
  for (const [t, n] of [
    [0.76, 1],
    [2.88, 8],
    [5.18, 32],
    [7.93, 144],
  ]) {
    w.advance(t);
    expect(s.stored).toBe(n);
    expect(s.home).toBe(0);
  }
  w.advance(8.75);
  expect(s.stored).toBeGreaterThan(0);
  expect(s.home).toBeGreaterThan(0);
  const returning = s.rays.filter((r) => r.state === "returning");
  expect(returning.length).toBeGreaterThan(0);
  expect(returning.every((r) => r.x === 0)).toBe(true);
  expect(s.stored + returning.length + s.home).toBe(144);
  const replay = World.restore(w.serialize());
  expect((replay.system as RainbowStore).rays).toEqual(s.rays);
  w.advance(9.1);
  expect(s.stored).toBe(0);
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(s.home).toBe(144);
  expect(w.score).toBe(185);
  expect(w.result?.label).toBe("ALL 144 HOME");
});
test("a missed reflection never enters the reservoir", () => {
  const w = new World(scene("B084-1")),
    s = w.system as RainbowStore;
  w.advance(6.9);
  s.rays[0].rx += 0.05;
  w.advance(10);
  expect(s.home).toBe(143);
  expect(w.result?.success).toBe(false);
});
test("release speed alters the queue without losing rays", () => {
  const c = scene("B084-1");
  const times = [0.4, 3.4].map((speed) => {
    const w = new World({ ...c, count: 240, speed });
    w.advance(10);
    expect(w.result?.success).toBe(true);
    expect(w.score).toBe(281);
    return w.result!.at;
  });
  expect(times[0]).toBeGreaterThan(times[1]);
});
test("the reviewed tower has eighteen supported landings and the twin currents release", () => {
  const tower = preflight(scene("A084-1"));
  expect(tower.score).toBe(18);
  expect(tower.warnings).toEqual([]);
  const rotor = preflight(scene("A084-3"));
  expect(rotor.chamber?.burstAt).toBeGreaterThan(4);
  expect(rotor.warnings).toEqual([]);
}, 15000);

test("two path lengths from the same focus land together at either path ratio limit", () => {
  for (const path_ratio of [1.05, 1.34]) {
    const w = new World({ ...scene("B085-3"), path_ratio });
    const s = w.system as ConfocalDuet;
    for (const [t, count] of [
      [1.9, 1],
      [4, 7],
      [6.3, 29],
      [9.8, 160],
    ]) {
      w.advance(t);
      expect(s.matched).toBe(count);
      for (const { blue, pink } of s.pairs) {
        expect(blue.lengthToTarget / pink.lengthToTarget).toBeCloseTo(
          path_ratio,
          8,
        );
        expect(blue.arrival).toBeCloseTo(pink.arrival, 8);
        expect(blue.y).toBeCloseTo(208, 8);
        expect(pink.y).toBeCloseTo(208, 8);
      }
    }
    expect(w.result?.success).toBe(true);
    expect(w.score).toBe(197);
  }
});
test("a late pair or a missed reflection costs the duet its ending", () => {
  for (const fault of ["late", "miss"]) {
    const w = new World(scene("B085-2"));
    w.advance(6.6);
    const s = w.system as ConfocalDuet;
    const ray = s.pairs[4].pink;
    if (fault === "late") ray.speed *= 0.98;
    else ray.ry += 0.01;
    w.advance(10);
    expect(ray.landed).toBe(fault === "late");
    expect(s.matched).toBe(159);
    expect(w.result?.success).toBe(false);
  }
});
test("seed changes the duet geometry, replay retains each reflected path", () => {
  const w = new World(scene("B085-1"));
  const other = new World(scene("B085-1", 43));
  w.advance(7.9);
  other.advance(7.9);
  const rays = (v: World) =>
    (v.system as ConfocalDuet).pairs.map((p) => [p.blue.x, p.pink.y]);
  expect(rays(w)).not.toEqual(rays(other));
  expect(rays(w)).toEqual(rays(World.restore(w.serialize())));
});
test("moving pin contacts change the vote while every marble counts once", () => {
  const c = scene("A085-1");
  const w = new World(c),
    fixed = new World({ ...c, peg_sway: 0 });
  w.advance(3);
  expect(w.pegs[0].x).not.toEqual(fixed.pegs[0].x);
  w.advance(10);
  fixed.advance(10);
  const vote = w.system as CupVote;
  expect(vote.cups.reduce((a, b) => a + b, 0)).toBe(11);
  expect(vote.cups).not.toEqual((fixed.system as CupVote).cups);
  expect(w.result?.success).toBe(true);
  const rotor = preflight(scene("A085-3"));
  expect(rotor.chamber?.burstAt).toBeGreaterThan(4);
  expect(rotor.warnings).toEqual([]);
}, 15000);

test("flat mirrors keep one tangent per panel and only their centered rays hit", () => {
  for (const spread of [0.2, 1]) {
    const w = new World({ ...scene("B086-1"), spread });
    const s = w.system as FlatFocus;
    for (const [t, panels, rays, hits] of [
      [1.6, 1, 1, 1],
      [3.4, 1, 3, 1],
      [5.4, 5, 25, 5],
      [7.2, 5, 5, 5],
      [9.9, 322, 322, 322],
    ]) {
      w.advance(t);
      expect(s.mirrors).toHaveLength(panels);
      expect(s.rays).toHaveLength(rays);
      expect(s.rays.filter((r) => r.hit)).toHaveLength(hits);
      expect(w.score).toBe(hits);
      for (const r of s.rays) expect(Math.hypot(r.rx, r.ry)).toBeCloseTo(1, 9);
    }
    expect(w.result?.success).toBe(true);
  }
});
test("a deflected ray costs the final mirror fan a win", () => {
  const w = new World({ ...scene("B086-2"), count: 400 });
  w.advance(7.5);
  const s = w.system as FlatFocus;
  s.rays[11].rx += 0.04;
  w.advance(10);
  expect(w.score).toBe(399);
  expect(w.result?.success).toBe(false);
});
test("a crosscourt pickup alternates opposite halves, finishing at the outer ring", () => {
  const w = new World(scene("A086-1"));
  const s = w.system as Harvest;
  expect(s.targets).toHaveLength(94);
  expect(s.targets[0].radius).toBe(99);
  expect(s.targets.at(-1)?.radius).toBe(294);
  expect(new Set(s.targets.map((p) => p.radius + "/" + p.angle)).size).toBe(94);
  for (let i = 1; i < 94; i++) {
    const a = s.targets[i - 1],
      b = s.targets[i];
    if (a.radius === b.radius)
      expect(Math.cos(a.angle - b.angle)).toBeLessThan(-0.8);
  }
  w.advance(10);
  expect(w.score).toBe(94);
  expect(w.result?.success).toBe(true);
  expect(preflight(scene("A086-3")).warnings).toEqual([]);
}, 15000);

test("four beams give one point and an incomplete final quartet cannot win", () => {
  const w = new World(scene("B087-1"));
  for (const [t, score] of [
    [1.9, 1],
    [4, 7],
    [6.3, 27],
    [9.8, 207],
  ]) {
    w.advance(t);
    expect(w.score).toBe(score);
  }
  expect(w.result?.success).toBe(true);
  const incomplete = new World(scene("B087-2"));
  incomplete.advance(6.5);
  const s = incomplete.system as Quartets;
  s.groups[0].rays[2].rx += 0.1;
  incomplete.advance(10);
  expect(incomplete.score).toBe(206);
  expect(incomplete.result?.success).toBe(false);
});
test("the last 18 gold tiles wait for a second ignition", () => {
  const w = new World(scene("A087-1"));
  const fuse = w.system as Fuse;
  expect(fuse.remaining).toBe(138);
  w.advance(6.2);
  expect(fuse.remaining).toBe(18);
  expect(fuse.spark).toBeDefined();
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(w.score).toBe(138);
  expect(w.result?.success).toBe(true);
  const rotor = preflight(scene("A087-3"));
  expect(rotor.chamber?.burstAt).toBeGreaterThan(4);
  expect(rotor.warnings).toEqual([]);
}, 15000);

test("bent rays miss together before calibration and only corrected beams score", () => {
  const w = new World(scene("B088-1"));
  const s = w.system as BentFocus;
  for (const [time, total, hits] of [
    [1.8, 1, 1],
    [3.8, 9, 0],
    [5.8, 31, 0],
    [7.8, 81, 81],
    [9.8, 221, 221],
  ]) {
    w.advance(time);
    expect(s.rays).toHaveLength(total);
    expect(w.score).toBe(hits);
    if (!hits)
      expect(
        s.rays.every(
          (r) => Math.abs(s.point(r, s.distance).x - s.drift) < 1e-6,
        ),
      ).toBe(true);
  }
  expect(w.result?.success).toBe(true);
  const miss = new World(scene("B088-2"));
  miss.advance(8.5);
  (miss.system as BentFocus).correction = 0;
  miss.advance(10);
  expect(miss.score).toBe(0);
  expect(miss.result?.success).toBe(false);
});
test("diamond lanes match the marble positions and require three laps", () => {
  const w = new World(scene("A088-1"));
  const race = w.system as Challenge;
  w.advance(3);
  for (const b of w.bodies) {
    expect(Math.hypot(b.x, b.y)).toBeCloseTo(
      race.trackRadius(Math.atan2(b.y, b.x), (b.id + 0.5) / 4),
      8,
    );
  }
  expect(race.trackRadius(0, 0.5)).toBeGreaterThan(
    race.trackRadius(Math.PI / 4, 0.5),
  );
  w.advance(10);
  expect(race.laps[w.winner!]).toBe(3);
  expect(w.result?.success).toBe(true);
  expect(preflight(scene("A088-3")).warnings).toEqual([]);
}, 15000);

test("a lap requires every mirror and is independent of preview scheduling", () => {
  for (const layout of ["Trefoil", "Quatrefoil"] as const) {
    const c = { ...scene("B089-2"), mirror_layout: layout };
    const w = new World(c);
    for (const [time, score] of [
      [2.95, 1],
      [5, 9],
      [7.05, 33],
      [9.9, 121],
    ]) {
      w.advance(time);
      expect(w.score).toBe(score);
      expect((w.system as LeafRelay).pulses[0].leg).toBe(
        layout === "Trefoil" ? 6 : 8,
      );
    }
    const replay = new World(c);
    replay.advance(9.9);
    expect(replay.result).toEqual(w.result);
    expect(w.result?.success).toBe(true);
  }
});
test("a missed return blocks the next leaf and the final win", () => {
  const w = new World(scene("B089-1"));
  w.advance(7.35);
  const pulse = (w.system as LeafRelay).pulses[0];
  pulse.paths[1].back.rx += 0.1;
  w.advance(10);
  expect(pulse.leg).toBe(3);
  expect(pulse.paths[2].distance).toBe(0);
  expect(w.score).toBe(120);
  expect(w.result?.success).not.toBe(true);
});
test("seven doublings yield 128 lights and rotor tint preserves the ending", () => {
  const w = new World(scene("A089-1"));
  w.advance(10);
  expect(w.score).toBe(127);
  expect(w.result?.label).toBe("128 LIGHTS");
  const c = scene("A089-3");
  expect(preflight(c)).toEqual(preflight({ ...c, paddle_color: "Ice" }));
});
