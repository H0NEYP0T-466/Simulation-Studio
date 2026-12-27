import { expect, test } from "vitest";
import { World, parse, catalog, preflight } from "./core";
import { Pocket } from "./collection/pocket";

function config(seed: number) {
  return parse({
    ...catalog.find((t) => t.id === "alignment")!.defaults,
    alignment_mode: "Pocket",
    count: 1,
    radius: 14,
    rounds: 3,
    duration: 7,
    trails: false,
    seed,
  });
}
test("the ball crosses the pocket twice per diagonal round trip", () => {
  const w = new World(config(133));
  expect(w.system).toBeInstanceOf(Pocket);
  const b = w.bodies[0];
  const start = b.x;
  expect(start).toBeLessThan(0);
  let previous = "",
    holds = 0;
  for (let i = 0; i <= 420; i++) {
    w.advance(i / 60);
    const label = w.system!.label;
    expect(b.y).toBeCloseTo((b.x * 218) / 198);
    if (label === "PERFECT") {
      if (previous !== label) holds++;
      expect(Math.hypot(b.x, b.y, b.vx, b.vy)).toBe(0);
    } else {
      expect(label).toBe("PAUSE");
      expect(Math.sign(b.x)).toBe(holds % 2 ? 1 : -1);
    }
    previous = label;
  }
  expect(holds).toBe(6);
  expect(b.x).toBeCloseTo(start);
  expect(w.result?.success).toBe(true);
});
test.each([13, 133, 999])("pocket seed %i passes preflight", (seed) => {
  expect(preflight(config(seed)).warnings).toEqual([]);
});
