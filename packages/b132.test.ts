import { expect, test } from "vitest";
import { catalog, World } from "./core";
import { bridgePath } from "./collection/puzzles";

test("only the upper bridge endpoint can start among the three labeled vertices", () => {
  const edges = new Set<string>();
  const degree = new Map<string, number>();
  for (let i = 1; i < bridgePath.length; i++) {
    const a = bridgePath[i - 1],
      b = bridgePath[i];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBe(154);
    edges.add([String(a), String(b)].sort().join("/"));
    for (const v of [String(a), String(b)])
      degree.set(v, (degree.get(v) ?? 0) + 1);
  }
  expect(edges.size).toBe(14);
  expect([0, 12, 6].map((i) => degree.get(String(bridgePath[i])))).toEqual([
    3, 2, 2,
  ]);
  expect([...degree.values()].filter((v) => v % 2)).toHaveLength(2);
});

test("the bridge starts at C and follows the entire path in blue", () => {
  const w = new World({
    ...catalog.find((t) => t.id === "one_line")!.defaults,
    stroke_layout: "Bridge",
    rounds: 1,
    seed: 131,
    duration: 10,
    goal: "Finish",
  });
  const labels = new Map<string, number[]>();
  const lines: number[][] = [];
  let start: number[] = [],
    end: number[] = [];
  const pen = {
    strokeStyle: "",
    save() {},
    restore() {},
    scale() {},
    beginPath() {},
    moveTo(x: number, y: number) {
      start = [x, y];
    },
    lineTo(x: number, y: number) {
      end = [x, y];
    },
    stroke() {
      if (this.strokeStyle === "#51adff") lines.push([...start, ...end]);
    },
    arc() {},
    fill() {},
    fillText(t: string, x: number, y: number) {
      labels.set(t, [x, y]);
    },
  };
  w.advance(10);
  w.system!.paint(pen as unknown as CanvasRenderingContext2D, []);
  expect(labels.get("C")).toEqual(bridgePath[0]);
  expect(labels.get("A")).toEqual(bridgePath[12]);
  expect(labels.get("B")).toEqual(bridgePath[6]);
  expect(lines).toEqual(
    bridgePath.slice(1).map((v, i) => [...bridgePath[i], ...v]),
  );
  expect(w.result?.label).toBe("C / 14 EDGES");
});
