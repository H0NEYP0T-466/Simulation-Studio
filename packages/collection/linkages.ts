import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  type Pen,
  PI,
  T,
  sin,
  cos,
  min,
  max,
  line,
  ring,
  disk,
} from "./system";

// Joint positions and speeds are evaluated at the same instant. A segment
// turning around a translating joint has velocity V + omega x (p - pivot).
export function linkage(m: Machine, bar: Segment) {
  const { a, c, kind: k } = m;
  const { arms: n, stroke: h, bend, speed: s } = c;
  const broken = m.chamber?.burstAt != null;
  const swing = cos(2 * a),
    travel = h * (1 - swing) * 0.5,
    speed = h * s * sin(2 * a);
  switch (k) {
    case "elbow_wheel":
      if (!broken)
        for (let j = 0; j < n; j++) {
          const t = a + (T * j) / n,
            x = h * 0.52 * cos(t),
            y = h * 0.52 * sin(t);
          const u = t + bend * sin(3 * a),
            relative = 3 * s * bend * cos(3 * a);
          bar(0, 0, x, y, 6, j, 0, 0, s);
          bar(
            x,
            y,
            x + h * 0.52 * cos(u),
            y + h * 0.52 * sin(u),
            7,
            j + 1,
            relative * y,
            -relative * x,
            s + relative,
          );
        }
      break;
    case "springboard":
      if (!broken) {
        const y = 75 + m.spring.position;
        bar(-h, y, h, y, 13, 0, 0, m.spring.velocity);
        for (const side of [-1, 1])
          bar(side * min(248, h + 92), -34, side * h, 44, 6, 1);
      }
      break;
    case "shutter_mill":
      if (!broken) {
        const inner = 116 - travel * 0.48,
          outer = 151;
        for (let j = 0; j < n; j++) {
          const t = (j * T) / n,
            x = cos(t),
            y = sin(t);
          const l = t + T / n;
          bar(
            inner * x,
            inner * y,
            outer * x,
            outer * y,
            9,
            j,
            -speed * 0.48 * x,
            -speed * 0.48 * y,
          );
          bar(
            inner * x,
            inner * y,
            inner * cos(l),
            inner * sin(l),
            6,
            j,
            -speed * 0.48 * x,
            -speed * 0.48 * y,
          );
        }
        for (const side of [-1, 1]) bar(87 * side, -260, 48 * side, -154, 6, 1);
      }
      break;
    case "escapement":
      if (!broken) {
        const u = 0.37 * sin(2 * a),
          omega = 0.74 * s * swing;
        for (const side of [-1, 1]) {
          const t = PI / 2 + side * 0.88 + u;
          bar(
            0,
            -87,
            h * cos(t),
            -87 + h * sin(t),
            8,
            side + 1,
            -87 * omega,
            0,
            omega,
          );
          bar(91 * side, -260, 41 * side, -134, 5, 0);
        }
        bar(0, 38, 0, 38, 47, 2);
        for (let j = 0; j < n; j++) {
          const t = a + (T * j) / n,
            x = cos(t),
            y = sin(t);
          bar(42 * x, 38 + 42 * y, 61 * x, 38 + 61 * y, 6, 2, s * 38, 0, s);
        }
      }
      break;
    case "split_bed":
      if (broken) break;
      for (const side of [-1, 1]) {
        const y = 163 + side * h * 0.46 * swing;
        bar(side * 10, y, side * 295, y, 14, side + 1, 0, -side * 0.92 * speed);
      }
      break;
    case "rocker_jaw": {
      if (broken) break;
      const t = 0.34 - 0.00095 * h * sin(2 * a),
        omega = 0.0019 * h * s * swing;
      // The right jaw rotates about its fixed top pivot (141,-267).
      bar(-146, -267, -87, 243, 14, 0);
      bar(
        141,
        -267,
        141 - 529 * sin(t),
        -267 + 529 * cos(t),
        14,
        1,
        267 * omega,
        141 * omega,
        -omega,
      );
      bar(-87, 237, 90, 237, 8, 2);
      break;
    }
    case "annulus":
      m.wall = 301 - travel * 0.64;
      bar(0, 0, 0, 0, 48, 2);
      break;
    case "diagonal_vice": {
      const q = Math.SQRT1_2;
      for (const side of [-1, 1]) {
        const d = (227 - travel * 0.94) * q * side,
          v = -speed * 0.94 * q * side;
        bar(d - 86, d + 86, d + 86, d - 86, 16, side + 1, v, v);
        for (const f of [-1, 1])
          bar(
            d - 86 * f,
            d + 86 * f,
            d + 41 * side,
            d + 41 * side,
            10,
            side + 1,
            v,
            v,
          );
      }
      break;
    }
    case "cam_drop": {
      if (!broken) {
        const phase = (a / PI) % 1,
          lifting = phase < 0.76;
        const p = lifting ? phase / 0.76 : (1 - phase) / 0.24;
        const y = 159 - h * (1 - cos(p * PI)) * 0.5;
        const vy = (-h * 0.5 * s * sin(p * PI)) / (lifting ? 0.76 : -0.24);
        bar(-99, y, 99, y, 17, 0, 0, vy);
        bar(-123, 205, 123, 205, 23, 1);
      }
      break;
    }
    default:
      return false;
  }
  return true;
}

