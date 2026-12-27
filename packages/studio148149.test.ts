import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { RollerStripes } from "./collection/rollerStripes";
import { ParallelParking } from "./collection/parallelParking";
test.each([4, 6, 9])(
  "roller completes all %i bands with alternating travel",
  (count) => {
    const c = parse({
      ...catalog.find((t) => t.id === "paint_flood")!.defaults,
      paint_mode: "Rollers",
      count,
      speed: 1,
      duration: 7,
    });
    const w = new World(c),
      s = w.system as RollerStripes;
    expect(s).toBeInstanceOf(RollerStripes);
    const y = s.balls[0].y;
    expect(s.balls[1].y).toBe(-y);
    w.advance((7 * s.finishAt * 1.5) / count);
    expect(s.completed).toBe(1);
    expect(s.balls[0].y).toBe(-y);
    expect(Math.abs(s.balls[1].y)).toBeLessThan(3);
    w.advance(7);
    expect(s.completed).toBe(count);
    expect(w.result?.label).toBe("CANVAS COVERED");
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([3, 12, 15])(
  "parking centers car and preserves clearance at radius %i",
  (radius) => {
    const c = parse({
      ...catalog.find((t) => t.id === "alignment")!.defaults,
      alignment_mode: "Parking",
      count: 3,
      radius,
      duration: 8,
    });
    const w = new World(c),
      s = w.system as ParallelParking;
    expect(s).toBeInstanceOf(ParallelParking);
    const b = s.balls[0];
    expect(b.x).toBeGreaterThan(s.lane + 130);
    w.advance(3.6);
    expect(s.angle).toBeLessThan(-0.5);
    expect(s.parked).toBe(false);
    w.advance(8);
    expect(b.x).toBeCloseTo(s.lane);
    expect(b.y).toBeCloseTo(0);
    expect(s.angle).toBeCloseTo(0);
    expect(s.balls[2].y - b.y - s.length).toBeCloseTo(s.clearance);
    expect(w.result?.label).toBe("PARKED");
    expect(preflight(c).warnings).toEqual([]);
  },
);
