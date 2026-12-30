import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { ContourFill } from "./collection/contourFill";
import ledger from "./review";

const defaults = catalog.find((t) => t.id === "heart_echo")!.defaults;
test.each(["Circle", "Heart", "Soft square", "Twins", "Bloom"])(
  "%s locks the final contour and replays the same path",
  (shape) => {
    const n = ["Circle", "Heart", "Soft square", "Twins", "Bloom"].indexOf(
      shape,
    );
    const row = ledger.find((r) => r.files.includes("A" + (261 + n) + "-2"))!;
    expect(row.files).toEqual(
      [2, 3, 4, 5].map((i) => "A" + (261 + n) + "-" + i),
    );
    const c = parse({
      ...defaults,
      ...row.settings,
      ...row.presentation,
      seed: 40,
    });
    expect(c.contour_shape).toBe(shape);
    expect(c.layer_count).toBe(18 + n);
    const w = new World(c);
    const fill = w.system as ContourFill;
    expect(fill).toBeInstanceOf(ContourFill);
    w.advance(c.duration * 0.5);
    expect(fill.locked).toBeGreaterThan(0);
    expect(fill.locked).toBeLessThan(c.layer_count);
    expect(w.result).toBeUndefined();
    const replay = World.restore(w.serialize()).system as ContourFill;
    expect([replay.phase, replay.flight, replay.locked]).toEqual([
      fill.phase,
      fill.flight,
      fill.locked,
    ]);
    expect(
      (new World({ ...c, seed: 41 }).system as ContourFill).phase,
    ).not.toBe(fill.phase);
    w.advance(c.duration);
    expect(w.score).toBe(c.layer_count);
    expect(w.result?.success).toBe(true);
    expect(fill.locked).toBe(c.layer_count);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test("contour parameter limits and legacy charge routing", () => {
  for (const layer_count of [4, 37])
    expect(() => parse({ ...defaults, layer_count })).toThrow();
  for (const layer_count of [5, 36]) {
    const c = parse({
      ...defaults,
      layer_count,
      contour_shape: "Bloom",
      arms: 12,
      count: 1,
      duration: 6,
    });
    const w = new World(c);
    w.advance(c.duration);
    expect(w.score).toBe(layer_count);
    expect(w.result?.success).toBe(true);
  }
  expect(new World(defaults).system).not.toBeInstanceOf(ContourFill);
  expect(
    new World({ ...defaults, contour_shape: "Heart", plug_charge: true })
      .system,
  ).not.toBeInstanceOf(ContourFill);
});

test.each([
  [266, "Polygon", 6],
  [267, "Infinity", 5],
  [268, "Polygon", 4],
  [269, "Petals", 4],
  [270, "Stack", 5],
  [271, "Petals", 9],
  [272, "Butterfly", 5],
  [273, "Ellipse", 5],
  [274, "Ripple", 7],
  [275, "Triangle pack", 5],
] as const)(
  "A%i runs all four crops through one %s configuration",
  (i, shape, arms) => {
    const row = ledger.find((r) => r.files.includes("A" + i + "-2"))!;
    expect(row.files).toEqual([2, 3, 4, 5].map((k) => "A" + i + "-" + k));
    const c = parse({
      ...defaults,
      ...row.settings,
      ...row.presentation,
      seed: 40,
    });
    expect(c.arms).toBe(arms);
    expect(c.contour_shape).toBe(shape);
    expect(c.layer_count).toBe(18 + ((i - 266) % 5));
    const w = new World(c);
    const fill = w.system as ContourFill;
    expect(
      fill.curve.every(
        ([x, y]) => Math.abs(x) <= 1.0001 && Math.abs(y) <= 1.0001,
      ),
    ).toBe(true);
    if (shape === "Polygon") {
      expect(
        fill.curve.filter(([x, y]) => Math.hypot(x, y) > 0.999999),
      ).toHaveLength(arms);
    }
    if (shape === "Petals") {
      const radii = fill.curve.map(([x, y]) => Math.hypot(x, y));
      expect(
        radii.filter(
          (r, i) =>
            r > radii[(i + radii.length - 1) % radii.length] &&
            r > radii[(i + 1) % radii.length],
        ),
      ).toHaveLength(arms);
    }
    w.advance(c.duration * 0.45);
    expect(fill.locked).toBeGreaterThan(0);
    expect(fill.locked).toBeLessThan(c.layer_count);
    w.advance(c.duration);
    expect(w.score).toBe(c.layer_count);
    expect(w.result?.success).toBe(true);
  },
);

test.each([
  ["Sunburst", 8, 16],
  ["Petals", 3, 3],
  ["Crystal pair", 8, 8],
  ["Pinwheel", 6, 6],
  ["Solar system", 9, 0],
] as const)(
  "%s supports contour repeats and reaches the final lock",
  (contour_shape, arms, peaks) => {
    const c = parse({
      ...defaults,
      contour_shape,
      arms,
      count: 64,
      layer_count: 20,
      duration: 6,
    });
    const w = new World(c);
    const fill = w.system as ContourFill;
    const radii = fill.curve.map(([x, y]) => Math.hypot(x, y));
    expect(
      radii.filter(
        (r, i) =>
          r > radii[(i + radii.length - 1) % radii.length] + 1e-6 &&
          r > radii[(i + 1) % radii.length] + 1e-6,
      ),
    ).toHaveLength(peaks);
    w.advance(3);
    expect(fill.locked).toBeGreaterThan(0);
    expect(w.result).toBeUndefined();
    w.advance(6);
    expect(w.result?.success).toBe(true);
    expect(w.score).toBe(20);
  },
);
