import type { Machine } from "./machines";
import { type Pen, PI, T, cos, sin, min, line, disk, ring } from "./system";

type Segment = (
  x: number,
  y: number,
  u: number,
  v: number,
  r: number,
  index?: number,
  vx?: number,
  vy?: number,
  spin?: number,
) => void;

// Translating capsules store linear velocity. Spinning capsules add omega
// cross the contact position, so compensate for any offset pivot.
export function drive(m: Machine, bar: Segment) {
  const { kind: k, a, c, chamber } = m;
  const { speed: s, arms: n, bend, stroke, gap } = c;
  const phase = 2 * a;
  const d = 250 - (stroke * (1 - cos(phase))) / 2;
  const rate = -stroke * s * sin(phase);
  const radial = (
    start: number,
    end: number,
    angle: number,
    r: number,
    i: number,
    omega: number,
  ) => {
    const x = cos(angle),
      y = sin(angle);
    bar(start * x, start * y, end * x, end * y, r, i, 0, 0, omega);
  };
  switch (k) {
    case "scoop": {
      const half = (gap * PI) / 360;
      const point = (i: number) => {
        const t = half + ((T - 2 * half) * i) / 20;
        const x = 108 + 116 * cos(t),
          y = 113 * sin(t);
        return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
      };
      for (let i = 0; i < 20; i++) {
        const [x, y] = point(i),
          [u, v] = point(i + 1);
        bar(x, y, u, v, 9, i < 10 ? 1 : 0, 0, 0, s);
      }
      bar(0, 0, 0, 0, 27, 2);
      break;
    }
    case "twin_gears": {
      for (const side of [-1, 1]) {
        const x = side * 106,
          omega = side * s,
          i = side + 1;
        bar(x, 0, x, 0, 88, i);
        for (let j = 0; j < n; j++) {
          const t = side * a + (T * j) / n + (side === 1 ? PI + PI / n : 0);
          const u = cos(t),
            v = sin(t);
          bar(
            x + 86 * u,
            86 * v,
            x + 108 * u,
            108 * v,
            10,
            i,
            0,
            -omega * x,
            omega,
          );
        }
      }
      break;
    }
    case "spiral_mill":
      if (!chamber?.released) {
        for (let i = 0; i < n; i++) {
          let x = 0,
            y = 0;
          for (let j = 1; j <= 12; j++) {
            const f = j / 12,
              t = a + (i * T) / n + (1.7 + 1.6 * bend) * f;
            const u = 244 * f * cos(t),
              v = 244 * f * sin(t);
            bar(x, y, u, v, 5, i, 0, 0, s);
            x = u;
            y = v;
          }
        }
      }
      break;
    case "eccentric": {
      if (!chamber?.released) {
        const x = stroke * 0.52 * cos(a),
          y = stroke * 0.52 * sin(a);
        bar(x, y, x, y, 151, 1, -s * y, s * x);
      }
      break;
    }
    case "screw_lift":
      for (const side of [-1, 1]) bar(97 * side, -123, 97 * side, 133, 9, 0);
      for (let j = 0; j < n; j++) {
        const y = 210 - 420 * ((j / n + a / T) % 1);
        const half = 75 * min(1, (210 - Math.abs(y)) / 42);
        bar(
          -half,
          y + half * bend * 0.38,
          half,
          y - half * bend * 0.38,
          9,
          j + 1,
          0,
          (-420 * s) / T,
        );
      }
      break;
    case "split_rotor": {
      const r = 45 + stroke * 0.55;
      for (let j = 0; j < n; j++) {
        radial(0, r, a + (j * T) / n, 11, j, s);
        radial(r + 48, 258, -a + (j * T) / n, 12, j + 1, -s);
      }
      break;
    }
    case "pendulum_bank":
      for (let j = 0; j < n; j++) {
        const f = j / (n - 1),
          len = 172 + stroke * f,
          freq = Math.sqrt(240 / len);
        const theta = 0.51 * sin(freq * a),
          v = len * 0.51 * freq * s * cos(freq * a);
        const x = (f - 0.5) * 284 + len * sin(theta),
          y = -205 + len * cos(theta);
        bar(x, y, x, y, min(23, 126 / n), j, v * cos(theta), -v * sin(theta));
      }
      break;
    case "bowl_press":
      bar(-102, 24 - d, 102, 24 - d, 19, 2, 0, -rate);
      for (let j = 0; j < 12; j++) {
        const t = (j * PI) / 12,
          h = t + PI / 12;
        bar(
          159 * cos(t),
          40 + 132 * sin(t),
          159 * cos(h),
          40 + 132 * sin(h),
          12,
          0,
        );
      }
      break;
    case "wedge_press":
      for (let j = 0; j < n; j++) {
        const t = (j * T) / n - PI / 2,
          x = cos(t),
          y = sin(t);
        for (const side of [-1, 1]) {
          const w = side * min(96, 370 / n);
          bar(
            x * d,
            y * d,
            x * (d + 87) - y * w,
            y * (d + 87) + x * w,
            14,
            j,
            x * rate,
            y * rate,
          );
        }
      }
      break;
    case "wave_press": {
      const t = ((gap - 90) * PI) / 120,
        x = cos(t),
        y = sin(t);
      for (const side of [-1, 1]) {
        let u = 0,
          v = 0;
        for (let j = 0; j <= n * 4; j++) {
          const p = 300 * (j / (4 * n) - 0.5),
            q = side * (d + 12 * bend * sin((j * PI) / 2));
          const h = x * p - y * q,
            l = y * p + x * q;
          if (j)
            bar(u, v, h, l, 9, side + 1, -y * rate * side, x * rate * side);
          u = h;
          v = l;
        }
      }
      break;
    }
    case "stack_press":
      for (let i = 0; i <= n + 1; i++) {
        const f = (2 * i) / (n + 1) - 1,
          w = Math.abs(f) === 1 ? 133 : 73;
        bar(-w, f * d, w, f * d, Math.abs(f) === 1 ? 14 : 6, i, 0, f * rate);
      }
      break;
    case "sieve_press": {
      bar(-123, -d, 123, -d, 15, 0, 0, -rate);
      bar(-66, 290 - d, 66, 290 - d, 13, 2, 0, -rate);
      for (const side of [-1, 1]) bar(188 * side, -242, 188 * side, 252, 7, 1);
      const step = 376 / n;
      for (let i = 0; i < n; i++) {
        const x = -188 + (i + 0.5) * step;
        bar(x - 0.21 * step, 0, x + 0.21 * step, 0, 7, 1);
      }
      break;
    }
    case "crank_slice": {
      const y = stroke * 0.33 * cos(phase);
      bar(-179, -86 * bend, 179, 107 * bend, 13, 1);
      bar(16, y - 120, 16, y + 120, 15, 0, 0, -stroke * 0.66 * s * sin(phase));
      break;
    }
    case "pulse_die":
      m.wall = 207 - stroke * 0.32 * (1 - cos(phase));
      break;
    default:
      return false;
  }
  return true;
}

