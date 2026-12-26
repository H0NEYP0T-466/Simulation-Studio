import type { World } from "../core";
import { ellipseReflection } from "./slit";
import {
  System,
  T,
  type Pen,
  cos,
  sin,
  sqrt,
  min,
  abs,
  hypot,
  ring,
  line,
  disk,
  hue,
} from "./system";

const focus = 208;
const outer = 300;
const width = (major: number) => sqrt(major ** 2 - focus ** 2);
function launch(major: number, angle: number, color: string, speed: number) {
  const ray = ellipseReflection(
    sin(angle),
    cos(angle),
    -focus,
    major,
    width(major),
  );
  const length = ray.length + hypot(ray.u, ray.v - focus);
  return {
    ...ray,
    color,
    speed,
    lengthToTarget: length,
    get arrival(): number {
      return this.lengthToTarget / this.speed;
    },
    x: 0,
    y: -focus,
    reflected: false,
    landed: false,
  };
}
type Ray = ReturnType<typeof launch>;
function travel(r: Ray, t: number) {
  const distance = min(r.lengthToTarget, t * r.speed);
  const after = distance - r.length;
  r.reflected = after >= 0;
  r.x = r.reflected ? r.u + after * r.rx : r.dx * distance;
  r.y = r.reflected ? r.v + after * r.ry : -focus + r.dy * distance;
  r.landed = hypot(r.x, r.y - focus) < 1e-5;
}

const bounds = [0, 0.2, 0.41, 0.64, 1];
export class ConfocalDuet extends System {
  hideBodies = true;
  tilt = 0.24 + this.variant * 0.19;
  inner = outer / this.c.path_ratio;
  rounds = [1, 7, 29, this.c.count];
  target = this.rounds.reduce((sum, n) => sum + n, 0);
  stage = -1;
  matched = 0;
  pairs: { blue: Ray; pink: Ray; done: boolean }[] = [];
  constructor(w: World) {
    super(w);
    this.step();
  }
  launchStage(stage: number) {
    this.stage = stage;
    this.matched = 0;
    const count = this.rounds[stage];
    const speed = (2 * outer) / (0.82 + this.variant * 0.04);
    // Every path from one focus via an ellipse to the other is two major radii long.
    // The outer pulse needs a proportionally higher speed to keep the two clocks in sync.
    this.pairs = Array.from({ length: count }, (_, i) => {
      const f = count === 1 ? 0.37 : i / (count - 1);
      const angle = 0.21 + 0.1 * this.variant + f * this.c.spread * 1.99;
      return {
        blue: launch(outer, -angle, hue(239 - 62 * f), speed),
        pink: launch(
          this.inner,
          angle * 0.88,
          hue(354 - 61 * f),
          speed / this.c.path_ratio,
        ),
        done: false,
      };
    });
  }
  step() {
    const t = this.progress;
    const stage = t < bounds[1] ? 0 : t < bounds[2] ? 1 : t < bounds[3] ? 2 : 3;
    if (stage !== this.stage) this.launchStage(stage);
    const q = (t - bounds[stage]) / (bounds[stage + 1] - bounds[stage]);
    for (const [i, pair] of this.pairs.entries()) {
      if (pair.done) continue;
      const body = this.balls[i % this.balls.length];
      for (const ray of [pair.blue, pair.pink]) {
        const before = ray.reflected;
        travel(ray, q);
        body.x = ray.x;
        body.y = ray.y;
        if (!before && ray.reflected) this.cue(body, ray === pair.blue ? 0 : 7);
      }
      if (
        pair.blue.landed &&
        pair.pink.landed &&
        abs(pair.blue.arrival - pair.pink.arrival) < 1e-6
      ) {
        pair.done = true;
        this.matched++;
        this.cue(body, 12, true);
      }
    }
    this.label = "TOGETHER " + this.matched + " / " + this.pairs.length;
    if (stage === 3 && this.w.score === this.target)
      this.w.finish("ALL " + this.matched + " PAIRS TOGETHER");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    for (const major of [outer, this.inner]) {
      g.beginPath();
      g.ellipse(0, 0, width(major), major, 0, 0, T);
      g.strokeStyle = major === outer ? "#4df5ff" : "#95b1de";
      g.lineWidth = 3;
      g.stroke();
    }
    const dense = this.pairs.length > 40;
    for (const pair of this.pairs) {
      for (const ray of [pair.blue, pair.pink]) {
        const { x, y, u, v, color } = ray;
        g.globalAlpha = dense ? 0.38 : 0.87;
        const weight = dense ? 1.5 : 2.2;
        if (ray.reflected) {
          line(g, 0, -focus, u, v, color, weight);
          line(g, u, v, x, y, color, weight);
        } else line(g, 0, -focus, x, y, color, weight);
        g.globalAlpha = 1;
        disk(g, x, y, dense ? 2.4 : 4, color);
      }
    }
    for (const sign of [-1, 1]) ring(g, 0, sign * focus, 11, "#ffde79", 3);
    if (this.matched) {
      disk(g, 0, focus, 8, "#ffffff");
      ring(g, 0, focus, 19, "#72ffc7", 3);
    }
    g.restore();
  }
}

