import { extra, drawExtra } from "./extra";
import { feed, drawFeed } from "./feed";
import { linkage, drawLinkage } from "./linkages";
import type { Machine } from "./machines";
import { type Pen, PI, T, cos, sin, min, line, disk, ring } from "./system";

export type Segment = (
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
    case "rim_bells":
      for (let j = 0; j < n * 2; j++) {
        const t = (j * PI) / n,
          x = 278 * cos(t),
          y = 278 * sin(t);
        bar(x, y, x, y, 14, j + 1);
      }
      radial(-stroke, stroke, a, 7, 0, s);
      break;
    case "prism_striker": {
      const sides = Math.max(n, 3);
      bar(0, 0, 0, 0, stroke * cos(PI / sides), 0);
      for (let j = 0; j < sides; j++) {
        const t = a + (j * T) / sides,
          l = t + T / sides;
        bar(
          stroke * cos(t),
          stroke * sin(t),
          stroke * cos(l),
          stroke * sin(l),
          6,
          1,
          0,
          0,
          s,
        );
      }
      break;
    }
    case "tip_wheel":
    case "flywheel":
    case "pocket_wheel":
    case "turbine": {
      if (chamber?.burstAt != null) break;
      if (k === "flywheel") bar(0, 0, 0, 0, stroke, 0);
      for (let j = 0; j < n; j++) {
        const t = a + (j * T) / n,
          x = stroke * cos(t),
          y = stroke * sin(t),
          i = (j % 2) + 1;
        if (k === "turbine") {
          const h = t + min(PI / n, bend * 0.25);
          bar(0, 0, x, y, 6, i, 0, 0, s);
          bar(0, 0, stroke * cos(h), stroke * sin(h), 6, i, 0, 0, s);
          bar(x, y, stroke * cos(h), stroke * sin(h), 6, i, 0, 0, s);
        } else {
          if (k !== "flywheel") radial(0, stroke, t, 6, i, s);
          const head =
            k === "flywheel" ? 19 : k === "tip_wheel" ? bend * 18 : 0;
          if (head > 3) bar(x, y, x, y, head, i, -y * s, x * s);
        }
      }
      break;
    }
    case "cup_press":
      for (const side of [-1, 1]) {
        // Keep the curved backs apart even at the longest stroke.
        const travel = min(stroke, 270 - bend * 72);
        const center = side * (283 - (travel * (1 - cos(phase))) / 2);
        for (let j = 0; j < 10; j++) {
          const t = -PI / 2 + (j * PI) / 10,
            h = t + PI / 10;
          bar(
            center - side * bend * 72 * cos(t),
            91 * sin(t),
            center - side * bend * 72 * cos(h),
            91 * sin(h),
            9,
            side + 1,
            (side * rate * travel) / stroke,
            0,
          );
        }
      }
      break;
    case "coil_press":
    case "toggle_press": {
      const long = k === "toggle_press";
      const w = long ? 149 + 40 * bend : 114;
      const r =
        (long ? 180 : 205) -
        min(stroke, long ? 194 : 208) * (1 - cos(phase)) * 0.42;
      for (const side of [-1, 1])
        bar(
          side * r,
          -w,
          side * r,
          w,
          long ? 14 : 24,
          side + 1,
          (side * 0.84 * rate * min(stroke, long ? 194 : 208)) / stroke,
        );
      break;
    }
    case "through_press": {
      // Stroke controls travel on each side of the central shelf.
      const y = -30 - stroke * 0.8 * cos(phase);
      bar(-131, y, 131, y, 26, 0, 0, 1.6 * stroke * s * sin(phase));
      bar(-160, -30, 160, -30, 9, 1);
      break;
    }
    case "vent_press":
      for (const side of [-1, 1]) {
        bar(-118, side * d, 118, side * d, 12, side + 1, 0, side * rate);
        for (const h of [-1, 1])
          bar(side * 134, h * gap, side * 134, h * 161, 6, 1);
      }
      break;
    case "funnel_press": {
      const y = 70 - d;
      for (const side of [-1, 1]) {
        bar(side * 161, -153, side * gap * 0.5, 137, 8, 1);
        bar(0, y, side * 68, y - 128, 13, 2, 0, -rate);
      }
      break;
    }
    case "comb_press": {
      const y = 142 - d;
      bar(-148, y, 148, y, 11, 0, 0, -rate);
      bar(-148, 179, 148, 179, 10, 1);
      for (let j = 0; j < n; j++) {
        const x = -139 + ((j + 0.5) * 278) / n;
        bar(x, y, x, y + 17, 6, 0, 0, -rate);
        bar(x, 179, x, 161, 6, 1);
      }
      break;
    }
    case "pulse_ring":
      m.wall = 302 - stroke * 0.32 * (1 - cos(phase));
      break;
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
    case "square_spiral":
    case "spiral_mill":
      if (m.rounded) m.bin = { width: m.edge, height: m.edge };
      if (!chamber?.released) {
        for (let i = 0; i < n; i++) {
          let x = 0,
            y = 0;
          for (let j = 1; j <= 12; j++) {
            const f = j / 12,
              t = a + (i * T) / n + (1.7 + 1.6 * bend) * f;
            const u = min(262, stroke + 69) * f * cos(t),
              v = min(262, stroke + 69) * f * sin(t);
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
      return linkage(m, bar) || feed(m, bar) || extra(m, bar);
  }
  return true;
}

export function fixtures(m: Machine, g: Pen, p: string[]) {
  const { kind: k, bars, a, c } = m;
  const steel = "#52647d";
  drawLinkage(m, g, p);
  drawFeed(m, g, p);
  drawExtra(m, g, p);
  if (k === "pulse_ring" && m.chamber?.burstAt == null) {
    for (let i = 0; i < 3; i++)
      ring(
        g,
        0,
        0,
        m.wall + ((305 - m.wall) * i) / 3,
        p[0] + (i === 0 ? "ff" : "66"),
        i === 0 ? 4 : 2,
      );
  }
  if (k === "prism_striker") {
    g.beginPath();
    for (const b of bars.slice(1)) g.lineTo(b.x, b.y);
    g.closePath();
    g.fillStyle =
      m.chamber && m.t - m.chamber.lastHit < 0.085 ? "#eefaff" : "#37557f88";
    g.fill();
  }
  if (k === "pocket_wheel" && bars.length) {
    for (let j = 0; j < bars.length; j++) {
      const b = bars[j],
        next = bars[(j + 1) % bars.length];
      line(g, b.u, b.v, next.u, next.v, p[2] + "66", 2);
    }
  }
  if (
    k === "comb_press" ||
    k === "vent_press" ||
    k === "through_press" ||
    k === "funnel_press"
  ) {
    if (k === "vent_press") {
      for (const f of [-1, 1])
        line(g, 0, f * 315, 0, bars[+(f === 1) * 3].y, steel, 19);
    } else if (k === "comb_press") {
      for (const f of [-1, 1])
        line(g, f * 78, -385, f * 78, bars[0].y, steel, 20);
    } else
      line(
        g,
        0,
        -339,
        0,
        k === "funnel_press" ? bars[1].y : bars[0].y,
        steel,
        20,
      );
  }
  if (k === "cup_press" || k === "toggle_press" || k === "coil_press") {
    for (const f of [-1, 1]) {
      const x =
        k === "cup_press" ? bars[f === -1 ? 5 : 15].x : bars[+(f === 1)].x;
      if (k === "toggle_press" && c.bend < 0.5) {
        ring(g, 0, 0, 34, p[1], 2);
        line(g, 0, 0, x, 0, steel, 5);
      } else if (k === "toggle_press" && c.bend > 1.15) {
        for (const side of [-1, 1])
          line(g, f * 261, side * 229, x, side * 144, steel, 6);
      } else if (k === "toggle_press") {
        disk(g, f * 267, 0, 41, steel);
        const t = 2 * a + (f === -1 ? PI : 0);
        line(g, f * 267 + 29 * cos(t), 29 * sin(t), x, 0, p[1], 7);
      } else line(g, f * 316, 0, x, 0, steel, 13);
    }
    if (k === "coil_press") {
      for (let j = -3; j <= 3; j++) {
        g.beginPath();
        g.moveTo(bars[0].x, j * 21);
        g.quadraticCurveTo(0, j * 12, bars[1].x, j * 21);
        g.strokeStyle = p[0] + "77";
        g.lineWidth = 2;
        g.stroke();
      }
    }
  }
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
