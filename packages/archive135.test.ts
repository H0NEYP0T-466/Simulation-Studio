import { expect, test } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import type { Machine } from "./collection/machines";
import { KiteRescue } from "./collection/kiteRescue";
import ledger from "./review.json";
function scene(ref: string, seed: number) {
  const row = ledger.find((r) => r.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
  });
}
test.each([13, 40, 135])(
  "thermal cycle heats while splitting, then cools after burst, seed %i",
  (seed) => {
    const c = scene("A135-1", seed),
      w = new World(c),
      m = w.system as Machine;
    let burst = false;
    for (let t = 0; t <= c.duration; t += 0.2) {
      w.advance(t);
      if (m.chamber?.burstAt !== null) {
        burst = true;
        break;
      }
    }
    expect(burst).toBe(true);
    expect(m.active).toBe(c.count);
    expect(m.balls.some((b) => (b.tint ?? 0) > 0.25)).toBe(true);
    w.advance(c.duration);
    expect(m.balls.every((b) => (b.tint ?? 0) < 0.16)).toBe(true);
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each([13, 40, 135])(
  "four-racer final crossing variant reaches a winner, seed %i",
  (seed) => {
    const c = scene("A135-2", seed),
      w = new World(c);
    w.advance(c.duration);
    expect(w.result?.success).toBe(true);
    expect(w.score).toBe(c.rings);
    expect(w.winner).toBeDefined();
    expect(w.result?.label).toContain("FIRST OUT");
  },
);
test.each([13, 40, 135])(
  "kite wind release is reproducible and finishes, seed %i",
  (seed) => {
    const c = scene("A135-4", seed),
      w = new World(c),
      s = w.system as KiteRescue;
    expect(s.releasedAt).toBeNull();
    w.advance(c.duration);
    expect(s.releasedAt).not.toBeNull();
    expect(w.result?.label).toBe("KITE RESCUED");
    expect(w.result?.success).toBe(true);
    expect(preflight(c).warnings).toEqual([]);
    const replay = new World(c);
    replay.advance(c.duration);
    expect((replay.system as KiteRescue).releasedAt).toBe(s.releasedAt);
  },
);
test("weaker wind delays release and stronger wind accelerates it", () => {
  const c = scene("A135-4", 40),
    lo = new World({ ...c, pull: 55 }),
    hi = new World({ ...c, pull: 105 });
  lo.advance(c.duration);
  hi.advance(c.duration);
  expect((lo.system as KiteRescue).releasedAt!).toBeGreaterThan(
    (hi.system as KiteRescue).releasedAt!,
  );
});
test("barcode recipe processes all fifteen procedural note bars", () => {
  const c = scene("B135-1", 40),
    w = new World(c);
  w.advance(c.duration);
  expect(w.result?.success).toBe(true);
  expect(w.score).toBe(15);
});
