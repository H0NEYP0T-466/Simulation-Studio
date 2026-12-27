import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";

const defaults = catalog.find((t) => t.id === "ring_points")!.defaults;
const config = (seed: number) =>
  parse({
    ...defaults,
    ring_value: "Triple",
    count: 2,
    rings: 10,
    gravity: 0,
    speed: 1.4,
    radius: 11,
    gap: 78,
    last_ring: false,
    seed,
  });

test("gold pays three starting at the innermost ring and the highest total wins", () => {
  const w = new World(config(128));
  const m = w.system as Machine;
  expect(m.label).toBe("10 RINGS LEFT");
  // Cyan claims the final gold but pink has already built a five-point lead.
  const owners = [0, 0, 0, 1, 1, 1, 1, 1, 1, 0];
  const values = [3, 1, 1, 3, 1, 1, 3, 1, 1, 3];
  for (const [i, owner] of owners.entries()) {
    const b = m.balls[owner];
    const { angle, radius } = m.gate(i);
    b.x = radius * Math.cos(angle);
    b.y = radius * Math.sin(angle);
    const previous = m.points[owner];
    m.escape(b);
    m.escape(b);
    expect(m.openings).toBe(i + 1);
    expect(m.points[owner] - previous).toBe(values[i]);
  }
  expect(m.points).toEqual([8, 10]);
  expect(w.winner).toBe(1);
  expect(w.result?.label).toBe("PINK WINS");
});

test.each([13, 42, 128, 129])(
  "shared claims sum to eighteen at seed %i",
  (seed) => {
    const c = config(seed);
    const w = new World(c);
    w.advance(c.duration);
    const m = w.system as Machine;
    expect(m.points[0] + m.points[1]).toBe(18);
    expect(m.openings).toBe(10);
    expect(w.score).toBe(10);
    expect(preflight(c).warnings).toEqual([]);
  },
);

test.each([21, 249])(
  "seed %i reproduces the lead change and cyan final three points",
  (seed) => {
    const w = new World(config(seed));
    const m = w.system as Machine;
    const scores: number[][] = [];
    while (!w.result && w.time < w.c.duration) {
      w.step();
      if (m.openings > scores.length) scores.push([...m.points]);
    }
    if (seed === 249) expect(w.time).toBeGreaterThan(7.7);
    expect(scores).toEqual([
      [3, 0],
      [4, 0],
      [5, 0],
      [5, 3],
      [5, 4],
      [5, 5],
      [5, 8],
      [5, 9],
      [5, 10],
      [8, 10],
    ]);
    expect(w.result?.label).toBe("PINK WINS");
  },
);
