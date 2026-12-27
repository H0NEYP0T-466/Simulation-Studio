import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { LavaClimb } from "./collection/lavaClimb";

function climb(seed = 42, count = 10, gravity = 540, speed = 1) {
  const w = new World({
    ...catalog.find((t) => t.id === "lava_climb")!.defaults,
    seed,
    count,
    gravity,
    speed,
    goal: "Finish",
    duration: 8,
  });
  return { w, s: w.system as LavaClimb };
}
test.each([6, 10, 16])(
  "A128 visits every one of %i platforms above rising lava",
  (count) => {
    const { w, s } = climb(42, count);
    expect(s).toBeInstanceOf(LavaClimb);
    expect(s.landed).toBe(1);
    let previous = s.lava;
    for (let i = 1; i < count; i++) {
      w.advance((i - 0.04) * s.interval);
      expect(s.landed).toBe(i + 1);
      expect(s.player.x).toBeCloseTo(s.pads[i].x);
      expect(s.player.y + 30 - s.camera).toBeCloseTo(s.pads[i].y);
      expect(s.surface(s.player.x)).toBeGreaterThan(s.player.y + 30);
      expect(s.lava).toBeLessThan(previous);
      previous = s.lava;
    }
    expect(w.result?.success).toBe(true);
    expect(w.score).toBe(count - 1);
  },
);
test("seed changes the horizontal path and speed changes the climb duration", () => {
  expect(climb().s.pads).toEqual(climb().s.pads);
  expect(climb().s.pads).not.toEqual(climb(43).s.pads);
  expect(climb(42, 10, 540, 2).s.climbTime).toBeLessThan(climb().s.climbTime);
});
test("vertical acceleration matches gravity in world coordinates", () => {
  const { w, s } = climb(42, 10, 420);
  const heights = [0.1, 0.2, 0.3].map((t) => {
    w.advance(t);
    return s.player.y - s.camera;
  });
  const delta = (0.1 * s.flightTime) / (s.interval * 0.91);
  expect((heights[2] - 2 * heights[1] + heights[0]) / delta ** 2).toBeCloseTo(
    420,
    5,
  );
});
test("contact with lava ends the climb", () => {
  const { w, s } = climb();
  s.surface = () => 80;
  w.step();
  expect(w.result?.success).toBe(false);
});
