import { expect, test } from "vitest";
import { catalog, World } from "./core";
import type { Puzzle } from "./collection/puzzles";

function quiz(seed = 117, equal_groups = false) {
  const defaults = catalog.find((t) => t.id === "tile_count")!.defaults;
  const settings = {
    ...defaults,
    count_mode: "Compare",
    tile_layout: "Wide left",
    goal: "Finish",
    duration: 10,
    tiles: 8,
    rounds: 1,
    seed,
    equal_groups,
  };
  return new World(settings);
}
function paint(w: World) {
  const sides = [new Set<string>(), new Set<string>()];
  const labels: string[] = [];
  const widths = new Set<number>();
  const pen = {
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    arc() {},
    fill() {},
    fillRect(x: number, y: number, width: number) {
      sides[Number(x > 0)].add([x, y].join(","));
      widths.add(width);
    },
    fillText(text: string) {
      labels.push(text);
    },
  } as unknown as CanvasRenderingContext2D;
  w.system!.paint(pen, []);
  return { sizes: sides.map((s) => s.size), widths: [...widths], labels };
}
test("wide left starts at nine large vs ten small, then reveals only after regrouping", () => {
  const w = quiz();
  expect(paint(w)).toMatchObject({ sizes: [9, 10], widths: [77, 45] });
  w.advance(7);
  const regrouped = paint(w);
  expect(regrouped).toMatchObject({ sizes: [9, 10], widths: [40] });
  expect(regrouped.labels.filter((t) => t === "?")).toHaveLength(2);
  expect(w.result).toBeUndefined();
  w.advance(8);
  expect(w.result).toMatchObject({ at: 8, label: "B WINS  9 / 10" });
  expect(paint(w).labels).toEqual(expect.arrayContaining(["9", "10"]));
});
test("the seed can reverse the winner and equal groups still take precedence", () => {
  const w = quiz(118);
  expect(paint(w).sizes).toEqual([10, 9]);
  w.advance(10);
  expect(w.result?.label).toBe("A WINS  10 / 9");
  expect((quiz(118, true).system as Puzzle).groups).toEqual([28, 28]);
});
