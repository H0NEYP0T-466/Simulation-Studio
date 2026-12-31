import type { Machine } from "./machines";
import {
  PI,
  T,
  dt,
  cos,
  sin,
  hypot,
  atan2,
  min,
  max,
  line,
  disk,
  type Marble,
  type Pen,
} from "./system";
export const fieldNames = [
  "Fractal boundary",
  "Rolling petals",
  "Spiral siphon",
  "Vibrating pivot",
  "Butterfly orbit",
  "Cell fracture",
  "Precession",
  "Ferrofluid",
  "Center rift",
  "Field synthesis",
];
type Point = [number, number];
const polar = (r: number, q: number): Point => [r * cos(q), r * sin(q)];
const square = (x: number) => x * x;

// Bisect the drum's bounding square against every other site, then clip to
// the drum at paint time. Built once per scene, independently of canvas size.
function polygon([x, y]: Point, sites: Point[]) {
  let p: Point[] = [
    [-306, -306],
    [306, -306],
    [306, 306],
    [-306, 306],
  ];
  for (const [a, b] of sites) {
    if (a === x && b === y) continue;
    const side = ([u, v]: Point) =>
      (u - (a + x) / 2) * (a - x) + (v - (b + y) / 2) * (b - y);
    const out: Point[] = [];
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length],
        h = side(q),
        k = side(r);
      if (h <= 0) out.push(q);
      if (h <= 0 !== k <= 0)
        out.push([
          q[0] + ((r[0] - q[0]) * h) / (h - k),
          q[1] + ((r[1] - q[1]) * h) / (h - k),
        ]);
    });
    p = out;
  }
  return p;
}
function escape(x: number, y: number, n: number) {
  const a = x / 168 - 0.52,
    b = y / 168;
  let u = 0,
    v = 0;
  for (let j = 0; j < n; j++) {
    const t = u * u - v * v + a;
    v = 2 * u * v + b;
    u = t;
    if (u * u + v * v > 4) return j / n;
  }
  return 1;
}
export class RotorField {
  readonly sites: Point[] = [];
  readonly tiles: { path: Point[]; hit: number; stress: number }[] = [];
  readonly trace: Point[] = [];
  readonly fractal: Point[][] = Array.from({ length: 12 }, () => []);
  tilt = 0;
  readonly m: Machine;
  constructor(m: Machine) {
    this.m = m;
    const { rotor_pins: k, gate_count: n } = m.c;
    if (k === "Cell fracture") {
      for (let i = 0; i < 6 * n; i++)
        this.sites.push(
          polar(295 * Math.sqrt((i + 0.5) / (6 * n)), i * 2.4 + m.variant),
        );
      for (const p of this.sites)
        this.tiles.push({ path: polygon(p, this.sites), hit: -1, stress: 0 });
    }
    if (k === "Butterfly orbit" || k === "Field synthesis") {
      let x = 1 + 0.2 * m.variant,
        y = 1,
        z = 15;
      for (let j = 0; j < 2700; j++) {
        const h = 0.006;
        [x, y, z] = [
          x + h * 10 * (y - x),
          y + h * (x * (26 + n / 2 - z) - y),
          z + h * (x * y - (8 * z) / 3),
        ];
        if (j >= 300) this.trace.push([x * 11, (25 - z) * 9]);
      }
    }
    if (k === "Fractal boundary") {
      for (let x = -300; x < 300; x += 5)
        for (let y = -300; y < 300; y += 5) {
          const v = escape(x, y, 8 + 4 * n);
          if (v < 1) this.fractal[Math.floor(v * 12)].push([x, y]);
        }
    }
  }
  hit(x: number, y: number) {
    let near = Infinity,
      which = 0;
    this.sites.forEach(([u, v], i) => {
      const d = square(x - u) + square(y - v);
      if (d < near) {
        near = d;
        which = i;
      }
    });
    const t = this.tiles[which];
    if (!t) return;
    t.hit = this.m.t;
    t.stress++;
  }
  apply(b: Marble) {
    const { m } = this,
      { rotor_pins: k, pull, gate_count: n } = m.c;
    const f = dt * pull,
      { x, y } = b,
      r = hypot(x, y) || 1,
      q = atan2(y, x),
      a = m.a,
      all = k === "Field synthesis";
    if (k === "Fractal boundary") {
      const iterations = 8 + n * 4;
      b.vx +=
        f * 12 * (escape(x + 8, y, iterations) - escape(x - 8, y, iterations));
      b.vy +=
        f * 12 * (escape(x, y + 8, iterations) - escape(x, y - 8, iterations));
    }
    if (k === "Rolling petals" || all) {
      const u = q - 0.19 * a;
      const d = 165 + 38 * (1 - cos(n * u)) - r;
      b.vx += (f * 0.065 * d * x) / r;
      b.vy += (f * 0.065 * d * y) / r;
    }
    if (k === "Spiral siphon" || all) {
      const z = 1 + 0.5 * cos(q - (T * n * r) / 290 + 0.2 * a);
      b.vx -= f * z * (x + y) * 0.055;
      b.vy += f * z * (x - y) * 0.055;
    }
    if (k === "Vibrating pivot" || all) b.vy += f * 52 * sin(m.t * (n + 4) * T);
    if (this.trace.length) {
      const [u, v] = this.trace[Math.floor(m.t * 220) % this.trace.length];
      b.vx += f * 0.067 * (u - x);
      b.vy += f * 0.067 * (v - y);
    }
    if (k === "Precession" || all) {
      if (b === m.balls[0]) {
        let torque = 0;
        for (let i = 0; i < m.active; i++) torque += m.balls[i].x;
        this.tilt += dt * (torque / (max(1, m.active) * 130) - this.tilt) * 3;
      }
      b.vx += f * 16 * sin(0.3 * a + this.tilt);
      b.vy += f * 8 * cos(0.3 * a + this.tilt);
    }
    if (k === "Ferrofluid" || all) {
      const strength = f * 15 * sin(n * (q - 0.12 * a));
      b.vx += (strength * y) / r;
      b.vy -= (strength * x) / r;
    }
    if (k === "Center rift") {
      const side = x < 0 ? -1 : 1;
      if (b.tint !== undefined && b.tint !== (side < 0 ? 0.51 : 0.95))
        b.vy -= 45;
      b.tint = side < 0 ? 0.51 : 0.95;
      b.vx -= side * f * (n + 4);
    }
  }
  paint(g: Pen) {
    const { m } = this,
      { rotor_pins: k, gate_count: n } = m.c,
      a = m.a,
      all = k === "Field synthesis";
    const path = (
      fn: (u: number) => Point,
      color: string,
      width = 2,
      steps = 180,
    ) => {
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const p = fn(i / steps);
        if (i) g.lineTo(...p);
        else g.moveTo(...p);
      }
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    };
    if (k === "Fractal boundary") {
      this.fractal.forEach((pts, i) => {
        g.fillStyle = "rgba(240,85,145," + (0.04 + 0.048 * i) + ")";
        for (const [x, y] of pts) g.fillRect(x, y, 5, 5);
      });
    }
    if (k === "Rolling petals" || all) {
      for (const s of [-1, 1])
        path((u) => {
          const t = u * T + s * 0.1 * a,
            h = t * (n + 1),
            z = 278 / (n + 2);
          return [
            z * ((n + 1) * cos(t) - cos(h)) + 5 * s,
            z * ((n + 1) * sin(t) - sin(h)),
          ];
        }, "#ff97bd66");
    }
    if (k === "Spiral siphon" || all)
      path((u) => polar(290 * u, T * u * n - 0.2 * a), "#64ffe660", 2, 380);
    if (k === "Vibrating pivot") {
      for (let j = -2; j <= 2; j++)
        for (const s of [-1, 1])
          path(
            (u) => [
              j * 150 +
                sin(PI * u * 2 + 0.2 * a) * 42 +
                s * 32 * cos(u * T * 2),
              610 * u - 305,
            ],
            "#ffa3535a",
            4,
          );
    }
    if (this.trace.length) {
      const i = Math.floor(m.t * 220) % this.trace.length;
      path((u) => this.trace[Math.floor(u * 799)], "#db8bff55", 1.5, 799);
      disk(g, ...this.trace[i], 6, "#faacff");
    }
    for (const t of this.tiles) {
      g.beginPath();
      for (const p of t.path) g.lineTo(...p);
      g.closePath();
      g.strokeStyle = m.t - t.hit < 0.14 ? "#fff4bf" : "#7dffec55";
      g.lineWidth = 2;
      g.stroke();
      if (t.stress) {
        const origin = this.sites[this.tiles.indexOf(t)];
        for (let i = 0; i < min(t.path.length, t.stress); i++)
          line(g, ...origin, ...t.path[i], "#67ffe48a", 1.6);
      }
    }
    if (k === "Precession" || all) {
      for (let i = 0; i < n; i++) {
        const q = (i * PI) / n + 0.3 * a + this.tilt;
        path(
          (u) => [
            271 * cos(u * T) * cos(q) - 108 * sin(u * T) * sin(q),
            271 * cos(u * T) * sin(q) + 108 * sin(u * T) * cos(q),
          ],
          "#84dfff46",
        );
      }
    }
    if (k === "Ferrofluid" || all) {
      for (let j = 1; j <= 7; j++)
        path(
          (u) => polar(37 * j + 18 * cos(n * (u * T - 0.12 * a)), T * u),
          all ? "#ffc67555" : "#68cfff66",
          3,
        );
    }
    if (k === "Center rift") {
      g.fillStyle = "#47dfff14";
      g.fillRect(-305, -305, 305, 610);
      g.fillStyle = "#ff556619";
      g.fillRect(0, -305, 305, 610);
      line(g, 0, -305, 0, 305, "#fff7d9a5", 3);
    }
  }
}
