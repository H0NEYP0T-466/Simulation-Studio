import { test, expect } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { FutureMirror } from "./collection/futureMirror";
test.each([0.2, 0.45, 1])(
  "mirror shows a future trajectory at lead %f",
  (spread) => {
    const c = parse({
      ...catalog.find((t) => t.id === "shadow_dance")!.defaults,
      future_mirror: true,
      count: 2,
      rounds: 6,
      spread,
      duration: 6,
    });
    const w = new World(c),
      s = w.system as FutureMirror;
    expect(s).toBeInstanceOf(FutureMirror);
    w.advance(1);
    expect(s.now.x).toBeCloseTo(s.reflection.x);
    expect(s.now.y).toBeCloseTo(s.reflection.y + 254);
    expect(w.result).toBeUndefined();
    w.advance(3);
    const preview = s.reflection;
    expect(s.lead).toBeCloseTo(spread);
    w.advance(3 + spread);
    expect(s.now.x).toBeCloseTo(preview.x);
    expect(s.now.y).toBeCloseTo(preview.y + 254);
    w.advance(6);
    expect(w.result?.label).toBe("ONE BEAT AHEAD");
    expect(preflight(c).warnings).toEqual([]);
  },
);
