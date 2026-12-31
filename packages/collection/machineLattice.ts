import type { Machine } from "./machines";
import type { Emit } from "./workshop";
import {
  T,
  PI,
  sin,
  cos,
  min,
  max,
  sqrt,
  dt,
  hypot,
  atan2,
  type Pen,
  type Marble,
  ring,
  line,
  disk,
  hue,
} from "./system";
const gold = "#ffca56",
  pink = "#ffa1cf";
type Point = [number, number];
const polar = (r: number, q: number): Point => [r * cos(q), r * sin(q)];
function cube(a: number) {
  // Rotate two orthogonal planes in four dimensions before perspective division.
  return Array.from({ length: 16 }, (_, i): Point => {
    const x = i & 1 ? 1 : -1,
      y = i & 2 ? 1 : -1,
      z = i & 4 ? 1 : -1,
      w = i & 8 ? 1 : -1;
    const p = a * 0.24,
      q = a * 0.33;
    const f =
      105 /
      (1 + 0.21 * (x * sin(p) + w * cos(p)) + 0.14 * (y * sin(q) + z * cos(q)));
    return [f * (x * cos(p) - w * sin(p)), f * (y * cos(q) - z * sin(q))];
  });
}
export function lattice(m: Machine, bar: Emit, shade: string) {
  const { a, c } = m,
    { speed: s, rotor_pins: k, arms: n, gate_count: g } = c,
    d = c.pin_distance || 155;
  const beam = (p: Point, h: Point, spin = s, col = shade, r = 5) =>
    bar(...p, ...h, r, col, "laser", 0, 0, spin);
  const pin = (p: Point, r: number, omega = 0) =>
    bar(...p, ...p, r, gold, "pin", -omega * p[1], omega * p[0]);
  if (k === "Vibrating pivot") {
    const h = T * (g + 4),
      y = 5 * sin(m.t * h),
      v = 5 * h * cos(m.t * h);
    for (let i = 0; i < n; i++) {
      const q = a + (i * T) / n;
      bar(0, y, d * cos(q), y + d * sin(q), 5, shade, "laser", y * s, v, s);
    }
  } else if (k === "Granite rollers") {
    for (const j of [-1, 1]) {
      const [x, y] = polar(d * j, -a * 0.3),
        spin = j * s;
      bar(
        x,
        y,
        x,
        y,
        25,
        shade,
        "gear",
        (0.3 * s + spin) * y,
        -(0.3 * s + spin) * x,
        spin,
      );
    }
  } else if (k === "Shredder belt") {
    bar(-185, 61, 80, 97, 7, shade, "feed");
    bar(136, 46, 136, 46, 26, gold, "gear", 46 * s, -136 * s, s);
    for (let i = 0; i < n; i++) {
      const q = a + (i * T) / n;
      bar(
        136 + cos(q) * 22,
        46 + sin(q) * 22,
        136 + cos(q) * 39,
        46 + sin(q) * 39,
        5,
        pink,
        "rail",
        46 * s,
        -136 * s,
        s,
      );
    }
  } else if (k === "Cross shears") {
    for (const j of [-1, 1]) {
      const q = 0.48 * a + j * (0.49 + 0.39 * sin(1.42 * a));
      beam(
        polar(-d, q),
        polar(d, q),
        s * (0.48 + j * 0.39 * 1.42 * cos(1.42 * a)),
        j > 0 ? gold : pink,
        8,
      );
    }
  } else if (
    k === "Star chords" ||
    k === "Quasicrystal" ||
    k === "Fractal pegs"
  ) {
    const star = k === "Star chords",
      fractal = k === "Fractal pegs";
    for (const j of star ? [-1, 1] : [1]) {
      for (let i = 0; i < n; i++) {
        const q = a * j + (i * T) / n + (j < 0 ? PI / n : 0),
          span = star ? 1.05 : fractal ? 0.99 : 0.58;
        beam(
          polar(d, q - span),
          polar(d, q + span),
          j * s,
          j < 0 ? pink : shade,
        );
        if (!star && !fractal)
          beam(polar(d, q + span), polar(d * 0.62, q + span - 1.13), s);
        const u = q + PI / n;
        pin(polar(d * 1.31, u), 6, j * s);
        if (fractal)
          for (const side of [-1, 1])
            pin(polar(d * 1.04, u + side * 0.25), 6, j * s);
      }
    }
  } else if (
    k === "Twist ribbon" ||
    k === "Golden vanes" ||
    k === "Constant width"
  ) {
    const width = k === "Constant width",
      twist = k === "Twist ribbon";
    for (let j = 0; j < (twist ? 2 : width ? 3 : n); j++) {
      const q = a + (j * T) / (twist ? 2 : width ? 3 : n);
      function point(f: number): Point {
        if (width) {
          const [x, y] = polar(d, q),
            [u, v] = polar(d * sqrt(3), q + PI + (f - 0.5) * 0.93);
          return [x + u, y + v];
        }
        if (twist) {
          const b = 0.32 + f * (PI - 0.64),
            x = d * sin(b),
            y = d * 0.57 * sin(2 * b);
          return [x * cos(q) - y * sin(q), x * sin(q) + y * cos(q)];
        }
        return polar(d * Math.pow(10, f - 1), q + f * 4.9);
      }
      let p = point(0);
      for (let i = 1; i <= 12; i++) {
        const u = point(i / 12);
        beam(p, u, s, twist && j ? pink : shade, 4);
        p = u;
      }
      if (width) pin(polar(d, q), 7, s);
    }
    if (width)
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          bar(x * d, y * d, x * d * 0.59, y * d, 4, gold);
          bar(x * d, y * d, x * d, y * d * 0.59, 4, gold);
        }
  } else if (k === "Hypercube") {
    const pts = cube(a),
      next = cube(a + dt * s);
    for (let i = 0; i < 16; i += 2) {
      const [x, y] = pts[i],
        [u, v] = pts[i + 1];
      bar(
        x,
        y,
        u,
        v,
        5,
        shade,
        "laser",
        (next[i][0] - x) / dt,
        (next[i][1] - y) / dt,
      );
    }
  } else {
    if (k === "Stepping walls" || k === "Citadel") {
      for (let i = 0; i < g; i++) {
        const q = (T * i) / g,
          r = 295 - 76 * min(1, max(0, m.progress * (g + 1) - i)),
          w = 295 * sin(PI / g);
        bar(
          ...(polar(r, q).map((v, j) => v + polar(-w, q + PI / 2)[j]) as Point),
          ...(polar(r, q).map((v, j) => v + polar(w, q + PI / 2)[j]) as Point),
          6,
          pink,
          "rail",
        );
      }
      if (k === "Citadel")
        beam(polar(-284, -a * 0.62), polar(284, -a * 0.62), -0.62 * s, pink, 3);
    }
    for (let i = 0; i < n; i++) {
      const q = a + (i * T) / n;
      beam(
        [0, 0],
        polar(d, q),
        s,
        k === "Mirror sectors" ? hue((i * 360) / n) : shade,
      );
    }
    pin([0, 0], 10);
  }
}
export function transfer(m: Machine, b: Marble, r: number) {
  const k = m.c.rotor_pins;
  if (k !== "Inverted rim" && k !== "Portal rim") return false;
  const d = hypot(b.x, b.y),
    limit = r - (b.size ?? m.c.radius);
  if (d < limit || b.x * b.vx + b.y * b.vy <= 0) return false;
  const f = (limit - 2) / d;
  b.x *= -f;
  b.y *= k === "Portal rim" ? -f : f;
  if (k === "Inverted rim") b.vy *= -1;
  b.trail = [];
  return true;
}
export function field(m: Machine, b: Marble) {
  const { c, a } = m,
    { rotor_pins: k, pull, gate_count: g } = c,
    { x, y, vx, vy } = b,
    r = hypot(x, y),
    f = dt * pull;
  if (k === "Hyperbolic rim") {
    const ratio = min(1, r / 305) ** 3;
    b.size = (m.chamber?.radius ?? c.radius) * (1 - 0.36 * ratio);
    b.vx -= f * 0.21 * ratio * vx;
    b.vy -= f * 0.21 * ratio * vy;
  } else if (k === "Standing waves") {
    const scale = (g * PI) / 610;
    const h = sin(scale * x) - sin(scale * y);
    b.vx -= f * 24 * h * cos(scale * x);
    b.vy += f * 24 * h * cos(scale * y);
  } else if (k === "Territories" || k === "Mirror sectors") {
    const n = k === "Territories" ? g : c.arms,
      phase = k === "Territories" ? a * 0.18 : a;
    const i = (Math.round(((atan2(y, x) - phase) * n) / T) + n * 1000) % n;
    b.tint = i / n;
    if (k === "Mirror sectors") {
      const q = phase + (i * T) / n,
        h = sin(q) * x - cos(q) * y;
      b.vx -= f * 0.17 * h * sin(q);
      b.vy += f * 0.17 * h * cos(q);
    }
  } else if (k === "Geodesics") {
    const w = (f * 0.09 * (x * vy - y * vx)) / 120000;
    b.vx -= w * vy;
    b.vy += w * vx;
  } else if (k === "Harmonics") {
    b.vx += f * 0.18 * (195 * sin(g * a) - x);
    b.vy += f * 0.18 * (195 * sin((g + 1) * a) - y);
  } else if (k === "Magnetic cage") {
    const q = atan2(y, x),
      i = Math.round(((q - 0.17 * a) * c.arms) / T),
      z = 0.17 * a + (T * i) / c.arms;
    b.vx += f * 0.095 * (222 * cos(z) - x);
    b.vy += f * 0.095 * (222 * sin(z) - y);
  } else if (k === "Gimbal") {
    const w = 0.07 * f * sin(0.6 * a);
    b.vx -= w * vy;
    b.vy += w * vx;
  } else if (k === "Twist ribbon") {
    b.vy += (b.tint ? 1 : -1) * f * 12;
  } else if (k === "Shear fluid" && hypot(vx, vy) > c.split_speed) {
    b.vx -= f * 0.045 * vx;
    b.vy -= f * 0.045 * vy;
  } else if (
    k === "Hex births" &&
    m.active < c.count &&
    m.t >= (b.ready ?? 0)
  ) {
    let near = 0;
    for (let i = 0; i < m.active; i++) {
      const o = m.balls[i];
      if (o !== b && (x - o.x) ** 2 + (y - o.y) ** 2 < 70 ** 2) near++;
    }
    if (near === 3 && r > 1) m.chamber?.split(b, x / r, y / r);
  }
}
export function drawField(m: Machine, g: Pen) {
  const { c, a } = m,
    { rotor_pins: k, gate_count: n } = c;
  const curve = (fn: (u: number) => Point, color: string, w = 2) => {
    g.beginPath();
    for (let i = 0; i <= 140; i++) {
      const p = fn((i * T) / 140);
      if (i) g.lineTo(...p);
      else g.moveTo(...p);
    }
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
  };
  g.save();
  g.beginPath();
  g.arc(0, 0, 305, 0, T);
  g.clip();
  if (m.rotorField) m.rotorField.paint(g);
  else if (k === "Granite rollers") {
    line(
      g,
      ...polar(-c.pin_distance, -a * 0.3),
      ...polar(c.pin_distance, -a * 0.3),
      "#b9ddff55",
      7,
    );
  } else if (k === "Hypercube") {
    const p = cube(a);
    for (let i = 0; i < 16; i++)
      for (const j of [2, 4, 8])
        if (!(i & j)) line(g, ...p[i], ...p[i + j], "#e497cb77", 2);
  } else if (k === "Hyperbolic rim" || k === "Geodesics") {
    for (let j = 0; j < n; j++)
      for (const r of [160, 308]) {
        ring(g, ...polar(hypot(305, r), (j * T) / n), r, "#8bc7ff5c", 2);
      }
  } else if (k === "Territories" || k === "Mirror sectors") {
    const count = k === "Territories" ? n : c.arms;
    for (let i = 0; i < count; i++) {
      const q = (k === "Territories" ? a * 0.18 : a) + (T * i) / count;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 305, q - PI / count, q + PI / count);
      g.closePath();
      g.fillStyle = "hsla(" + (i * 360) / count + ",88%,58%,.14)";
      g.fill();
      line(g, 0, 0, ...polar(305, q - PI / count), "#efffff80", 2);
      if (k === "Territories")
        disk(g, ...polar(166, q), 8, hue((360 * i) / count));
    }
  } else if (k === "Hex births") {
    for (let i = -6; i <= 6; i++)
      for (let j = -7; j <= 7; j++) {
        const x = i * 53,
          y = (j + 0.5 * (i & 1)) * 46;
        if (hypot(x, y) > 330) continue;
        let occupied = false;
        for (let z = 0; z < m.active; z++)
          if (hypot(m.balls[z].x - x, m.balls[z].y - y) < 34) {
            occupied = true;
            break;
          }
        g.beginPath();
        for (let h = 0; h < 6; h++)
          g.lineTo(x + 26 * cos((T * h) / 6), y + 26 * sin((T * h) / 6));
        g.closePath();
        g.strokeStyle = occupied ? "#83ffb2aa" : "#83ffb21f";
        g.lineWidth = 2;
        g.stroke();
        if (occupied) {
          g.fillStyle = "#80ff9b39";
          g.fill();
        }
      }
  } else if (k === "Standing waves") {
    for (let j = -n; j <= n; j++)
      for (const side of [-1, 1]) {
        const y = ((2 * j + (side === 1 ? 0 : 1)) * 610) / n;
        line(g, -305, y - 305 * side, 305, y + 305 * side, "#68e7fc45", 8);
      }
  } else if (k === "Harmonics") {
    curve((q) => [195 * sin(n * q), 195 * sin((n + 1) * q)], "#ffca5688");
    disk(g, 195 * sin(n * a), 195 * sin((n + 1) * a), 8, gold);
  } else if (k === "Inverted rim" || k === "Twist ribbon")
    curve((q) => [237 * sin(q), 86 * sin(2 * q)], "#ffa1cf55");
  else if (k === "Magnetic cage") {
    for (let j = 0; j < c.arms; j++) {
      const q = 0.17 * a + (j * T) / c.arms;
      const [x, y] = polar(222, q);
      for (let i = 0; i < 6; i++) {
        const p = (h: number): Point => [
          x + 102 * cos(q + (h * T) / 6),
          y + 102 * sin(q + (h * T) / 6),
        ];
        line(g, ...p(i), ...p(i + 1), "#ffca565e", 2);
      }
      disk(g, x, y, 5, gold);
    }
  } else if (k === "Gimbal" || k === "Portal rim") {
    for (let j = 0; j < n; j++) {
      const u = a * 0.12 + (j * PI) / n;
      curve(
        (q) => [
          288 * cos(q) * cos(u) - 124 * sin(q) * sin(u),
          288 * cos(q) * sin(u) + 124 * sin(q) * cos(u),
        ],
        "#80ddfd42",
      );
    }
  } else if (k === "Tunneling") {
    for (let j = -5; j <= 5; j++) {
      line(g, -305, 54 * j, 305, 54 * j, "#b377ff44", 8);
      line(g, 54 * j, -305, 54 * j, 305, "#b377ff44", 8);
    }
  } else if (k === "Shear fluid")
    for (let j = 1; j < 7; j++)
      curve(
        (q) => polar(j * (45 + 4 * cos(n * q + a * 0.33)), q),
        "#ffaa675c",
        5,
      );
  g.restore();
}
