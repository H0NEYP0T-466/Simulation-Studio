import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import review from "./review.json";
function scene(id: string, seed: number) {
  const row = review.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
test.each(["A123-1", "A124-1"])(
  "%s uses physical pins and bursts across seeds",
  (id) => {
    const w = new World(scene(id, 123));
    const s = w.system as Machine;
    const density = id === "A123-1";
    expect(
      s.bars.filter((b) => b.index === 2 && b.r === (density ? 9 : 14)),
    ).toHaveLength(density ? 6 : 4);
    const b = s.balls[0],
      initial = b.tint;
    b.ready = 0;
    expect(s.chamber!.split(b, 1, 0)).toBe(true);
    expect(b.tint).toBe(density ? initial : 3);
    expect(s.balls[4].tint).toBe(density ? initial : 0);
    for (const seed of [123, 124, 42]) {
      const result = preflight(scene(id, seed));
      expect(result.warnings).toEqual([]);
      expect(result.chamber?.burstAt).not.toBeNull();
    }
  },
  30000,
);