export function fixtures(m: Machine, g: Pen, p: string[]) {
  const { kind: k, bars, a, c } = m;
  const steel = "#52647d";
  if (k === "pendulum_bank") {
    line(g, -152, -205, 152, -205, steel, 9);
    for (const b of bars)
      line(
        g,
        284 * (b.index / (c.arms - 1) - 0.5),
        -205,
        b.x,
        b.y,
        p[b.index % p.length],
        2,
      );
  } else if (k === "crank_slice") {
    disk(g, 0, -174, 43, steel);
    line(
      g,
      36 * sin(2 * a),
      -174 + 36 * cos(2 * a),
      16,
      bars[1].y,
      "#cbdef8",
      7,
    );
  } else if (k === "eccentric" && bars.length) {
    line(g, 0, 0, bars[0].x, bars[0].y, p[0], 8);
  } else if (k === "sieve_press" || k === "bowl_press" || k === "stack_press") {
    line(g, 0, -300, 0, bars[0].y, steel, 20);
    if (k !== "bowl_press")
      line(
        g,
        0,
        300,
        0,
        bars[k === "sieve_press" ? 1 : bars.length - 1].y,
        steel,
        20,
      );
  } else if (k === "pulse_die") {
    g.beginPath();
    for (let i = 0; i <= 6; i++)
      g.lineTo(267 * cos((i * T) / 6), 267 * sin((i * T) / 6));
    g.moveTo(m.wall, 0);
    g.arc(0, 0, m.wall, 0, T);
    g.fillStyle = "#304359";
    g.fill("evenodd");
    ring(g, 0, 0, m.wall, p[1], 4);
  }
}
