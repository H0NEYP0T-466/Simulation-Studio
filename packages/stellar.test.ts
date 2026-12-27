import { expect, test } from "vitest";
import { catalog, World } from "./core";

const defaults = catalog.find((t) => t.id === "snow")!.defaults;
function snow(seed: number, arms = 6, rings = 8, crystal_style = "Stellar") {
  return new World({
    ...defaults,
    seed,
    arms,
    rings,
    crystal_style,
    rounds: 1,
    duration: 8,
    variation: "Dynamic",
    goal: "Finish",
  });
}

// Record the geometry without a browser or platform-specific rasterization.
function capture(w: World) {
  const paths: number[][][] = [];
  const rotations: number[] = [];
  let path: number[][] = [];
  const pen = {
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    save() {},
    restore() {},
    closePath() {},
    rotate(angle: number) {
      rotations.push(angle);
    },
    beginPath() {
      path = [];
    },
    moveTo(...p: number[]) {
      path.push(p);
    },
    lineTo(...p: number[]) {
      path.push(p);
    },
    arc(...p: number[]) {
      path.push(p);
    },
    fill() {
      paths.push(path);
    },
    stroke() {
      paths.push(path);
    },
  } as unknown as CanvasRenderingContext2D;
  w.system!.paint(pen, ["red", "blue"]);
  return { paths, rotations };
}

test.each([
  [4, 4],
  [6, 8],
  [8, 6],
])("Stellar grows %i arms with %i matching fork tiers", (arms, rings) => {
  const w = snow(53, arms, rings);
  const countStars = () =>
    capture(w).paths.filter((p) => p.length === 8).length;
  const initial = countStars();
  expect(capture(w).paths.at(-1)).toHaveLength(6);
  w.advance(3);
  expect(countStars()).toBeGreaterThan(initial);
  expect(countStars()).toBeLessThan(initial + 2 * arms * rings);
  w.advance(8);
  expect(countStars()).toBe(initial + 2 * arms * rings);
  expect(w.result?.label).toBe(arms + " BRANCHES");
  expect(w.result?.success).toBe(true);
});

test("the sky and growing arms replay without consuming paint-time randomness", () => {
  const frame = (seed: number) => {
    const w = snow(seed);
    w.advance(3);
    const a = capture(w);
    expect(capture(w)).toEqual(a);
    return a;
  };
  expect(frame(77)).toEqual(frame(77));
  expect(frame(77)).not.toEqual(frame(78));
});

test("Classic keeps the original plain spokes and progress line", () => {
  expect(defaults.crystal_style).toBe("Classic");
  const w = snow(53, 6, 8, "Classic");
  w.advance(8);
  const { paths } = capture(w);
  expect(paths.some((p) => p.length === 8)).toBe(false);
  expect(paths.at(-2)).toEqual([
    [-255, 275],
    [255, 275],
  ]);
});
