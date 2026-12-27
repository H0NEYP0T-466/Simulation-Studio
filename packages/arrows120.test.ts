import { expect, test } from "vitest";
import { catalog, World } from "./core";
import type { Challenge } from "./collection/challenges";

function arrows(seed = 15, rows = 7) {
  const defaults = catalog.find((t) => t.id === "odd")!.defaults;
  return new World({
    ...defaults,
    seed,
    rows,
    odd_mode: "Arrows",
    duration: 10,
    goal: "Finish",
  });
}

function frame(w: World) {
  const fills: string[] = [],
    turns: number[][] = [],
    rings: number[][] = [];
  let cell: number[] = [];
  const g = {
    fillStyle: "",
    save() {},
    restore() {},
    translate(x: number, y: number) {
      cell = [x, y];
    },
    rotate(angle: number) {
      turns.push([...cell, angle]);
    },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {
      fills.push(this.fillStyle);
    },
    stroke() {},
    arc(x: number, y: number) {
      rings.push([x, y]);
    },
    fillText() {},
  };
  w.system!.paint(g as unknown as CanvasRenderingContext2D, []);
  return { fills, turns, rings };
}
test("only the turned arrow gets a ring and a new color at eight seconds", () => {
  const w = arrows();
  w.advance(7.9);
  const first = frame(w);
  expect(first.fills).toEqual(Array(49).fill("#fff34f"));
  expect(first.turns).toHaveLength(1);
  expect(first.turns[0][2]).toBe(-Math.PI / 4);
  expect(first.rings).toHaveLength(0);
  expect(w.result).toBeUndefined();
  w.advance(8);
  const shown = frame(w);
  expect(shown.rings).toEqual([first.turns[0].slice(0, 2)]);
  expect(shown.fills[13]).toBe("#53eaff");
  expect(shown.fills.filter((color) => color === "#53eaff")).toHaveLength(1);
  expect(w.result).toMatchObject({ at: 8, label: "ROW 2  COLUMN 7" });
});
test("the reported answer follows the seeded mark on resized grids", () => {
  const marks = new Set<number>();
  for (const seed of [1, 2, 3, 4]) {
    const w = arrows(seed, 5);
    const { marked } = w.system as Challenge;
    marks.add(marked);
    const { fills, turns } = frame(w);
    expect(fills).toHaveLength(25);
    expect(turns[0].slice(0, 2)).toEqual([
      ((marked % 5) - 2) * (556 / 5),
      (Math.floor(marked / 5) - 2) * (556 / 5),
    ]);
    w.advance(10);
    expect(w.result?.label).toBe(
      "ROW " + (1 + Math.floor(marked / 5)) + "  COLUMN " + (1 + (marked % 5)),
    );
  }
  expect(marks.size).toBeGreaterThan(1);
});
