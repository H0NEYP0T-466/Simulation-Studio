import { expect, test } from "vitest";
import { World, catalog } from "./core";
import { SandName } from "./collection/sandName";

function beach(seed: number, inscription = "SUMMER", speed = 1) {
  const w = new World({
    ...catalog.find((t) => t.id === "sand_name")!.defaults,
    inscription,
    seed,
    variation: "Dynamic",
    count: 6,
    speed,
    duration: 7,
    goal: "Finish",
  });
  return { w, s: w.system as SandName };
}
test.each([0.3, 1, 4])(
  "A117-4/5/7 the inscription disappears and six starfish return at speed %f",
  (speed) => {
    const { w, s } = beach(25, "SUMMER", speed);
    expect(s.inscription).toBe("SUMMER");
    expect(s.erased).toBe(false);
    const mark = s.washed.slice();
    w.advance(2);
    expect(s.washed.every((y, i) => y >= mark[i])).toBe(true);
    w.advance(3.5);
    expect(s.erased).toBe(true);
    expect(w.bodies.every((b) => b.hidden)).toBe(true);
    expect(w.result).toBeUndefined();
    w.advance(7);
    expect(w.score).toBe(1);
    expect(w.result?.success).toBe(true);
    expect(s.erased).toBe(true);
    expect(w.bodies.every((b) => !b.hidden)).toBe(true);
  },
);
test("custom lettering takes precedence over the repeatable seeded words", () => {
  expect(beach(5, "Maya").s.inscription).toBe("Maya");
  expect(beach(5, "").s.inscription).toBe(beach(5, "  ").s.inscription);
  expect(beach(5, "").s.inscription).not.toBe(beach(6, "").s.inscription);
});
