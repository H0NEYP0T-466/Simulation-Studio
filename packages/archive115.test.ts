import { test, expect } from "vitest";
import { World, parse, catalog } from "./core";
import ledger from "./review.json";
function scene(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
import type { Machine } from "./collection/machines";
test("paired funnels stay separate from the multiplying cross", () => {
  const w = new World(scene("A115-1", 115)),
    m = w.system as Machine;
  expect(m.bars.filter((b) => b.index === 2 && b.r === 7)).toHaveLength(16);
  expect(
    m.bars.filter((b) => b.index === 2 && b.r === 4 && b.x !== b.u),
  ).toHaveLength(10);
  w.advance(10);
  expect(m.chamber?.burstAt).toBeGreaterThan(0);
}, 30000);
test("the needle reads fourteen bars once, including the last", () => {
  const w = new World(scene("B115-3", 115));
  w.advance(5);
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(w.result?.label).toBe("14 NOTES");
  const cues = w.events.filter((e) => e.kind === "escape");
  expect(cues.map((e) => e.id)).toEqual(
    Array.from({ length: 14 }, (_, i) => i),
  );
  for (const cue of cues) {
    const crossing =
      0.87 * w.c.duration * ((cue.id + 0.5) / 14) ** Math.sqrt(w.c.speed);
    expect(Math.abs(cue.time - crossing)).toBeLessThan(0.01);
  }
});
