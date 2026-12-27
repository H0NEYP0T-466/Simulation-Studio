import { expect, test } from "vitest";
import { catalog, World, parse } from "./core";
import type { DispatchRace } from "./collection/dispatch";
import type { Challenge } from "./collection/challenges";

function world(template: string, settings: Record<string, string | number>) {
  return new World(
    parse({
      ...catalog.find((t) => t.id === template)!.defaults,
      duration: 10,
      goal: "Finish",
      ...settings,
    }),
  );
}

test("moving the mixed car to the left preserves the schedule and the winner", () => {
  const settings = { count: 12, rows: 10, seed: 42 };
  const w = world("lift", { ...settings, dispatch_mode: "Mixed left" });
  const original = world("lift", { ...settings, dispatch_mode: "Dispatch" });
  const race = w.system as DispatchRace;
  expect(race.cars).toEqual(
    [...(original.system as DispatchRace).cars].reverse(),
  );
  const groups = race.cars.map((car) =>
    car.legs.filter((leg) => leg.to === 0).flatMap((leg) => leg.group),
  );
  expect(groups[0]).toEqual(race.requests);
  expect(groups[1]).toEqual([...race.requests].sort((a, b) => a - b));
  expect(race.cars[1].total).toBeLessThan(race.cars[0].total);
  w.advance(10);
  expect(w.result?.label).toBe("SORTED WINS");
  expect(w.score).toBe(24);
  expect(race.cars.map((car) => [car.floor, car.served])).toEqual([
    [0, 12],
    [0, 12],
  ]);
});

function arrows(w: World, t: number) {
  w.advance(t);
  const cells: { angle: number; color: string }[] = [];
  let angle = 0;
  const g = {
    fillStyle: "",
    save() {
      angle = 0;
    },
    translate() {},
    rotate(v: number) {
      angle = v;
    },
    beginPath() {},
    closePath() {},
    fill() {
      cells.push({ angle, color: this.fillStyle });
    },
    moveTo() {},
    lineTo() {},
    stroke() {},
    restore() {},
    arc() {},
    fillText() {},
  };
  const challenge = w.system as Challenge;
  challenge.paint(g as unknown as CanvasRenderingContext2D, []);
  expect(cells).toHaveLength(64);
  expect(cells.filter((c) => c.angle !== cells[0].angle)).toHaveLength(1);
  expect(cells[32].angle - cells[0].angle).toBeCloseTo(Math.PI / 4);
  return cells;
}

test("the clockwise offset stays fixed as all 64 triangles swing", () => {
  const w = world("odd", { odd_mode: "Swing", rows: 8, seed: 17 });
  const a = arrows(w, 1);
  const b = arrows(w, 3);
  expect(a[0].angle).not.toBeCloseTo(b[0].angle);
  expect(b.every((c) => c.color === "#48ff52")).toBe(true);
  expect(w.result).toBeUndefined();
  const reveal = arrows(w, 8);
  expect(reveal[32].color).toBe("#9472ff");
  expect(w.result).toMatchObject({ at: 8, label: "ROW 5  COLUMN 1" });
});
