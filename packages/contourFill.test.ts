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
