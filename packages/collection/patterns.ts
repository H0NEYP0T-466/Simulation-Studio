import type { World } from "../core";
import {
  System,
  type Marble,
  type Pen,
  dt,
  T,
  PI,
  sin,
  cos,
  abs,
  hypot,
  min,
  sqrt,
  floor,
  disk,
  ring,
  line,
  hue,
} from "./system";

const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
const mod = (x: number) => x - floor(x);
function path(b: Marble, points: number[][], f: number) {
  const distance = points
    .slice(1)
    .map(([x, y], i) => hypot(x - points[i][0], y - points[i][1]));
  let target = f * distance.reduce((a, v) => a + v);
  for (const [i, d] of distance.entries()) {
    if (target <= d) {
      const p = points[i],
        q = points[i + 1];
      b.x = p[0] + ((q[0] - p[0]) * target) / d;
      b.y = p[1] + ((q[1] - p[1]) * target) / d;
      break;
    }
    target -= d;
  }
}
export class Pattern extends System {
  phase: number;
  points: number[][][] = [];
  orbit: number[][] = [];
  constructor(w: World) {
    super(w);
    this.phase = w.rng() * T;
    const k = this.kind,
      c = this.c;
    for (const b of this.balls) {
      const f = (b.id + 0.5) / c.count;
      b.lane = w.rng();
      if (k === "ellipse") {
        const minor = 130 + c.spread * 140,
          focus = sqrt(300 ** 2 - minor ** 2);
        this.points.push([
          [-focus, 0],
          [300 * cos(f * T + this.phase), minor * sin(f * T + this.phase)],
          [focus, 0],
        ]);
      }
      if (k === "parabola") {
        const x = 550 * (f - 0.5);
        this.points.push([
          [x, -285],
          [x, 195 - (x * x) / 320],
          [0, 115],
          [-x, 195 - (x * x) / 320],
          [-x, -285],
        ]);
      }
      if (k === "prism")
        this.points.push([
          [-310, 0],
          [-95, 0],
          [86, 10 * (f - 0.5)],
          [305, 480 * (f - 0.5) * c.spread],
        ]);
      if (k === "lorenz")
        this.orbit.push([w.rng() * 2 + 1, w.rng(), w.rng() * 4 + 18]);
      if (k === "mirror") {
        b.x = 110 * cos(T * b.lane);
        b.y = 110 * sin(T * b.lane);
        this.launch(b);
      }
    }
    this.place();
  }
  step() {
    this.place();
  }
  place() {
    const { arms: n, rings, gravity, count, speed, radius, spread } = this.c,
      k = this.kind,
      a = this.a,
      phi = this.phase;
    for (const b of this.balls) {
      const i = b.id,
        f = i / count,
        theta = T * f,
        p = a + theta;
      const old = b.y;
      if (this.points.length) {
        const s = mod(a * 0.34 + f + this.variant * 0.42);
        path(b, this.points[i], s);
        if (s < speed * dt * 0.34) b.trail = [];
      } else if (k === "mirror") {
        b.x += dt * b.vx * speed;
        b.y += dt * b.vy * speed;
        if (this.contain(b)) this.cue(b);
      } else if (k === "lorenz") {
        const q = this.orbit[i],
          [x, y, z] = q,
          h = speed * dt * 0.52;
        q[0] += 10 * (y - x) * h;
        q[1] += (x * (28 - z) - y) * h;
        q[2] += (x * y - (8 * z) / 3) * h;
        b.x = x * 13;
        b.y = 280 - z * 11;
      } else if (k === "fountain") {
        const age = mod(this.t * 0.5 + f) * 2;
        const angle = sin((this.t - age) * speed) * 0.6;
        b.x = age * (155 * angle + 67 * (b.lane - 0.5));
        b.y = min(
          330,
          266 - (275 + 0.36 * gravity) * age + 0.5 * gravity * age * age,
        );
        if (b.y > 308 || b.y < -310) b.hidden = true;
        else b.hidden = false;
        if (age < dt) b.trail = [];
      } else if (k === "fireworks") {
        const age = mod(a * 0.46),
          r = age * (95 + 157 * b.lane);
        b.x = 38 * sin(phi + floor(a * 0.46) * 2) + r * cos(theta);
        b.y = -60 + r * sin(theta) + age * age * gravity * 0.15;
        if (age < dt * speed * 0.46) b.trail = [];
      } else if (k === "warp") {
        const age = mod(f + a * 0.45),
          r = 12 + 295 * age ** 3;
        b.x = r * cos(b.lane * T);
        b.y = r * sin(b.lane * T);
        b.size = radius * (0.3 + age);
        if (age < dt * speed * 0.45) b.trail = [];
      } else if (k === "aurora") {
        b.x = 590 * (f - 0.5);
        b.y =
          120 * sin(theta * n + a) +
          111 * cos(theta * 0.7 - a * 1.6 + phi) +
          28 * sin(theta * 8 + a);
      } else if (k === "lissajous") {
        b.x = 276 * sin(p * n + phi);
        b.y = 262 * cos(p * (n + 1) + a * 0.35);
      } else if (k === "bloom") {
        b.x = 215 * cos(p) - 76 * cos((n + 1) * p + phi + a * 0.45);
        b.y = 215 * sin(p) - 76 * sin((n + 1) * p + phi + a * 0.45);
      } else if (k === "loom") {
        b.x = 282 * cos(theta + phi);
        b.y = 282 * sin(theta + phi);
      } else if (k === "helix") {
        const angle = theta * n + PI * (i % 2) + a + phi;
        b.x = 160 * sin(angle);
        b.y = 540 * (f - 0.5) + 30 * cos(angle);
        b.size = radius * (1 + 0.5 * cos(angle));
      } else if (k === "bead_wave") {
        const j = i % rings,
          angle =
            (T * floor(i / rings)) / Math.ceil(count / rings) +
            a * 0.25 +
            this.variant * j;
        const r = 165 + 85 * cos(a * (1 + j * 0.095) + phi);
        b.x = r * cos(angle);
        b.y =
          340 * ((j + 0.5) / rings - 0.5) +
          r * 0.31 * sin(angle) +
          57 * sin(a * (1 + j * 0.095));
        b.size = radius * (0.94 + 0.33 * sin(angle));
        b.tint = j;
      } else if (k === "heart_echo") {
        const r = 14 + 2 * sin(a * 3 + this.variant * PI);
        b.x = r * 16 * sin(p) ** 3;
        b.y =
          -r * (13 * cos(p) - 5 * cos(2 * p) - 2 * cos(3 * p) - cos(4 * p)) -
          30;
      } else if (k === "spiral") {
        const r = 17 + 274 * f ** (1 + 0.55 * this.variant);
        b.x = r * cos(theta * n + a);
        b.y = r * sin(theta * n + a);
        b.size = radius * (1.08 + 0.6 * cos(theta * 2 - a * 2));
      } else if (k === "cascade") {
        const angle =
          (1 + (i * spread) / count) * a * 2.6 + this.variant * i * 0.16;
        b.x = 552 * ((i + 0.5) / count - 0.5);
        b.y = 120 - 326 * abs(cos(angle));
        if (old < 119 && b.y >= 119) this.cue(b, scale[i % scale.length], true);
      } else if (k === "music_box") {
        const s = mod(f + a * 0.19 + this.variant * b.lane);
        b.x = 540 * (((i % n) + 0.5) / n - 0.5);
        b.y = 405 * s - 252;
        if (s < dt * speed * 0.19) {
          b.trail = [];
          this.cue(b, scale[i % n], true);
        }
      }
      if (old < 0 && b.y >= 0 && k !== "cascade" && k !== "music_box")
        this.cue(b, scale[i % scale.length]);
    }
    if (this.w.tick % 120 === 0)
      this.cue(this.balls[floor(this.t * 2) % count]);
    this.label =
      k === "music_box" || k === "cascade"
        ? this.w.score + " NOTES"
        : count + " TRACERS";
  }
  paint(g: Pen, p: string[]) {
    const k = this.kind,
      c = this.c;
    if (this.points.length) {
      if (k === "ellipse") {
        g.beginPath();
        g.ellipse(0, 0, 300, 130 + c.spread * 140, 0, 0, T);
        g.strokeStyle = p[1];
        g.lineWidth = 3;
        g.stroke();
        for (const x of [-1, 1])
          disk(g, x * this.points[0][0][0], 0, 8, "#ffda69");
      }
      if (k === "parabola")
        for (let i = -300; i < 300; i += 5)
          line(
            g,
            i,
            195 - (i * i) / 320,
            i + 5,
            195 - (i + 5) ** 2 / 320,
            p[0],
          );
      if (k === "prism") {
        g.beginPath();
        g.moveTo(0, -174);
        g.lineTo(-175, 142);
        g.lineTo(175, 142);
        g.closePath();
        g.fillStyle = p[1] + "28";
        g.fill();
        g.strokeStyle = p[0];
        g.stroke();
      }
      this.points.forEach((pts, i) => {
        g.globalAlpha = 0.13;
        for (let j = 1; j < pts.length; j++)
          line(
            g,
            pts[j - 1][0],
            pts[j - 1][1],
            pts[j][0],
            pts[j][1],
            hue((345 * i) / c.count),
            1.6,
          );
        g.globalAlpha = 1;
      });
    }
    if (k === "mirror") {
      ring(g, 0, 0, 305, p[0]);
      for (let j = 0; j < c.arms; j++) {
        g.save();
        g.rotate((T * j) / c.arms);
        for (const b of this.balls)
          for (const y of [-1, 1]) {
            disk(g, b.x, y * b.y, c.radius, p[b.id % p.length]);
            line(g, b.x, y * b.y, b.x, -y * b.y, p[2] + "60", 2);
            for (const pt of b.trail)
              disk(g, pt.x, y * pt.y, c.radius * 0.6, p[0] + "44");
          }
        g.restore();
      }
    }
    if (k === "cascade" || k === "music_box") {
      const n = k === "cascade" ? c.count : c.arms;
      for (let j = 0; j < n; j++) {
        const x = (k === "cascade" ? 552 : 540) * ((j + 0.5) / n - 0.5),
          y = k === "cascade" ? 138 : 163;
        line(g, x, -264, x, 241, p[j % p.length] + "45", 1.5);
        line(
          g,
          x,
          y,
          x,
          y + 113 - (74 * j) / n,
          p[j % p.length],
          min(25, 415 / n),
        );
      }
    }
    if (k === "heart_echo")
      for (let j = 0; j < c.rings; j++) {
        const f = (j + mod(this.a * 0.55)) / c.rings;
        g.beginPath();
        for (const b of this.balls) g.lineTo(b.x * f, b.y * f);
        g.closePath();
        g.strokeStyle = hue(330 - 150 * f);
        g.lineWidth = 3;
        g.stroke();
      }
    if (k === "loom")
      for (const b of this.balls) {
        const u = T * (b.id / c.count) * (2 + this.a) + this.phase;
        g.globalAlpha = 0.62;
        line(
          g,
          b.x,
          b.y,
          282 * cos(u),
          282 * sin(u),
          hue((360 * b.id) / c.count),
          1.65,
        );
        g.globalAlpha = 1;
      }
    if (
      k === "aurora" ||
      k === "spiral" ||
      k === "lissajous" ||
      k === "helix" ||
      k === "bloom"
    ) {
      for (let i = 1; i < this.balls.length; i++) {
        const b = this.balls[i],
          prev = this.balls[i - 1];
        line(g, b.x, b.y, prev.x, prev.y, p[i % p.length] + "75", 1.5);
      }
    }
  }
}
