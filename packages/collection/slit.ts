import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  abs,
  disk,
  hue,
  hypot,
  line,
  max,
  min,
  ring,
  sqrt,
} from "./system";

const major = 300;
const minor = 182;
const focus = sqrt(major ** 2 - minor ** 2);

// Intersect a ray from the upper focus through (x, 0) with the ellipse.
// The surface normal is the gradient of its implicit equation.
export function reflectedRay(x: number) {
  const gate = hypot(x, focus);
  const dx = x / gate,
    dy = focus / gate;
  const a = (dx / minor) ** 2 + (dy / major) ** 2;
  const b = (-focus * dy) / major ** 2;
  const length = (sqrt(b * b + a * (1 - (focus / major) ** 2)) - b) / a;
  const u = dx * length,
    v = -focus + dy * length;
  const nx = u / minor ** 2,
    ny = v / major ** 2;
  const d = (2 * (dx * nx + dy * ny)) / (nx * nx + ny * ny);
  return { gate, dx, dy, length, u, v, rx: dx - d * nx, ry: dy - d * ny };
}

export class SlitFocus extends System {
  hideBodies = true;
  stage = -1;
  tilt = this.variant * 0.44;
  side = this.variant < 0 ? -1 : 1;
  start = 105 - 70 * this.c.spread + 15 * this.variant;
  span = 114 * this.c.spread;
  aperture = 0;
  rays: (ReturnType<typeof reflectedRay> & {
    color: string;
    hit: number;
    status: "flying" | "passed" | "blocked";
    distance: number;
    x: number;
    y: number;
  })[] = [];

  constructor(w: World) {
    super(w);
    this.step();
  }
  sweep = 1 + this.variant * 0.32;
  slot(q: number) {
    const f =
      this.stage < 2 ? 4 / 7 : min(1, max(0, (q - 0.27) / 0.27)) ** this.sweep;
    return this.side * (this.start + f * this.span);
  }
  loadStage(stage: number) {
    this.stage = stage;
    this.w.score = 0;
    const n = [1, 8, 15, this.c.count][stage];
    this.rays = Array.from({ length: n }, (_, i) => {
      const f = n === 1 ? 4 / 7 : i / (n - 1);
      // Invert the seeded speed curve to schedule each ray at its aperture crossing.
      const hit = stage < 2 ? 0.3 : 0.27 + 0.27 * f ** (1 / this.sweep);
      return {
        ...reflectedRay(this.side * (this.start + this.span * f)),
        color: hue(305 * (n === 1 ? 0 : f)),
        hit,
        status: "flying",
        distance: 0,
        x: 0,
        y: -focus,
      };
    });
  }
  step() {
    const t = min(1, this.progress);
    const stage = t < 0.17 ? 0 : t < 0.34 ? 1 : t < 0.59 ? 2 : 3;
    if (stage !== this.stage) this.loadStage(stage);
    const q =
      (t - [0, 0.17, 0.34, 0.59][stage]) / [0.17, 0.17, 0.25, 0.41][stage];
    this.aperture = this.slot(q);
    let arrived = 0;
    for (const r of this.rays) {
      // Evaluate the opening at the exact crossing, even if the slit
      // passes several launch paths in one fixed step.
      if (r.status === "flying" && q >= r.hit) {
        r.status =
          abs(r.dx * r.gate - this.slot(r.hit)) <= this.c.slit_width / 2
            ? "passed"
            : "blocked";
        if (r.status === "passed") this.w.score++;
      }
      r.distance = min(
        r.status === "blocked" ? r.gate : major * 2,
        max(0, r.gate + (q - r.hit) * 1320),
      );
      if (r.distance <= r.length) {
        r.x = r.dx * r.distance;
        r.y = -focus + r.dy * r.distance;
      } else {
        r.x = r.u + r.rx * (r.distance - r.length);
        r.y = r.v + r.ry * (r.distance - r.length);
      }
      if (hypot(r.x, r.y - focus) < 0.01) arrived++;
    }
    this.label = "THROUGH  " + this.w.score + " / " + this.rays.length;
    if (stage === 3 && arrived === this.rays.length)
      this.w.finish("ALL " + arrived + " RAYS FOCUSED");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    g.beginPath();
    g.ellipse(0, 0, minor, major, 0, 0, T);
    g.strokeStyle = "#59eaf8";
    g.lineWidth = 3;
    g.stroke();
    const dense = this.rays.length > 50;
    for (const r of this.rays) {
      if (r.distance <= 0) continue;
      g.globalAlpha = dense ? 0.52 : 0.9;
      const w = dense ? 1.25 : 2.5;
      if (r.distance > r.length) {
        line(g, 0, -focus, r.u, r.v, r.color, w);
        line(g, r.u, r.v, r.x, r.y, r.color, w);
      } else line(g, 0, -focus, r.x, r.y, r.color, w);
      g.globalAlpha = 1;
      if (r.distance < major * 2) disk(g, r.x, r.y, dense ? 2 : 4, r.color);
    }
    for (const sign of [-1, 1]) {
      const edge = this.aperture + (sign * this.c.slit_width) / 2;
      line(g, minor * sign, 0, edge, 0, "#91a5bf", 4);
      disk(g, edge, 0, 3, "#ffc15c");
      ring(g, 0, sign * focus, 9, "#ffcb55", 3);
    }
    if (this.w.result) disk(g, 0, focus, 7, "white");
    g.restore();
  }
}
