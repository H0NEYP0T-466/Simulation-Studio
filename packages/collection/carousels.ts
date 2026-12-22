import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  T,
  PI,
  sin,
  cos,
  min,
  max,
  hypot,
  ring,
  disk,
  text,
  line,
  type Pen,
} from "./system";

export const carousels = new Set([
  "crown_rotors",
  "bumper_capsule",
  "spring_jaws",
  "wave_rollers",
  "blade_bloom",
  "snail_sluice",
]);
export const loadAt = (a: number) => (1 + sin(a * 1.4)) / 2;

// A capsule is the radius-258 offset of a short vertical segment.
export function capsuleOffset(y: number) {
  return y - max(-82, min(82, y));
}

export function carousel(m: Machine, bar: Segment) {
  const { kind: k, c, a } = m;
  if (!carousels.has(k)) return false;
  if (m.chamber?.burstAt != null) return true;
  const { speed: s, arms: n, stroke } = c;
  const point = (t: number, r: number, size: number, i: number) => {
    const x = r * cos(t),
      y = r * sin(t);
    bar(x, y, x, y, size, i, -s * y, s * x);
  };
  const arc = (
    t: number,
    u: number,
    r: number,
    d: number,
    i: number,
    spin = s,
  ) => {
    bar(r * cos(t), r * sin(t), d * cos(u), d * sin(u), 5, i, 0, 0, spin);
  };
  if (k === "bumper_capsule") {
    point(0, 0, 30, n);
    for (let j = 0; j < n; j++) point(a + (T * j) / n, stroke, 29, j);
  } else if (k === "crown_rotors") {
    bar(0, 0, 0, 0, 87, 0);
    for (let i = 0; i < 16; i++) {
      const t = a + (T * i) / 16;
      arc(t, t, 84, 99, 0);
    }
    for (let j = 0; j < n; j++) {
      const t = (T * j) / n,
        x = stroke * cos(t),
        y = stroke * sin(t),
        omega = -1.5 * s;
      for (let i = 0; i < 3; i++) {
        const u = -1.5 * a + (T * i) / 3 + t;
        bar(
          x,
          y,
          x + 60 * cos(u),
          y + 60 * sin(u),
          6,
          j + 1,
          omega * y,
          -omega * x,
          omega,
        );
      }
    }
  } else if (k === "blade_bloom") {
    for (let j = 0; j < n; j++) {
      const t = a + (T * j) / n;
      for (let i = 0; i < 12; i++) {
        const b = i / 12,
          d = (i + 1) / 12;
        arc(t + c.bend * b, t + c.bend * d, 245 * b, 245 * d, j);
      }
    }
  } else if (k === "wave_rollers") {
    const fill = m.active / c.count;
    const radius = (t: number) =>
      60 + max(0, 1 - fill ** 3) * (92 + 44 * cos(t * n));
    bar(0, 0, 0, 0, 52, 0);
    for (let i = 0; i < 36; i++) {
      const t = (T * i) / 36,
        u = (T * (i + 1)) / 36;
      arc(t + a, u + a, radius(t), radius(u), 0);
    }
    for (let i = 0; i < n; i++) point(a + (T * i) / n, stroke + 29, 30, i + 1);
  } else {
    // Both gates have outer contact pads. Their inner geometry differs.
    for (let j = 0; j < 8; j++) {
      const t = (T * j) / 8 - a * 0.42;
      arc(t, t, 282, 300, 2, -s * 0.42);
    }
    for (const side of [0, PI]) {
      if (k === "spring_jaws") {
        const load = loadAt(a),
          r = stroke - 36 * load;
        const speed = -25.2 * s * cos(1.4 * a);
        for (let i = -3; i < 3; i++) {
          const t = a + side + (i * c.gap * T) / 2160,
            u = t + (c.gap * T) / 2160;
          const mid = (t + u) / 2;
          bar(
            r * cos(t),
            r * sin(t),
            r * cos(u),
            r * sin(u),
            6,
            0,
            speed * cos(mid),
            speed * sin(mid),
            s,
          );
        }
      } else {
        for (let j = 0; j < 10; j++) {
          const t = side + a + (c.bend * 2 * j) / 10;
          arc(
            t,
            t + c.bend * 0.2,
            36 + ((stroke - 36) * j) / 10,
            36 + ((stroke - 36) * (j + 1)) / 10,
            1,
          );
        }
        const t = side + a + 2 * c.bend,
          x = stroke * cos(t),
          y = stroke * sin(t);
        const u = t + PI + 0.94 * sin(2 * a),
          relative = 1.88 * s * cos(2 * a);
        bar(
          x,
          y,
          x + 82 * cos(u),
          y + 82 * sin(u),
          6,
          0,
          relative * y,
          -relative * x,
          s + relative,
        );
      }
    }
  }
  return true;
}

export function drawCarousel(m: Machine, g: Pen, p: string[]) {
  const { kind: k, a, c } = m;
  if (!carousels.has(k) || m.chamber?.burstAt != null) return;
  if (k === "bumper_capsule") {
    for (const b of m.bars) {
      const age = m.w.tick - (m.hits.get(b.index) ?? -100);
      if (age < 48)
        ring(g, b.x, b.y, 33 + age * 0.54, p[b.index % p.length], 3);
      disk(g, b.x, b.y, 26, "#151729");
      text(g, b.x, b.y, "2×", "white", 22);
    }
  }
  if (k === "crown_rotors") {
    disk(g, 0, 0, 88, "#d5982c");
    disk(g, 0, 0, 34, "#171828");
    ring(g, 0, 0, 34, "#ffe69e");
    disk(g, 0, 0, 9, "white");
    for (let j = 0; j < c.arms; j++)
      ring(
        g,
        c.stroke * cos((T * j) / c.arms),
        c.stroke * sin((T * j) / c.arms),
        16,
        p[j % p.length],
      );
  }
  if (k === "wave_rollers") {
    for (const b of m.bars)
      if (b.index > 0) {
        disk(g, b.x, b.y, 28, "#e3ac38");
        disk(g, b.x, b.y, 8, "#181821");
      }
  }
  if (k === "blade_bloom") {
    disk(g, 0, 0, 17, p[0]);
    disk(g, 0, 0, 9, "#101320");
  }
  if (k === "spring_jaws") {
    const r = c.stroke - 36 * loadAt(a);
    g.save();
    g.rotate(a);
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, side * 20);
      for (let j = 1; j <= 10; j++)
        g.lineTo(j % 2 ? 9 : -9, side * (20 + ((r - 20) * j) / 10));
      g.strokeStyle = p[1];
      g.lineWidth = 4;
      g.stroke();
    }
    g.restore();
  }
  if (k === "spring_jaws" || k === "snail_sluice") {
    disk(g, 0, 0, 24, "#12182b");
    ring(g, 0, 0, 24, p[1], 3);
    text(g, 0, 0, "2×");
  }
}
export const capsuleGap = (x: number, y: number) =>
  258 - hypot(x, capsuleOffset(y));
