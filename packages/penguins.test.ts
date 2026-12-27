import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { Penguins } from "./collection/penguins";

const defaults = catalog.find((t) => t.id === "odd")!.defaults;
function penguins(seed = 42, rows = 5) {
  const w = new World({
    ...defaults,
    odd_mode: "Penguins",
    duration: 10,
    seed,
    rows,
    goal: "Finish",
  });
  return { w, s: w.system as Penguins };
}
function frame(w: World) {
  const rings: number[][] = [],
    scales: number[] = [],
    positions: number[][] = [];
  const g = {
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    beginPath() {},
    ellipse() {},
    arc(x: number, y: number) {
      this.center = [x, y];
    },
    center: [0, 0],
    stroke() {
      rings.push(this.center);
    },
    fill() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    save() {},
    restore() {},
    translate(x: number, y: number) {
      positions.push([x, y]);
    },
    scale(x: number) {
      scales.push(x);
    },
  };
  w.system!.paint(g as unknown as CanvasRenderingContext2D, []);
  return { rings, scales, positions };
}
test("A131 shows exactly one left-facing penguin and circles it after the search", () => {
  const { w, s } = penguins();
  expect(s).toBeInstanceOf(Penguins);
  w.advance(7.9);
  const first = frame(w);
  expect(first.scales).toHaveLength(35);
  expect(first.scales.filter((x) => x < 0)).toHaveLength(1);
  expect(first.scales[18]).toBeLessThan(0);
  expect(first.rings).toHaveLength(0);
  expect(w.result).toBeUndefined();
  w.advance(8);
  const reveal = frame(w);
  expect(reveal.rings).toEqual([reveal.positions[18]]);
  expect(w.result?.label).toBe("ROW 3  COLUMN 5");
  w.advance(10);
  const final = frame(w);
  expect(final.positions[18]).not.toEqual(reveal.positions[18]);
  expect(final.rings).toEqual([final.positions[18]]);
  expect(w.score).toBe(1);
});
test.each([4, 5, 7, 12])(
  "resized flock with %i rows keeps a seeded mark and a visible outline",
  (rows) => {
    const { w, s } = penguins(125, rows);
    expect(s.marked).toBe(penguins(125, rows).s.marked);
    expect(s.marked).not.toBe(penguins(126, rows).s.marked);
    w.advance(9);
    const { positions, scales, rings } = frame(w);
    expect(positions.length).toBe(rows * (rows + 2));
    expect(rings).toEqual([positions[scales.findIndex((x) => x < 0)]]);
    expect(
      positions.every(
        ([x, y]) =>
          Math.abs(x) + s.spacing * 0.57 < 360 &&
          Math.abs(y) + s.spacing * 0.57 < 395,
      ),
    ).toBe(true);
  },
);
