import type { Body, World, Point } from "./core";
import { Hz, tau, reflect } from "./core";

export interface Mechanic {
  init: (world: World, id: number) => Partial<Body>;
  advance: (world: World, b: Body) => void;
}
function walls(w: World, b: Body, box = true) {
  const r = 300 - w.c.radius;
  for (const axis of box ? (["x", "y"] as const) : (["x"] as const)) {
    const v = axis === "x" ? "vx" : "vy";
    if (Math.abs(b[axis]) > r) {
      b[axis] = Math.sign(b[axis]) * r;
      b[v] *= -1;
      w.emit("impact", b);
    }
  }
}
export function obstacles(rows: number) {
  const pins: Point[] = [];
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < 8 - (row % 2); i++)
      pins.push({
        x: (i - 3.5 + (row % 2) * 0.5) * 72,
        y: -210 + (row * 420) / (rows - 1),
      });
  return pins;
}
const plinko: Mechanic = {
  init: (w) => ({
    x: 500 * w.rng() - 250,
    y: -285 + 35 * w.rng(),
    vx: w.rng() * 90 - 45,
    vy: 80 + 70 * w.rng(),
  }),
  advance(w, b) {
    b.vy += w.c.gravity / Hz;
    b.x += b.vx / Hz;
    b.y += b.vy / Hz;
    for (const pin of w.pegs) {
      const r = 10 + w.c.radius,
        dx = pin.x - b.x,
        dy = pin.y - b.y;
      if (Math.abs(dy) > r || Math.abs(dx) > r) continue;
      const d = Math.hypot(dx, dy) || 0.001;
      if (d >= r) continue;
      b.x = pin.x - (r * dx) / d;
      b.y = pin.y - (r * dy) / d;
      if (reflect(b, dx / d, dy / d, w.c.bounce) > 8) w.emit("impact", b);
    }
    walls(w, b, false);
    if (b.y < -315) {
      b.y = -315;
      b.vy = Math.abs(b.vy);
    }
    if (b.y > 285) {
      w.winner ??= b.id;
      w.emit("escape", b);
      Object.assign(b, w.spawn(b.id));
    }
  },
};
export const lengthFor = (w: World, id: number) =>
  530 * (1 - (w.c.spread * 0.74 * id) / w.c.count);
const pendulum: Mechanic = {
  init: (w, id) => {
    const a = 0.49 + w.rng() * 0.08,
      l = lengthFor(w, id);
    return {
      x: l * Math.sin(a),
      y: l * Math.cos(a) - 255,
      lane: a,
      vx: 0,
      vy: 0,
    };
  },
  advance(w, b) {
    const l = lengthFor(w, b.id),
      old = b.x;
    b.vx -= (((1900 * w.c.speed ** 2) / l) * Math.sin(b.lane)) / Hz;
    b.lane += b.vx / Hz;
    b.x = l * Math.sin(b.lane);
    b.y = l * Math.cos(b.lane) - 255;
    if (old * b.x < 0) w.emit("impact", b);
  },
};
const vortex: Mechanic = {
  init: (w, id) => {
    const r = 40 + w.rng() * 275,
      a = ((id % 3) * tau) / 3 + r * 0.014 + w.rng() * 0.13;
    return { x: r * Math.cos(a), y: r * Math.sin(a), lane: a, vx: r, vy: 0 };
  },
  advance(w, b) {
    b.vx -= w.c.pull / Hz;
    b.lane += (w.c.speed * (0.45 + 130 / b.vx)) / Hz;
    if (b.vx < 26) {
      w.emit("escape", b);
      b.vx = 310;
      b.trail = [];
      b.lane = w.time * w.c.speed + ((b.id % 3) * tau) / 3 + w.rng() * 0.12;
    }
    b.x = b.vx * Math.cos(b.lane);
    b.y = b.vx * Math.sin(b.lane);
  },
};
const territory: Mechanic = {
  init: (w, id) => {
    const dir = id % 2 ? -1 : 1,
      a = (w.rng() - 0.5) * 2.1;
    return {
      x: -dir * 190,
      y: w.rng() * 500 - 250,
      vx: dir * 240 * Math.cos(a),
      vy: 240 * Math.sin(a),
    };
  },
  advance(w, b) {
    const { tiles: n, speed } = w.c,
      cell = 600 / n;
    const oldX = Math.floor((b.x + 300) / cell);
    b.x += (b.vx * speed) / Hz;
    b.y += (b.vy * speed) / Hz;
    walls(w, b);
    const x = Math.floor((b.x + 300) / cell),
      y = Math.floor((b.y + 300) / cell),
      index = x + n * y;
    if (w.grid[index] !== b.id % 2) {
      w.grid[index] = b.id % 2;
      if (x !== oldX) b.vx *= -1;
      else b.vy *= -1;
      w.score += b.id % 2 ? -1 : 1;
      w.emit("impact", b);
    }
  },
};
export const mechanics: Record<string, Mechanic> = {
  peg_race: plinko,
  pendulum,
  vortex,
  territory,
};
