import { expect, test } from "vitest";
import { World, parse, catalog } from "./core";
import { Counter } from "./collection/counter";
import { Demolition } from "./collection/courses";

const defaults = (id: string) => catalog.find((t) => t.id === id)!.defaults;

test("the needle finds 100 on both passes, then continues", () => {
  const w = new World(
    parse({
      ...defaults("alignment"),
      alignment_mode: "Counter",
      count: 1,
      rounds: 3,
      duration: 7,
    }),
  );
  const gauge = w.system as Counter;
  expect(gauge).toBeInstanceOf(Counter);
  let locks = 0;
  for (let i = 0; i < 7 * 240; i++) {
    const before = gauge.value;
    w.step();
    if (gauge.value === 100) {
      if (before !== 100) locks++;
      expect(w.bodies[0].x).toBe(0);
      expect(gauge.label).toBe("PERFECT");
    }
  }
  expect(locks).toBe(6);
  expect(w.result).toMatchObject({ success: true, label: "PERFECT" });
  expect(gauge.label).toBe("PAUSE");
  expect(gauge.value).toBeLessThan(100);
});

test("each pyramid tile takes two hits and releases one matching marble", () => {
  const w = new World(
    parse({
      ...defaults("brick"),
      brick_shape: "Pyramid",
      wall_mode: "Convert",
      count: 146,
      seed: 13,
      tiles: 17,
      radius: 8,
      speed: 2.1,
      duration: 10,
    }),
  );
  const arena = w.system as Demolition;
  expect(arena.label).toBe("145 LEFT");
  const rows = Array.from(new Set(arena.blocks.map((b) => b.y)));
  expect(rows.map((y) => arena.blocks.filter((b) => b.y === y).length)).toEqual(
    [1, 1, 3, 3, 5, 5, 7, 7, 9, 9, 11, 11, 13, 13, 15, 15, 17],
  );
  expect(arena.blocks.every((b) => b.hp === 2)).toBe(true);
  for (let i = 0; i < 240 && arena.blocks.every((b) => b.hp === 2); i++)
    w.step();
  expect(arena.blocks.some((b) => b.hp === 1)).toBe(true);
  expect(arena.active).toBe(1);
  w.advance(10);
  expect(w.result).toMatchObject({ success: true, label: "ALL CLEAR" });
  expect(arena.active).toBe(146);
  expect(arena.blocks).toHaveLength(0);
  expect(
    arena.balls
      .slice(1)
      .map((b) => b.tint)
      .sort(),
  ).toEqual(arena.shape.map((b) => b.tone).sort());
  expect(arena.balls.every((b) => b.y <= 415)).toBe(true);
});
