import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  type Pen,
  T,
  cos,
  sin,
  min,
  max,
  hypot,
  disk,
  line,
  ring,
} from "./system";

export function extra(m: Machine, bar: Segment) {
  const { kind: k, c, a } = m;
  const n = c.arms,
    s = c.speed;
  if (k === "sickle") {
    let u = 0,
      v = 0;
    for (let i = 1; i <= 15; i++) {
      const t = i / 15,
        angle = a + c.bend * t,
        x = t * 237 * cos(angle),
        y = t * 237 * sin(angle);
      bar(u, v, x, y, 12 - 7 * t, 1, 0, 0, s);
      u = x;
      v = y;
    }
    bar(0, 0, -64 * cos(a), -64 * sin(a), 8, 1, 0, 0, s);
    bar(0, 0, 0, 0, 32, 0);
  } else if (k === "petal_drive") {
    for (let i = 0; i < n; i++) {
      const t = a + (T * i) / n;
      bar(
        74 * cos(t),
        74 * sin(t),
        c.stroke * cos(t),
        c.stroke * sin(t),
        min(40, 206 / n),
        i,
        0,
        0,
        s,
      );
    }
    bar(0, 0, 0, 0, 77);
  } else if (k === "four_bar") {
    // Circle intersection closes the coupler between crank and rocker.
    const crank = 30 + c.stroke * 0.1;
    const point = (t: number) => {
      const x = -65 + crank * cos(t),
        y = 50 + crank * sin(t),
        dx = 65 - x,
        dy = 50 - y;
      const d = hypot(dx, dy),
        h = Math.sqrt(max(0, 158 ** 2 - (d * d) / 4)) / d;
      return [x, y, x + dx / 2 - dy * h, y + dy / 2 + dx * h];
    };
    const [x, y, u, v] = point(a),
      [x2, y2, u2, v2] = point(a + 0.001 * s);
    const omega =
      (((u - x) * (v2 - y2) - (v - y) * (u2 - x2)) * 1000) / 158 ** 2;
    const rocker =
      (((u - 65) * (v2 - v) - (v - 50) * (u2 - u)) * 1000) / 158 ** 2;
    bar(-65, 50, x, y, 12, 0, 50 * s, 65 * s, s);
    bar(65, 50, u, v, 11, 2, 50 * rocker, -65 * rocker, rocker);
    bar(
      x,
      y,
      u + (u - x) * 0.26,
      v + (v - y) * 0.26,
      12,
      1,
      (x2 - x) * 1000 + omega * y,
      (y2 - y) * 1000 - omega * x,
      omega,
    );
  } else if (k === "polygon_lock") {
    const r = 183,
      d = T / n;
    for (let i = 0; i < n; i++) {
      const t = a + i * d;
      const g = c.gap * 0.002;
      bar(
        r * cos(t + g),
        r * sin(t + g),
        r * cos(t + d - g),
        r * sin(t + d - g),
        14,
        i,
        0,
        0,
        s,
      );
      bar(
        45 * cos(-a + i * d),
        45 * sin(-a + i * d),
        96 * cos(-a + i * d),
        96 * sin(-a + i * d),
        6,
        i,
        0,
        0,
        -s,
      );
    }
    bar(0, 0, 0, 0, 46);
  } else return false;
  return true;
}

export function drawExtra(m: Machine, g: Pen, p: string[]) {
  if (m.kind === "four_bar") {
    line(g, -65, 50, 65, 50, "#465168", 10);
    for (const b of m.bars) {
      disk(g, b.x, b.y, 20, "#18263e");
      ring(g, b.x, b.y, 20, p[0], 4);
    }
  }
}
