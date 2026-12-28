import { expect, test } from "vitest";
import { catalog, World, parse, preflight } from "./core";
import { MissingPetal } from "./collection/missingPetal";
function scene(seed: number, count = 9, rounds = 6) {
  return parse({
    ...catalog.find((t) => t.id === "alignment")!.defaults,
    alignment_mode: "Missing petal",
    seed,
    count,
    rounds,
    radius: 14,
    duration: 6,
    trails: false,
  });
}
test.each([
  [9, 6],
  [5, 3],
  [12, 4],
])("a %i-petal bloom registers exactly %i passes", (count, rounds) => {
  const c = scene(151, count, rounds),
    w = new World(c),
    s = w.system as MissingPetal;
  expect(s.petals).toBe(count);
  expect(s.label).toBe("PAUSE");
  for (let i = 1; i <= rounds; i++) {
    w.advance(((i - 0.36) * c.duration) / rounds);
    expect(s.matches).toBe(i);
    expect(s.label).toBe("PERFECT");
    expect(s.balls[0].x).toBeCloseTo(0);
    w.advance(((i - 0.16) * c.duration) / rounds);
    expect(s.label).toBe("PAUSE");
  }
  w.advance(c.duration);
  expect(w.result?.label).toBe("PERFECT");
  expect(preflight(c).warnings).toEqual([]);
});
test("seed changes sweep amplitude reproducibly", () => {
  const swing = (seed: number) =>
    (new World(scene(seed)).system as MissingPetal).swing;
  expect(swing(1)).toBe(swing(1));
  expect(swing(1)).not.toBeCloseTo(swing(2));
});
