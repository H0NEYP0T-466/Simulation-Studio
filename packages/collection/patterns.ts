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
    if (target <= d || i === distance.length - 1) {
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
  traces: number[][][] = [];
  lit = new Set<number>();
  reflections = 0;
  drops = 0;
  get mirrors() {
    return this.finite
      ? min(this.c.arms, 1 + floor(this.reflections / 3))
      : this.c.arms;
  }
  get build() {
    return min(1, 0.055 + this.progress * 1.08);
  }
  get lockActive() {
    return this.finite ? this.lock : 0;
  }
  get lock() {
    return min(1, Math.max(0, (this.progress - 0.64) / 0.23));
  }
  get finalAngle() {
    return this.finite
      ? this.c.duration *
          this.c.speed *
          (this.progress -
            0.115 * this.lock ** 2 -
            0.13 * Math.max(0, (this.progress - 0.87) / 0.13))
      : this.a;
  }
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
      this.traces.push([]);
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
    if (this.finite) this.resolve();
  }
  place() {
    const { arms: n, rings, gravity, count, speed, radius, spread } = this.c,
      k = this.kind,
      a =
        k === "music_box" || k === "fireworks" || k === "cascade"
          ? this.a
          : this.finalAngle,
      phi = this.phase;
    for (const b of this.balls) {
      const i = b.id,
        f = i / count,
        theta = T * f,
        p = a + theta;
      const old = b.y;
      if (
        this.finite &&
        ![
          "fireworks",
          "warp",
          "fountain",
          "mirror",
          "cascade",
          "music_box",
          "lorenz",
        ].includes(k)
      ) {
        b.hidden = f >= this.build;
        if (b.hidden) continue;
      }
      if (this.points.length) {
        const s =
          this.finite && this.progress >= 0.64
            ? (1 - this.lock) *
                mod(
                  this.c.duration * speed * 0.64 * 0.34 +
                    f +
                    this.variant * 0.42,
                ) +
              this.lock * (k === "parabola" ? 0.5 : 1)
            : mod(a * 0.34 + f + this.variant * 0.42);
        path(b, this.points[i], s);
        if (s < speed * dt * 0.34) b.trail = [];
      } else if (k === "mirror") {
        b.x += dt * b.vx * speed;
        b.y += dt * b.vy * speed;
        if (this.contain(b)) {
          this.reflections++;
          this.cue(b);
        }
      } else if (k === "lorenz") {
        const q = this.orbit[i],
          [x, y, z] = q,
          h = speed * dt * 0.52;
        q[0] += 10 * (y - x) * h;
        q[1] += (x * (28 - z) - y) * h;
        q[2] += (x * y - (8 * z) / 3) * h;
        b.x = x * 13;
        b.y = 280 - z * 11;
        if (this.finite && i < 6 && this.w.tick % 5 === 0) {
          this.traces[i].push([b.x, b.y]);
          if (this.traces[i].length > 900) this.traces[i].shift();
        }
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
        if (
          this.finite &&
          !this.w.result &&
          old < 260 &&
          b.y >= 260 &&
          age > 0.1
        ) {
          this.drops++;
          this.cue(b, 7, true);
        }
        if (age < dt) b.trail = [];
      } else if (k === "fireworks") {
        const age =
            this.finite && this.progress >= 0.72
              ? (this.progress - 0.72) / 0.28
              : mod(a * 0.46),
          r =
            age *
            (95 + 157 * b.lane) *
            (this.finite && this.progress < 0.72
              ? 0.3 + this.progress * 0.7
              : 1);
        const origin =
          this.finite && this.progress >= 0.72
            ? 0
            : 38 * sin(phi + floor(a * 0.46) * 2);
        b.x = origin + r * cos(theta);
        b.y = -60 + r * sin(theta) + age * age * gravity * 0.15;
        if (age < dt * speed * 0.46) b.trail = [];
      } else if (k === "warp") {
        const age = this.finite
            ? (1 - this.lock) * mod(f + this.a * 0.45 * (0.4 + this.progress)) +
              this.lock * (0.9 + 0.1 * b.lane)
            : mod(f + a * 0.45),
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
        const r =
          165 + 85 * cos(a * (1 + j * 0.095 * (1 - this.lockActive)) + phi);
        b.x = r * cos(angle);
        b.y =
          340 * ((j + 0.5) / rings - 0.5) +
          r * 0.31 * sin(angle) +
          57 * sin(a * (1 + j * 0.095 * (1 - this.lockActive)));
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
        // A fast hammer can cross the bar and rebound between sampled positions.
        const previous = angle - (1 + (i * spread) / count) * speed * dt * 2.6;
        const strike = this.finite
          ? this.w.tick > 0 &&
            floor((angle + PI / 2) / PI) > floor((previous + PI / 2) / PI)
          : old < 119 && b.y >= 119;
        if (strike && !this.w.result) {
          this.lit.add(i);
          this.cue(b, scale[i % scale.length], true);
        }
      } else if (k === "music_box") {
        const s = mod(f + a * 0.19 + this.variant * b.lane);
        b.x = 540 * (((i % n) + 0.5) / n - 0.5);
        b.y = 405 * s - 252;
        if (s < dt * speed * 0.19 && !this.w.result) {
          b.trail = [];
          this.lit.add(i % n);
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
  resolve() {
    const k = this.kind,
      n = this.c.count;
    const built = this.balls.filter((b) => !b.hidden).length;
    const names: Record<string, string> = {
      ellipse: "FOCI CONNECTED",
      parabola: "ONE FOCUS",
      prism: "SPECTRUM SPLIT",
      aurora: "CURTAIN WOVEN",
      lissajous: "CURVE CLOSED",
      bloom: this.c.arms + " PETALS",
      loom: "WEAVE COMPLETE",
      helix: "STRANDS JOINED",
      bead_wave: "RINGS IN SYNC",
      heart_echo: "HEART FORMED",
      spiral: this.c.arms + " TURNS",
    };
    if (k === "mirror") {
      this.label = this.mirrors + " / " + this.c.arms + " MIRRORS";
      if (this.mirrors === this.c.arms) this.w.finish("FULL SYMMETRY");
    } else if (k === "music_box" || k === "cascade") {
      const keys = k === "cascade" ? n : this.c.arms;
      this.label =
        this.lit.size + " / " + keys + " KEYS   " + this.w.score + " NOTES";
      if (this.w.closing)
        this.w.finish(
          this.lit.size === keys ? "ALL " + keys + " KEYS PLAYED" : this.label,
          this.lit.size === keys,
        );
    } else if (k === "fireworks") {
      this.label =
        this.progress < 0.72
          ? "SALVO " + (1 + floor(this.a * 0.46))
          : "GRAND FINALE";
      if (this.progress >= 0.72)
        this.w.finish("FINAL SALVO  •  " + n + " STARS");
    } else if (k === "fountain") {
      this.label = this.drops + " DROPS CAUGHT";
      if (this.w.closing) this.w.finish(this.label, this.drops > 0);
    } else if (k === "warp") {
      this.label = "ACCELERATION  " + Math.round(this.lock * 100) + "%";
      if (this.lock === 1) this.w.finish("LIGHTSPEED");
    } else if (k === "lorenz") {
      this.label = this.traces[0].length + " SAMPLES";
      if (this.w.closing) this.w.finish("BUTTERFLY TRACE");
    } else {
      this.label =
        built + " / " + n + " " + (this.points.length ? "RAYS" : "POINTS");
      if (this.lock === 1 && built === n) this.w.finish(names[k]);
    }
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
        if (this.balls[i].hidden) return;
        g.globalAlpha = 0.13 + this.lockActive * 0.32;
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
      for (let j = 0; j < this.mirrors; j++) {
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
    if (this.finite && k === "lorenz") {
      this.traces.forEach((path, i) => {
        g.beginPath();
        for (const [x, y] of path) g.lineTo(x, y);
        g.strokeStyle = p[i % p.length] + "8a";
        g.lineWidth = 2;
        g.stroke();
      });
    }
    if (this.finite && k === "fountain") {
      const h = min(105, (this.drops * 30) / c.count);
      g.fillStyle = p[0] + "6e";
      g.fillRect(-270, 306 - h, 540, h);
      line(g, -270, 306 - h, 270, 306 - h, p[0]);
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
          this.finite && !this.lit.has(j) ? "#455074" : p[j % p.length],
          min(25, 415 / n),
        );
      }
    }
    if (k === "heart_echo")
      for (let j = 0; j < c.rings; j++) {
        const f = (j + mod(this.a * 0.55)) / c.rings;
        g.beginPath();
        for (const b of this.balls) if (!b.hidden) g.lineTo(b.x * f, b.y * f);
        if (!this.finite || this.build === 1) g.closePath();
        g.strokeStyle = hue(330 - 150 * f);
        g.lineWidth = 3;
        g.stroke();
      }
    if (k === "loom")
      for (const b of this.balls) {
        if (b.hidden) continue;
        const multiple = this.finalAngle;
        const u =
          T *
            (b.id / c.count) *
            (2 +
              multiple +
              (Math.round(multiple) - multiple) * this.lockActive) +
          this.phase;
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
      if (
        this.finite &&
        this.build === 1 &&
        (k === "bloom" || k === "lissajous")
      ) {
        const first = this.balls[0],
          last = this.balls.at(-1)!;
        line(g, first.x, first.y, last.x, last.y, p[0], 2);
      }
      for (let i = 1; i < this.balls.length; i++) {
        const b = this.balls[i],
          prev = this.balls[i - 1];
        if (b.hidden || prev.hidden) continue;
        line(g, b.x, b.y, prev.x, prev.y, p[i % p.length] + "75", 1.5);
      }
    }
  }
}
