import { ellipseReflection } from "./slit";
import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  cos,
  sin,
  hypot,
  sqrt,
  min,
  max,
  line,
  ring,
  disk,
  hue,
} from "./system";

const a = 290,
  b = 169,
  focus = sqrt(a * a - b * b);
function mirror(angle: number, half: number) {
  const x = b * cos(angle),
    y = a * sin(angle);
  const d = hypot(-b * sin(angle), a * cos(angle));
  return { x, y, half, tx: (-b * sin(angle)) / d, ty: (a * cos(angle)) / d };
}
type Mirror = ReturnType<typeof mirror>;

// All rays on a facet see the SAME tangent, even away from its center.
export function facetRay(m: Mirror, offset: number, color: string) {
  const u = m.x + m.tx * offset,
    v = m.y + m.ty * offset;
  const length = hypot(u, v + focus);
  const dx = u / length,
    dy = (v + focus) / length;
  const tangent = dx * m.tx + dy * m.ty;
  return {
    u,
    v,
    length,
    dx,
    dy,
    rx: 2 * tangent * m.tx - dx,
    ry: 2 * tangent * m.ty - dy,
    x: 0,
    y: -focus,
    color,
    bounced: false,
    hit: false,
  };
}
const bounds = [0, 0.17, 0.35, 0.55, 0.73, 1];
export class FlatFocus extends System {
  hideBodies = true;
  tilt = 0.19 + 0.14 * this.variant;
  stage = -1;
  mirrors: Mirror[] = [];
  rays: ReturnType<typeof facetRay>[] = [];
  constructor(w: World) {
    super(w);
    this.step();
  }
  loadStage(stage: number) {
    this.w.score = 0;
    this.stage = stage;
    const n = [1, 1, 5, 5, this.c.count][stage];
    const per = [1, 3, 5, 1, 1][stage];
    const arc = 1.43 * this.c.spread;
    this.mirrors = Array.from({ length: n }, (_, i) => {
      const angle =
        (n === 1 ? 0 : i / (n - 1) - 0.5) * arc + 0.11 * this.variant;
      return mirror(angle, n === 1 ? 36 : min(33, (134 * arc) / (n - 1)));
    });
    this.rays = this.mirrors.flatMap((m, i) =>
      Array.from({ length: per }, (_, j) => {
        const shift = per === 1 ? 0 : ((2 * j) / (per - 1) - 1) * m.half * 0.85;
        return facetRay(
          m,
          shift,
          hue((285 * (i * per + j)) / max(1, n * per - 1)),
        );
      }),
    );
  }
  step() {
    const p = this.progress;
    const stage =
      p < bounds[1]
        ? 0
        : p < bounds[2]
          ? 1
          : p < bounds[3]
            ? 2
            : p < bounds[4]
              ? 3
              : 4;
    if (stage !== this.stage) this.loadStage(stage);
    const q = (p - bounds[stage]) / (bounds[stage + 1] - bounds[stage]);
    const distance = min(1, q / (0.81 + 0.035 * this.variant)) * 2 * a;
    for (const [i, r] of this.rays.entries()) {
      const body = this.balls[i % this.balls.length];
      const extra = distance - r.length;
      if (extra >= 0 && !r.bounced) {
        r.bounced = true;
        body.x = r.u;
        body.y = r.v;
        this.cue(body, 2 + (i % 12));
      }
      r.x = extra < 0 ? r.dx * distance : r.u + r.rx * extra;
      r.y = extra < 0 ? -focus + r.dy * distance : r.v + r.ry * extra;
      body.x = r.x;
      body.y = r.y;
      if (!r.hit && r.bounced && hypot(r.x, r.y - focus) < 1e-5) {
        r.hit = true;
        this.cue(body, 12, true);
      }
    }
    this.label = "HITS " + this.w.score + " / " + this.rays.length;
    if (stage === 4 && this.w.score === this.rays.length)
      this.w.finish(this.w.score + " / " + this.rays.length + " FOCUSED");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    g.beginPath();
    g.ellipse(0, 0, b, a, 0, 0, T);
    g.strokeStyle = "#3dceda";
    g.lineWidth = 2;
    g.stroke();
    const dense = this.rays.length > 50;
    for (const r of this.rays) {
      g.globalAlpha = dense ? 0.28 : 0.82;
      const lw = dense ? 1.4 : 2;
      if (r.bounced) {
        line(g, 0, -focus, r.u, r.v, r.color, lw);
        line(g, r.u, r.v, r.x, r.y, r.color, lw);
      } else line(g, 0, -focus, r.x, r.y, r.color, lw);
      g.globalAlpha = 1;
      if (!r.hit) disk(g, r.x, r.y, dense ? 1.8 : 3, r.color);
    }
    for (const { x, y, tx, ty, half } of this.mirrors)
      line(
        g,
        x - tx * half,
        y - ty * half,
        x + tx * half,
        y + ty * half,
        "#fffbe6",
        dense ? 4 : 6,
      );
    for (const s of [-1, 1]) ring(g, 0, s * focus, 10, "#ffdb78", 3);
    if (this.w.score) disk(g, 0, focus, 6, "white");
    g.restore();
  }
}

