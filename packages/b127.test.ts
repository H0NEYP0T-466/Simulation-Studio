import { expect, test } from "vitest";
import { catalog, World, parse } from "./core";

function quiz(template: string, seed = 42) {
  return new World(
    parse({
      ...catalog.find((t) => t.id === template)!.defaults,
      seed,
      rounds: 1,
      duration: 10,
      goal: "Finish",
      ...(template === "contrast"
        ? { contrast_mode: "Pink stripes" }
        : {
            count_mode: "Compare",
            tile_layout: "Columns",
            tiles: 13,
            equal_groups: false,
          }),
    }),
  );
}

function frame(w: World, t: number) {
  w.advance(t);
  const rects: { x: number; y: number; size: number; color: string }[] = [];
  const labels: string[] = [];
  const pen = {
    fillStyle: "",
    fillRect(x: number, y: number, size: number) {
      rects.push({ x, y, size, color: this.fillStyle });
    },
    fillText(s: string) {
      labels.push(s);
    },
    beginPath() {},
    arc() {},
    fill() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
  };
  w.system!.paint(pen as unknown as CanvasRenderingContext2D, []);
  return { rects, labels };
}

test("fourteen stripes per panel converge to one gray behind identical pink squares", () => {
  const w = quiz("contrast");
  const first = frame(w, 1).rects;
  expect(first).toHaveLength(30);
  expect(new Set(first.slice(0, 28).map((r) => r.color)).size).toBe(4);
  expect(first[28].color).toBe(first[29].color);
  expect(first[28].x).toBe(first[29].x);
  expect(first[28].y).not.toBe(first[29].y);
  const last = frame(w, 7.6);
  expect(new Set(last.rects.slice(0, 28).map((r) => r.color)).size).toBe(1);
  expect(last.rects[28]).toEqual(last.rects[29]);
  expect(last.labels).toContain("RGB MATCH");
  expect(w.result).toBeUndefined();
  w.advance(8);
  expect(w.result?.label).toBe("SAME COLOUR");
});

test("columns regroup without changing the number of tiles on either side", () => {
  const w = quiz("tile_count");
  for (const time of [1, 4, 7]) {
    const { rects, labels } = frame(w, time);
    expect(labels.filter((v) => v === "?")).toHaveLength(2);
    for (const left of [true, false]) {
      const side = rects.filter((r) => r.x < 0 === left);
      expect(side).toHaveLength(left ? 15 : 14);
      if (time !== 4) {
        expect(new Set(side.map((r) => r.x)).size).toBe(
          time === 7 ? 5 : left ? 3 : 2,
        );
        expect(new Set(side.map((r) => r.y)).size).toBe(
          time === 7 ? 3 : left ? 5 : 7,
        );
      }
    }
  }
  expect(frame(w, 8).labels).toEqual(expect.arrayContaining(["15", "14"]));
  expect(w.result?.label).toBe("A WINS  15 / 14");
  const other = quiz("tile_count", 43);
  other.advance(8);
  expect(other.result?.label).toBe("B WINS  14 / 15");
});
