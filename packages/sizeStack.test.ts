import { expect, test } from "vitest";
import { World, catalog } from "./core";

function scene(seed = 116, size_layout = "Stacked") {
  const defaults = catalog.find((t) => t.id === "size_trick")!.defaults;
  return new World({
    ...defaults,
    seed,
    size_layout,
    variation: "Dynamic",
    arms: 8,
    rounds: 1,
    duration: 10,
    width: 720,
    height: 1280,
  });
}

function frame(world: World, time: number) {
  world.advance(time);
  const circles: number[][] = [];
  const labels: string[] = [];
  const pen = {
    beginPath() {},
    fill() {},
    stroke() {},
    moveTo() {},
    lineTo() {},
    arc(x: number, y: number, r: number) {
      circles.push([x, y, r]);
    },
    fillText(label: string) {
      labels.push(label);
    },
  } as unknown as CanvasRenderingContext2D;
  world.system!.paint(pen, ["white", "gray"]);
  return { circles, labels };
}

test("stacked size illusion removes only the orbiters and reports the drawn radius", () => {
  const world = scene();
  const initial = frame(world, 1);
  expect(initial.circles).toHaveLength(18);
  expect(initial.circles[8]).toEqual([0, -210, 57]);
  expect(initial.circles[17]).toEqual([0, 140, 57]);
  expect(initial.circles[0][2]).toBeGreaterThan(initial.circles[9][2]);
  const reveal = frame(world, 7.6);
  expect(reveal.circles).toHaveLength(4);
  expect(reveal.circles.every(([, , r]) => r === 57)).toBe(true);
  expect(reveal.labels).toContain("RADIUS = 57");
  expect(world.result).toBeUndefined();
  world.advance(8);
  expect(world.result).toMatchObject({
    at: 8,
    label: "SAME SIZE",
    success: true,
  });
});

test("the seed controls stacked orbits and horizontal pairs stay side by side", () => {
  expect(frame(scene(), 1)).toEqual(frame(scene(), 1));
  expect(frame(scene(), 1)).not.toEqual(frame(scene(117), 1));
  const horizontal = frame(scene(116, "Horizontal"), 1);
  expect(horizontal.circles[8].slice(0, 2)).toEqual([-151, 0]);
  expect(horizontal.circles[17].slice(0, 2)).toEqual([151, 0]);
});
