import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  type Pen,
  type Marble,
  T,
  cos,
  sin,
  abs,
  min,
  floor,
  ring,
  line,
  disk,
  text,
} from "./system";

export const prism = ["#1edcff", "#ff5bc9", "#ffce57", "#4bf59b"];
export function rippled(k: string) {
  return k === "orbit_cross" || k === "flex_bar";
}
export function contour(t: number) {
  return 299 - 7 * cos(8 * t);
}
export function sifters(m: Machine, bar: Segment) {
  const { c, kind: k, a } = m;
  const { arms: n, stroke, speed: s } = c;
  if (!rippled(k) && k !== "anvil_rocker" && k !== "chroma_shift") return false;
  if (m.chamber?.burstAt != null) return true;
  if (k === "orbit_cross") {
    const r = stroke * 0.87,
      x = r * cos(a),
      y = r * sin(a),
      spin = -1.65 * s;
    const length = min(156, 280 - r);
    for (let j = 0; j < n; j++) {
      const t = -1.65 * a + (T * j) / n;
      bar(
        x,
        y,
        x + length * cos(t),
        y + length * sin(t),
        6,
        j,
        y * (spin - s),
        x * (s - spin),
        spin,
      );
    }
    bar(x, y, x, y, 18, 1, -y * s, x * s);
  } else if (k === "flex_bar") {
    // Chain law gives the orientation and derivative of each short link.
    const reach = 278 - 65 * (m.active / c.count) ** 3;
    for (const side of [0, 1]) {
      let x = 0,
        y = 0,
        vx = 0,
        vy = 0;
      for (let j = 0; j < n; j++) {
        const phase = 2.4 * a - (2.7 * j) / n;
        const t = a + (T / 2) * side + c.bend * 0.7 * sin(phase);
        const omega = s * (1 + c.bend * 1.68 * cos(phase));
        const dx = (reach * cos(t)) / n,
          dy = (reach * sin(t)) / n;
        bar(
          x,
          y,
          x + dx,
          y + dy,
          7,
          side,
          vx + y * omega,
          vy - x * omega,
          omega,
        );
        x += dx;
        y += dy;
        vx -= omega * dy;
        vy += omega * dx;
      }
    }
  } else if (k === "anvil_rocker") {
    const t = 0.82 * sin(2 * a),
      spin = 1.64 * s * cos(2 * a);
    for (const side of [1, -1]) {
      const x = side * stroke * cos(t),
        y = side * stroke * sin(t);
      bar(0, 0, x * 0.5, y * 0.5, 7, 2, 0, 0, spin);
      bar(x * 0.5, y * 0.5, x, y, 10, 0, 0, 0, spin);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const t = a + (T * i) / 4;
      bar(0, 0, stroke * cos(t), stroke * sin(t), 10, i, 0, 0, s);
    }
  }
  return true;
}

export function dye(m: Machine, b: Marble, index: number) {
  if (b.tint !== index) {
    b.tint = index;
    m.shifts++;
    m.cue(b, index * 3);
  }
}
export function rimSector(m: Machine, t: number) {
  return floor((4 * ((t + 2 * T + m.a * 0.42) % T)) / T);
}
export function anvilHit(m: Machine, b: Marble) {
  const t = Math.atan2(b.y, b.x);
  if (
    m.kind === "anvil_rocker"
      ? abs(cos(t)) >= cos((m.c.gap * T) / 720)
      : rimSector(m, t) === b.tint
  )
    m.chamber?.split(b, -cos(t), -sin(t));
}

export function drawSifters(m: Machine, g: Pen, p: string[]) {
  if (m.chamber?.burstAt != null) return;
  const k = m.kind;
  if (k === "orbit_cross") {
    const { x, y } = m.bars[0];
    line(g, 0, 0, x, y, "#bd9c66", 10);
    disk(g, 0, 0, 22, "#1c253a");
    ring(g, 0, 0, 22, "#ffcf78", 4);
    disk(g, 0, 0, 8, "white");
  } else if (k === "flex_bar") {
    for (const b of m.bars) {
      disk(g, b.u, b.v, 9, "#15223b");
      ring(g, b.u, b.v, 9, "#ffcf78", 3);
    }
    disk(g, 0, 0, 18, p[0]);
  } else if (k === "anvil_rocker") {
    const d = (m.c.gap * T) / 720;
    for (const t of [0, T / 2]) {
      ring(g, 0, 0, 298, p[0], 9, t - d, t + d);
      text(g, 271 * cos(t), 0, "2×", p[0], 22);
    }
    disk(g, 0, 0, 18, p[0]);
  } else if (k === "chroma_shift") {
    for (let i = 0; i < 4; i++) {
      const t = (T * i) / 4 - m.a * 0.42;
      ring(g, 0, 0, 298, prism[i], 9, t + 0.01, t + T / 4 - 0.01);
    }
    disk(g, 0, 0, 25, "#17273e");
    ring(g, 0, 0, 25, "white", 3);
    text(g, 0, 0, "4×");
  }
}