// A rotating cross emits a single scoring unit of four synchronized rays.
export class Quartets extends System {
  hideBodies = true;
  stage = -1;
  tilt = -0.23 + 0.18 * this.variant;
  groups: { start: number; done: boolean; rays: Ray[] }[] = [];
  constructor(w: World) {
    super(w);
    this.step();
  }
  load(stage: number) {
    this.stage = stage;
    const count = [1, 6, 20, this.c.count][stage];
    this.groups = Array.from({ length: count }, (_, i) => {
      const f = count === 1 ? 0 : i / (count - 1);
      const angle =
        this.tilt +
        this.variant * 0.21 +
        this.c.spread * (stage === 3 ? 1.64 : 0.61) * f;
      return {
        start: f * (stage === 0 ? 0 : 0.36),
        done: false,
        rays: Array.from({ length: 4 }, (_, j) =>
          launch(
            outer,
            angle + (j * T) / 4,
            hue((44 - 88 * j + 360 + f * 68) % 360),
            (2 * outer) / (stage === 0 ? 0.84 : 0.49),
          ),
        ),
      };
    });
  }
  step() {
    const p = this.progress;
    const stage = p < bounds[1] ? 0 : p < bounds[2] ? 1 : p < bounds[3] ? 2 : 3;
    if (stage !== this.stage) this.load(stage);
    const q = (p - bounds[stage]) / (bounds[stage + 1] - bounds[stage]);
    for (const [i, group] of this.groups.entries()) {
      const body = this.balls[i % this.balls.length];
      if (group.done || q < group.start) continue;
      for (const ray of group.rays) {
        const was = ray.reflected;
        travel(ray, q - group.start);
        body.x = ray.x;
        body.y = ray.y;
        if (!was && ray.reflected) this.cue(body, i % 12);
      }
      if (
        group.rays.every(
          (r) => r.landed && abs(r.arrival - group.rays[0].arrival) < 1e-6,
        )
      ) {
        this.cue(body, 12, true);
        group.done = true;
      }
    }
    this.label = "QUARTETS " + this.w.score;
    if (this.w.score === 27 + this.c.count)
      this.w.finish(this.w.score + " QUARTETS");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    g.beginPath();
    g.ellipse(0, 0, width(outer), outer, 0, 0, T);
    g.strokeStyle = "#50e6ef";
    g.lineWidth = 3;
    g.stroke();
    const dense = this.groups.length > 30;
    let latest = this.groups[0];
    for (const group of this.groups) {
      if (
        group.rays[0].x === 0 &&
        !group.rays[0].reflected &&
        group.rays[0].y === -focus
      )
        continue;
      latest = group;
      for (const ray of group.rays) {
        const { x, y, u, v, color } = ray;
        g.globalAlpha = dense ? 0.19 : 0.77;
        const lw = dense ? 1.2 : 2;
        if (ray.reflected) {
          line(g, 0, -focus, u, v, color, lw);
          line(g, u, v, x, y, color, lw);
        } else line(g, 0, -focus, x, y, color, lw);
        g.globalAlpha = 1;
        if (!ray.landed) disk(g, x, y, dense ? 1.6 : 3, color);
      }
    }
    for (const r of latest.rays)
      line(g, 0, -focus, 16 * r.dx, 16 * r.dy - focus, r.color, 4);
    ring(g, 0, -focus, 16, "white", 2);
    ring(g, 0, focus, 10, "#ffca52", 3);
    if (this.groups.some((g) => g.done)) disk(g, 0, focus, 6, "#fff3b5");
    g.restore();
  }
}