// In the final part of each reflected path a transverse field adds drift.
// A second, opposite deflection cancels the drift in the calibrated trials.
function beam(angle: number, color: string) {
  return {
    ...ellipseReflection(sin(angle), cos(angle), -focus, a, b),
    color,
    hit: false,
    bounced: false,
  };
}
type Beam = ReturnType<typeof beam>;
export class BentFocus extends System {
  hideBodies = true;
  stage = -1;
  rays: Beam[] = [];
  distance = 0;
  tilt = -0.14 + 0.16 * this.variant;
  drift = 32 + this.variant * 8;
  correction = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  load(stage: number) {
    this.stage = stage;
    this.w.score = 0;
    this.correction = stage >= 3 ? 1 : 0;
    const n = [1, 9, 31, 81, this.c.count][stage];
    this.rays = Array.from({ length: n }, (_, i) => {
      const f = n === 1 ? 0.5 : i / (n - 1);
      const side = i % 2 === 0 ? 1 : -1;
      const angle =
        side * (0.4 + this.c.spread * (0.22 + 1.21 * f) + 0.07 * this.variant);
      return beam(angle, hue(292 * f));
    });
  }
  point(ray: Beam, d: number) {
    if (d <= ray.length) return { x: d * ray.dx, y: -focus + d * ray.dy };
    const s = d - ray.length;
    const q = max(0, (s / (2 * a - ray.length) - 0.52) / 0.48);
    const offset =
      this.stage === 0 ? 0 : this.drift * q * q * (1 - this.correction * q * q);
    return { x: ray.u + s * ray.rx + offset, y: ray.v + s * ray.ry };
  }
  step() {
    const t = this.progress * 5;
    const stage = min(4, Math.floor(t));
    if (this.stage !== stage) this.load(stage);
    this.distance = 2 * a * min(1, (t - stage) / (0.74 + 0.03 * this.variant));
    for (const [i, ray] of this.rays.entries()) {
      const body = this.balls[i % this.balls.length];
      Object.assign(body, this.point(ray, this.distance));
      if (!ray.bounced && this.distance >= ray.length) {
        ray.bounced = true;
        this.cue(body, i % 12);
      }
      if (!ray.hit && ray.bounced && hypot(body.x, body.y - focus) < 1e-5) {
        ray.hit = true;
        this.cue(body, 12, true);
      }
    }
    this.label = "HITS " + this.w.score + " / " + this.rays.length;
    if (stage === 4 && this.w.score === this.c.count)
      this.w.finish(this.w.score + " / " + this.c.count + " FOCUSED");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    g.beginPath();
    g.ellipse(0, 0, b, a, 0, 0, T);
    g.strokeStyle = "#66eafa";
    g.lineWidth = 3;
    g.stroke();
    line(g, -88, focus - 101, 88, focus - 101, "#d4a33d", 2);
    disk(g, 0, focus - 101, 4, "#ffca44");
    const dense = this.rays.length > 50;
    for (const r of this.rays) {
      const p = this.point(r, this.distance);
      g.globalAlpha = dense ? 0.32 : 0.78;
      g.beginPath();
      g.moveTo(0, -focus);
      if (r.bounced) {
        g.lineTo(r.u, r.v);
        for (let j = 1; j < 25; j++) {
          const sample = this.point(
            r,
            r.length + ((this.distance - r.length) * j) / 25,
          );
          g.lineTo(sample.x, sample.y);
        }
      }
      g.lineTo(p.x, p.y);
      g.strokeStyle = r.color;
      g.lineWidth = dense ? 1.4 : 2;
      g.stroke();
      g.globalAlpha = 1;
      disk(g, p.x, p.y, dense ? 2 : 3, r.color);
    }
    for (const sign of [-1, 1]) ring(g, 0, sign * focus, 9, "#ffca44", 3);
    if (this.w.score) disk(g, 0, focus, 6, "white");
    g.restore();
  }
}
