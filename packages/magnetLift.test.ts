import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import { MagnetLift } from "./collection/magnetLift";

function magnet(count = 16, seed = 42, gravity = 540, speed = 1) {
  const c = parse({
    ...catalog.find((t) => t.id === "magnet_lift")!.defaults,
    count,
    seed,
    gravity,
    speed,
    duration: 8,
    goal: "Finish",
  });
  const w = new World(c);
  return { w, s: w.system as MagnetLift };
}

test.each([8, 15, 16, 24])(
  "A132 keeps %i links connected and lifts both tails clear",
  (count) => {
    const { w, s } = magnet(count);
    expect(s).toBeInstanceOf(MagnetLift);
    expect(s.chains.map((c) => c.length - 1)).toEqual([
      Math.ceil(count / 2),
      Math.floor(count / 2),
    ]);
    expect(s.raised).toBe(0);
    let maxError = 0,
      lowest = -Infinity;
    for (let frame = 1; frame <= 160; frame++) {
      w.advance(frame / 20);
      for (const chain of s.chains) {
        if (frame > 16) expect(chain[0].y).toBeCloseTo(s.tip);
        for (let i = 1; i < chain.length; i++) {
          const a = chain[i - 1],
            b = chain[i];
          lowest = Math.max(lowest, b.y);
          maxError = Math.max(
            maxError,
            Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - s.length),
          );
        }
      }
    }
    expect(maxError).toBeLessThan(s.length * 0.025);
    expect(lowest).toBeLessThanOrEqual(360);
    expect(s.raised).toBe(count);
    expect(w.score).toBe(count);
    expect(w.result?.success).toBe(true);
  },
);
test("A132 the two piles unfold progressively under gravity", () => {
  const { w, s } = magnet();
  w.advance(4);
  expect(s.raised).toBeGreaterThan(0);
  expect(s.raised).toBeLessThan(16);
  expect(w.result).toBeUndefined();
  const other = magnet(16, 42, 350);
  other.w.advance(4);
  expect(other.s.chains).not.toEqual(s.chains);
});
test("the folds replay by seed and faster lifting finishes sooner", () => {
  expect(magnet().s.chains).toEqual(magnet().s.chains);
  expect(magnet().s.chains).not.toEqual(magnet(16, 43).s.chains);
  const slow = magnet(16, 42, 540, 0.5),
    fast = magnet(16, 42, 540, 2);
  slow.w.advance(8);
  fast.w.advance(8);
  expect(fast.w.result!.at).toBeLessThan(slow.w.result!.at);
});
