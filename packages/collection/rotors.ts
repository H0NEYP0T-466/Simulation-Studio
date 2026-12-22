import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  type Pen,
  type Marble,
  dt,
  T,
  cos,
  sin,
  hypot,
  abs,
  min,
  ring,
  line,
  disk,
  text,
} from "./system";

const irisRadius = (a: number, travel: number) =>
  149 + 0.39 * travel * sin(a * 3.7);
const piston = (a: number, travel: number) =>
  34 + travel * 0.43 * (1 + cos(a * 1.5));
export function rotors(m: Machine, bar: Segment) {
  const { a, c, kind: k } = m;
  const { speed: s, arms: n, stroke } = c;
  const broken = m.chamber?.burstAt != null;
  switch (k) {
    case "gear_cluster": {
      const r = min(101, stroke);
      for (let i = 0; i < 3; i++) {
        const x = [0, -117, 117][i],
          y = i ? 75 : -128,
          sign = i ? 1 : -1,
          spin = s * sign;
        for (let j = 0; j < n; j++) {
          const t = a * sign + (T * (j + (i ? 0.5 : 0))) / n;
          bar(
            x + 0.76 * r * cos(t),
            y + 0.76 * r * sin(t),
            x + 1.05 * r * cos(t),
            y + 1.05 * r * sin(t),
            min(14, 86 / n),
            i,
            y * spin,
            -x * spin,
            spin,
          );
        }
        bar(x, y, x, y, 0.8 * r, i);
      }
      break;
    }
    case "hub_sweep": {
      if (broken) break;
      const r = stroke * 0.84,
        tip = 263 - 77 * min(1, (m.active / c.count) ** 3);
      for (let j = 0; j < n; j++) {
        const t = a + (T * j) / n;
        bar(r * cos(t), r * sin(t), tip * cos(t), tip * sin(t), 6, j, 0, 0, s);
      }
      bar(0, 0, 0, 0, r, 1);
      break;
    }
    case "slot_star": {
      if (broken) break;
      for (let j = 0; j < n; j++) {
        const t = a + (T * j) / n;
        // Taper each vane toward the axle, leaving radial slots between its neighbors.
        const tip = stroke + 40;
        for (const sign of [-1, 1]) {
          const b = t + (sign * 2.18) / n;
          bar(
            54 * cos(b),
            54 * sin(b),
            tip * cos(t),
            tip * sin(t),
            11,
            j,
            0,
            0,
            s,
          );
        }
        bar(
          119 * cos(t),
          119 * sin(t),
          119 * cos(t),
          119 * sin(t),
          min(35, 129 / n),
          j,
          0,
          0,
          s,
        );
      }
      bar(0, 0, 0, 0, 51, 2);
      break;
    }
    case "pole_motor":
    case "portal_iris":
    case "wobble_piston": {
      if (broken) break;
      for (let j = 0; j < n; j++) {
        const t = (T * j) / n;
        bar(285 * cos(t), 285 * sin(t), 301 * cos(t), 301 * sin(t), 5, 2);
      }
      if (k === "pole_motor") {
        for (const sign of [-1, 1])
          bar(
            0,
            0,
            sign * stroke * cos(a),
            sign * stroke * sin(a),
            11,
            sign > 0 ? 0 : 1,
            0,
            0,
            s,
          );
      } else if (k === "wobble_piston") {
        const r = piston(a, stroke),
          v = -0.645 * stroke * s * sin(1.5 * a),
          x = r * cos(a),
          y = r * sin(a);
        bar(x, y, x, y, 38, 0, v * cos(a) - s * y, v * sin(a) + s * x);
      }
      break;
    }
    default:
      return false;
  }
  return true;
}

// Charge follows the marble, independent of the instantaneous split count.
export function magnet(m: Machine, b: Marble) {
  const sign = b.id % 2 ? -1 : 1;
  b.tint = b.id % 2;
  for (const pole of [-1, 1]) {
    const x = pole * m.c.stroke * cos(m.a) - b.x,
      y = pole * m.c.stroke * sin(m.a) - b.y;
    const force = (dt * sign * pole * m.c.pull * 1350) / (x * x + y * y + 2100);
    b.vx += x * force;
    b.vy += y * force;
  }
}
export function arcImpact(m: Machine, b: Marble) {
  const t = Math.atan2(b.y, b.x);
  if (abs(cos(t - m.a)) < sin((m.c.gap * T) / 1440)) return;
  m.chamber?.split(b, -cos(t), -sin(t));
}
export function portal(m: Machine, b: Marble, x: number, y: number) {
  const { a, c } = m;
  const before = hypot(x, y) - irisRadius(a - c.speed * dt, c.stroke);
  const after = hypot(b.x, b.y) - irisRadius(a, c.stroke);
  if (before < 0 === after < 0) return;
  const t = Math.atan2(b.y, b.x),
    sign = after < 0 ? -1 : 1;
  if (cos((t - a) * c.arms) < cos((c.gap * T) / 230)) return;
  m.chamber?.split(b, sign * cos(t), sign * sin(t));
}
export function drawRotors(m: Machine, g: Pen, p: string[]) {
  if (m.chamber?.burstAt != null) return;
  const { kind: k, a, c } = m;
  if (k === "pole_motor") {
    for (let i = 0; i < 2; i++) {
      const r = i ? -c.stroke : c.stroke;
      for (let j = 1; j <= 3; j++)
        ring(
          g,
          r * cos(a),
          r * sin(a),
          j * 18 + 8 * cos(4 * a),
          p[i] + "77",
          2,
        );
    }
    disk(g, 0, 0, 32, "#142336");
    ring(g, 0, 0, 32, p[0], 3);
    text(g, 0, 0, "N/S", "white", 22);
  }
  if (k === "wobble_piston") {
    const r = piston(a, c.stroke),
      x = r * cos(a),
      y = r * sin(a);
    line(g, 0, 0, x, y, "#a2b7ce", 5);
    disk(g, 0, 0, 7, "white");
    disk(g, x, y, 34, "#132838");
    text(g, x, y, "2×");
    for (let i = 0; i < 2; i++) {
      const t = a + (i * T) / 2,
        d = T / 4 - (c.gap * T) / 1440;
      ring(g, 0, 0, 299, p[i], 9, t - d, t + d);
    }
  }
  if (k === "portal_iris") {
    const r = irisRadius(a, c.stroke);
    ring(g, 0, 0, r, "#bdba9788", 3);
    for (let i = 0; i < c.arms; i++) {
      const t = a + (i * T) / c.arms,
        d = (c.gap * T) / (230 * c.arms);
      ring(g, 0, 0, r, p[i % p.length], 8, t - d, t + d);
      for (const h of [t - d, t + d])
        disk(g, r * cos(h), r * sin(h), 6, "white");
    }
  }
}
