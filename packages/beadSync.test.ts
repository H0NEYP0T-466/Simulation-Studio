import { test, expect } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { BeadSync } from "./collection/beadSync";
import { OrbitDance } from "./collection/choreography";
import type { Pen } from "./collection/system";

const defaults = catalog.find((t) => t.id === "bead_wave")!.defaults;
const layouts = [
  "Disk",
  "Heart",
  "Saturn",
  "Square",
  "Twin helix",
  "Petals",
  "Infinity",
  "Crown",
  "Silk",
  "Fountains",
  "Polygon",
  "Lantern",
];
// Capture every projected dot, including the second set in two-column layouts.
function dots(system: BeadSync) {
  const out: number[][] = [];
  const noop = () => {};
  system.paint({
    canvas: { width: 270, height: 480 },
    beginPath: noop,
    moveTo: noop,
    ellipse: noop,
    fill: noop,
    stroke: noop,
    fillText: noop,
    arc(x: number, y: number, r: number) {
      out.push([x, y, r].map((v) => 0 + +v.toFixed(6)));
    },
  } as unknown as Pen);
  return out;
}
test.each(layouts)(
  "%s separates, replays and returns all beads to their initial projection",
  (bead_layout) => {
    const c = parse({
      ...defaults,
      bead_layout,
      spread: 0.65,
      seed: 40,
      rings: 12,
      count: 60,
      arms: 6,
      duration: 6,
    });
    const w = new World(c);
    const sync = w.system as BeadSync;
    expect(sync).toBeInstanceOf(BeadSync);
    const start = dots(sync);
    w.advance(2.5);
    const mid = dots(sync);
    expect(mid).not.toEqual(start);
    expect(
      mid.every(
        ([x, y, r]) =>
          Math.abs(x) + r <= 320 && Math.abs(y) + r <= 320 && r > 0,
      ),
    ).toBe(true);
    expect(dots(World.restore(w.serialize()).system as BeadSync)).toEqual(mid);
    expect(w.result).toBeUndefined();
    w.advance(c.duration);
    expect(dots(sync)).toEqual(start);
    expect(sync.arrivals).toEqual(sync.curves.map((_, j) => j + sync.base));
    expect(w.result?.success).toBe(true);
    expect(w.events.some((e) => e.kind === "impact")).toBe(true);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("seed affects spacing and spread affects paths while preserving endpoints", () => {
  const c = { ...defaults, bead_layout: "Disk", duration: 8, seed: 41 };
  const a = new World(c),
    b = new World({ ...c, spread: 1 }),
    d = new World({ ...c, seed: 42 });
  expect(dots(a.system as BeadSync)).toEqual(dots(b.system as BeadSync));
  expect(dots(a.system as BeadSync)).not.toEqual(dots(d.system as BeadSync));
  a.advance(3);
  b.advance(3);
  expect(dots(a.system as BeadSync)).not.toEqual(dots(b.system as BeadSync));
});
test("legacy bead dances keep their routing and unknown layouts fail", () => {
  expect(new World(defaults).system).not.toBeInstanceOf(BeadSync);
  for (const bead_layout of ["Cyclone", "Reunion"])
    expect(new World({ ...defaults, bead_layout }).system).toBeInstanceOf(
      OrbitDance,
    );
  expect(() => parse({ ...defaults, bead_layout: "Unlocked" })).toThrow();
});
