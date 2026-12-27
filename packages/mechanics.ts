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
export function dropThroughPegs(w: World, b: Body) {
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
    // Resolve in the moving pin's frame, then restore world velocity.
    const vx = pin.vx ?? 0;
    b.vx -= vx;
    const speed = reflect(b, dx / d, dy / d, w.c.bounce);
    b.vx += vx;
    if (speed > 8) w.emit("impact", b);
  }
  walls(w, b, false);
  if (b.y < -315) {
    b.y = -315;
    b.vy = Math.abs(b.vy);
  }
}
const plinko: Mechanic = {
  init: (w) => ({
    x: 500 * w.rng() - 250,
    y: -285 + 35 * w.rng(),
    vx: w.rng() * 90 - 45,
    vy: 80 + 70 * w.rng(),
  }),
  advance(w, b) {
    if (b.level) {
      b.x += (-270 + (540 * (b.level - 0.5)) / w.c.count - b.x) * 0.04;
      b.y += (315 - b.y) * 0.04;
      return;
    }
    dropThroughPegs(w, b);
    if (b.y > 285) {
      w.winner ??= b.id;
      w.emit("escape", b);
      if (w.finite) {
        // Finishers assemble in arrival order under the stripe.
        b.level = w.score;
        b.trail = [];
      } else Object.assign(b, w.spawn(b.id));
    }
  },
};
export const lengthFor = (w: World, id: number) =>
  w.c.falling_fan
    ? 570 * (1 - (0.79 * id) / Math.max(1, w.c.count - 1))
    : 530 * (1 - (w.c.spread * 0.74 * id) / w.c.count);

// A half-cycle difference between neighbours brings every weight back
// through vertical together, alternating the direction of approach.
function swingFan(w: World, b: Body) {
  const { duration, speed, seed, spread } = w.c;
  const end = w.finite ? duration - Math.min(0.45, duration * 0.08) : duration;
  const base = Math.round(end * speed * 1.2);
  const omega = (Math.PI * (base + b.id)) / end;
  const amplitude = spread * (0.48 + 0.025 * Math.sin(seed));
  const angle = w.time >= end ? 0 : amplitude * Math.sin(omega * w.time);
  const crossed = b.lane * angle < 0;
  const length = lengthFor(w, b.id);
  b.lane = angle;
  b.x = length * Math.sin(angle);
  b.y = length * Math.cos(angle) - 255;
  b.vx = w.time >= end ? 0 : amplitude * omega * Math.cos(omega * w.time);
  if (crossed) w.emit("impact", b);
  if (w.time >= end && b.id === w.c.count - 1)
    w.finish(w.c.count + " WEIGHTS ALIGNED");
}

const pendulum: Mechanic = {
  init: (w, id) => {
    if (w.c.falling_fan) return { y: lengthFor(w, id) - 255 };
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
    if (w.c.falling_fan) return swingFan(w, b);
    const l = lengthFor(w, b.id),
      old = b.x;
    b.vx -= (((1900 * w.c.speed ** 2) / l) * Math.sin(b.lane)) / Hz;
    if (w.finite) {
      // Couple each arm to the conductor for the last movement.
      const mix = Math.min(
        1,
        Math.max(0, (w.time / w.c.duration - 0.58) / 0.27),
      );
      const phase = w.time * w.c.speed * 2;
      b.vx += (0.95 * w.c.speed * Math.cos(phase) - b.vx) * mix * 0.06;
      b.lane += (0.475 * Math.sin(phase) - b.lane) * mix * 0.08;
    }
    b.lane += b.vx / Hz;
    b.x = l * Math.sin(b.lane);
    b.y = l * Math.cos(b.lane) - 255;
    if (old * b.x < 0) {
      b.level = 1;
      w.emit("impact", b);
    }
  },
};
const vortex: Mechanic = {
  init: (w, id) => {
    const r = 40 + w.rng() * 275,
      a = ((id % 3) * tau) / 3 + r * 0.014 + w.rng() * 0.13;
    return { x: r * Math.cos(a), y: r * Math.sin(a), lane: a, vx: r, vy: 0 };
  },
  advance(w, b) {
    if (w.finite && w.result) {
      b.hidden = false;
      const age = w.time - w.result.at,
        r = 22 + (270 - (80 * (b.id % 7)) / 7) * (1 - Math.exp(-age * 2.1));
      b.lane += 0.65 / Hz;
      b.x = r * Math.cos(b.lane);
      b.y = r * Math.sin(b.lane);
      return;
    }
    b.vx -= w.c.pull / Hz;
    b.lane += (w.c.speed * (0.45 + 130 / b.vx)) / Hz;
    if (b.vx < 26) {
      w.emit("escape", b);
      if (w.finite && w.time / w.c.duration > 0.32) {
        b.hidden = true;
        b.trail = [];
        if (w.bodies.every((o) => o.hidden)) {
          w.finish("CORE RELEASE  •  " + w.score + " CAPTURES", true, b);
          for (const o of w.bodies) {
            o.hidden = false;
            o.lane = (tau * o.id) / w.c.count;
          }
        }
        return;
      }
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