export function drawLinkage(m: Machine, g: Pen, p: string[]) {
  const { kind: k, bars, a, c } = m;
  const steel = "#566886";
  if (k === "cam_drop") {
    const x = 28 * cos(2 * a),
      y = -345 + 28 * sin(2 * a);
    disk(g, x, y, 55, steel);
    ring(g, x, y, 55, p[1], 4);
    line(g, 0, -345, 0, bars[0]?.y ?? 120, "#dde9f9", 7);
    disk(g, 0, -345, 10, p[0]);
  }
  if (!bars.length) return;
  if (k === "springboard") {
    for (const side of [-1, 1]) {
      const x = side * c.stroke * 0.7,
        y = bars[0].y;
      for (let j = 0; j < 8; j++) {
        const dx = 14 * (j % 2 === 0 ? 1 : -1);
        line(
          g,
          x - dx,
          y + (j * (193 - y)) / 8,
          x + dx,
          y + ((j + 1) * (193 - y)) / 8,
          p[1],
          4,
        );
      }
    }
    line(g, -c.stroke, 193, c.stroke, 193, steel, 13);
  } else if (k === "rocker_jaw") {
    const jaw = bars[1];
    disk(g, jaw.x, jaw.y, 20, p[1]);
    line(g, jaw.u, jaw.v, 255, 230 + 20 * sin(2 * a), steel, 10);
  } else if (k === "split_bed") {
    for (const b of bars)
      for (const f of [0.25, 0.75])
        line(g, b.u * f, b.y, b.u * f, 311, steel, 11);
  } else if (k === "annulus" && m.chamber?.burstAt == null) {
    ring(g, 0, 0, m.wall, p[0], 6);
    for (let j = 0; j < 12; j++) {
      const x = cos((j * T) / 12),
        y = sin((j * T) / 12);
      line(g, m.wall * x, m.wall * y, 325 * x, 325 * y, steel, 6);
    }
  } else if (k === "diagonal_vice") {
    line(
      g,
      bars[0].x + 86,
      bars[0].y - 86,
      bars[3].x + 86,
      bars[3].y - 86,
      p[2],
      4,
    );
  } else if (k === "elbow_wheel") {
    for (let j = 1; j < bars.length; j += 2)
      disk(g, bars[j].x, bars[j].y, 10, p[0]);
  } else if (k === "shutter_mill") {
    const inner = bars[0].x;
    ring(g, 0, 0, (151 + inner) * 0.5, "#394358", 151 - inner);
  }
}

// Extra contact domains shared by collision correction and pressure sampling.
// Return positive distance on the playable side of each face.
export function clearance(m: Machine, x: number, y: number) {
  const [left, right] = m.bars;
  if (m.kind === "split_bed") return (x < 0 ? left : right).y - 14 - y;
  const l = left.x + ((y - left.y) * (left.u - left.x)) / (left.v - left.y);
  const r =
    right.x + ((y - right.y) * (right.u - right.x)) / (right.v - right.y);
  return min(x - l - 14, r - x - 14, 229 - y);
}
export function constrain(m: Machine, b: { x: number; y: number }, r: number) {
  const [left, right] = m.bars;
  if (m.kind === "split_bed") {
    b.y = min(b.y, (b.x < 0 ? left : right).y - 14 - r);
    return;
  }
  b.y = min(b.y, 229 - r);
  const lo =
    left.x + ((b.y - left.y) * (left.u - left.x)) / (left.v - left.y) + 14;
  const hi =
    right.x +
    ((b.y - right.y) * (right.u - right.x)) / (right.v - right.y) -
    14;
  b.x = hi - lo < 2 * r ? (lo + hi) / 2 : max(lo + r, min(hi - r, b.x));
}
