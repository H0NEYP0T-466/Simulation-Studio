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
  type Marble,
  dt,
} from "./system";

export const carousels = new Set([
  "flip_capsule",
  "air_curtain",
  "twin_satellites",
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
  if (k === "flip_capsule") return true;
  if (k === "twin_satellites") {
    for (const side of [0, PI]) {
      const t = a + side,
        x = stroke * cos(t),
        y = stroke * sin(t),
        spin = -1.5 * s;
      const reach = min(115, 289 - stroke);
      for (let i = 0; i < n; i++) {
        const u = side - 1.5 * a + (T * i) / n;
        bar(
          x,
          y,
          x + reach * cos(u),
          y + reach * sin(u),
          6,
          side ? 1 : 0,
          y * (spin - s),
          x * (s - spin),
          spin,
        );
      }
      bar(x, y, x, y, 19, side ? 1 : 0, -s * y, s * x);
    }
    bar(0, 0, 0, 0, 32, 2);
  } else if (k === "air_curtain") {
    const { angle, omega } = curtain(a, s);
    for (const side of [0, PI]) {
      const t = angle + side,
        r = c.gap / 2,
        x = r * cos(t),
        y = r * sin(t);
      const u = t + (side ? 1 : -1) * 0.32,
        reach = stroke * 0.74;
      bar(x, y, x + reach * cos(u), y + reach * sin(u), 8, 1, 0, 0, omega);
    }
    for (let j = 0; j < 8; j++) {
      const t = (T * j) / 8 - a * 0.42;
      arc(t, t, 282, 300, 2, -s * 0.42);
    }
  } else if (k === "bumper_capsule") {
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

export const isCapsule = (k: string) =>
  k === "bumper_capsule" || k === "flip_capsule";
export const direction = (a: number) => (Math.cos(a * 2.2) >= 0 ? 1 : -1);
function curtain(a: number, s: number) {
  return { angle: 0.48 * sin(a), omega: 0.48 * s * cos(a) };
}
export function stream(m: Machine, b: Marble, x: number, y: number) {
  const { a, c } = m;
  const old = curtain(a - dt * c.speed, c.speed).angle;
  const { angle } = curtain(a, c.speed);
  const along = b.x * cos(angle) + b.y * sin(angle);
  const across = b.y * cos(angle) - b.x * sin(angle);
  if (Math.abs(along) > c.gap / 2 || Math.abs(across) > 145) return;
  b.vx += 1700 * dt * sin(angle);
  b.vy -= 1700 * dt * cos(angle);
  const from = y * cos(old) - x * sin(old);
  const entering =
    Math.abs(x * cos(old) + y * sin(old)) > c.gap / 2 || Math.abs(from) > 145;
  if (entering || from < 0 !== across < 0)
    m.chamber?.split(b, sin(angle), -cos(angle));
}
export function drawCarousel(m: Machine, g: Pen, p: string[]) {
  const { kind: k, a, c } = m;
  if (!carousels.has(k) || m.chamber?.burstAt != null) return;
  if (k === "twin_satellites") {
    for (const sign of [-1, 1])
      line(
        g,
        0,
        0,
        sign * c.stroke * cos(a),
        sign * c.stroke * sin(a),
        "#a7cce877",
        7,
      );
    ring(g, 0, 0, 43, p[2], 4);
  }
  if (k === "air_curtain") {
    const { angle } = curtain(a, c.speed);
    g.save();
    g.rotate(angle);
    line(g, 0, -143, 0, 143, "#58e5ff39", c.gap);
    line(g, -c.gap / 2, 0, c.gap / 2, 0, p[0], 4);
    for (let j = 0; j < 12; j++) {
      const y = 138 - ((a * 128 + j * 23) % 276);
      const x = sin(7 * j) * c.gap * 0.28;
      line(g, x, y, x, y - 15, "#adf4ff94", 3);
    }
    g.restore();
  }
  if (k === "flip_capsule") {
    for (const sign of [-1, 1]) {
      const angle = (sign * PI) / 2,
        h = (c.gap * T) / 720;
      ring(
        g,
        0,
        sign * 82,
        258,
        sign > 0 ? "#ff966b" : "#52efff",
        11,
        angle - h,
        angle + h,
      );
      for (let j = -3; j <= 3; j++) {
        const x = sign * 287,
          dy = direction(a) * 10,
          y = 54 * j,
          col = dy > 0 ? "#ff966b" : "#52efff";
        line(g, x - 10, y, x, y + dy, col, 4);
        line(g, x + 10, y, x, y + dy, col, 4);
      }
    }
  }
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
