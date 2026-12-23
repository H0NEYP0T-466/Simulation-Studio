import type { World } from "../core";
import {
  System,
  type Marble,
  type Pen,
  T,
  cos,
  sin,
  dt,
  min,
  max,
  hypot,
  line,
  ring,
  disk,
  text,
} from "./system";

// After the release, travel ballistically until leaving the shot or hitting the floor.
export abstract class Cascade extends System {
  active = 1;
  released?: number;
  abstract get shower(): boolean;
  release(result = this.active + " MARBLES") {
    this.released = this.t;
    this.w.emit("burst", this.balls[0]);
    for (const b of this.balls) {
      if (b.hidden) continue;
      const angle = Math.atan2(b.y, b.x) + (this.w.rng() - 0.5) * 0.45;
      const speed = 375 + 470 * this.w.rng();
      b.vx = speed * cos(angle);
      b.vy = speed * sin(angle);
      b.ready = 410 - this.w.rng() * 35;
    }
    this.w.finish(result);
  }
  scatter() {
    for (const b of this.balls) {
      if (b.hidden) continue;
      this.move(b, this.shower ? 940 : 0);
      if (!this.shower) {
        if (hypot(b.x, b.y) >= 540) b.hidden = true;
        continue;
      }
      if (Math.abs(b.x) > 315) {
        b.x = Math.sign(b.x) * 315;
        b.vx *= -0.72;
      }
      if (b.y > b.ready! || b.y < -410) {
        b.y = b.y < 0 ? -410 : b.ready!;
        b.vy *= -0.38;
        b.vx *= 0.85;
      }
    }
  }
}

// Exact broken ray in the co-rotating frame. Every focus-to-wall-to-focus
// path has length 2a, and the surface normal bisects the two focal rays.
type Ray = {
  from: number;
  x: number;
  y: number;
  wall: number;
  distance: number;
  rate: number;
};
export class FocalRelay extends Cascade {
  major = 292;
  minor = this.major * min(0.89, max(0.39, this.c.spread));
  focal = Math.sqrt(this.major ** 2 - this.minor ** 2);
  rays: Ray[] = [];
  transits = 0;
  flash = -1;
  get shower() {
    return this.c.focus_mode === "Cascade";
  }
  get goal() {
    return this.shower ? max(1, this.c.count - 1) : this.c.transit_goal;
  }
  get spin() {
    return this.t * this.c.spin;
  }
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.hidden = b.id !== 0;
      b.size = min(this.c.radius, Math.sqrt(48000 / this.c.count));
    }
    this.aim(0, -this.focal);
    this.balls[0].x = 0;
    this.balls[0].y = -this.focal;
  }
  aim(id: number, from: number) {
    const angle = this.w.rng() * T;
    const x = this.minor * cos(angle),
      y = this.major * sin(angle);
    const generations = max(
      1,
      Math.log2(min(this.c.count, this.goal + 1)) +
        max(0, this.goal + 1 - this.c.count) / this.c.count,
    );
    const rate =
      ((2 * this.major * (2 * generations - 0.7)) / (0.77 * this.c.duration)) *
      (0.85 + this.c.speed * 0.1) *
      (0.89 + 0.22 * this.w.rng());
    this.rays[id] = { from, x, y, wall: hypot(x, y - from), distance: 0, rate };
  }
  step() {
    if (this.released !== undefined) return this.scatter();
    const n = this.active,
      cosA = cos(this.spin),
      sinA = sin(this.spin);
    for (let i = 0; i < n; i++) {
      const ray = this.rays[i],
        b = this.balls[i];
      const stride = dt * ray.rate;
      ray.distance += stride;
      if (ray.distance >= ray.wall && ray.distance - stride < ray.wall)
        this.cue(b, 2);
      const reflected = ray.distance >= ray.wall;
      const mix = reflected
        ? max(0, (2 * this.major - ray.distance) / (2 * this.major - ray.wall))
        : ray.distance / ray.wall;
      const x = ray.x * mix,
        y = ray.y * mix + (reflected ? -ray.from : ray.from) * (1 - mix);
      b.x = x * cosA - y * sinA;
      b.y = x * sinA + y * cosA;
      if (ray.distance < 2 * this.major) continue;
      this.aim(i, -ray.from);
      this.rays[i].distance = ray.distance - 2 * this.major;
      if (ray.from > 0) continue;
      this.transits++;
      this.flash = this.t;
      if (this.active === this.c.count) {
        this.cue(b, 7);
        if (this.transits >= this.goal) break;
        continue;
      }
      const twin = this.balls[this.active++];
      twin.x = b.x;
      twin.y = b.y;
      twin.hidden = false;
      twin.trail = [];
      this.aim(twin.id, this.focal);
      this.w.emit("split", b);
      if (this.transits >= this.goal) break;
    }
    this.label =
      (this.shower ? "" : "TRANSITS " + this.transits + "  •  ") +
      this.active +
      " / " +
      this.c.count;
    if (this.transits >= this.goal)
      this.release(this.shower ? undefined : this.label);
  }
  paint(g: Pen, p: string[]) {
    g.save();
    g.rotate(this.spin);
    if (this.released !== undefined) {
      const age = this.t - this.released;
      if (!this.shower && age < 0.3) {
        g.globalAlpha = 1 - age / 0.3;
        line(g, -this.minor, 0, this.minor, 0, p[0], 6);
      }
      g.globalAlpha = 0.17;
    }
    g.beginPath();
    g.ellipse(
      0,
      0,
      this.minor + this.balls[0].size!,
      this.major + this.balls[0].size!,
      0,
      0,
      T,
    );
    g.strokeStyle = this.shower ? "#ffe4a3" : p[0];
    g.lineWidth = 4;
    g.stroke();
    for (const side of [-1, 1]) {
      g.save();
      g.translate(0, side * this.focal);
      g.rotate(-this.spin);
      const tint = side < 0 ? "#ffca55" : p[0];
      ring(g, 0, 0, 23, tint, 3);
      disk(g, 0, 0, 4, tint);
      text(g, 0, -31, side < 0 ? "F1" : "F2", tint, 16);
      const age = this.t - this.flash;
      if (side > 0 && age < 0.25) ring(g, 0, 0, 25 + age * 70, "#ffffff80");
      g.restore();
    }
    g.restore();
  }
}

type Flight = {
  angle: number;
  age: number;
  life: number;
  well: number;
  turn: number;
};
export class GravityReactor extends Cascade {
  flights: Flight[] = [];
  get shower() {
    return false;
  }
  get pair() {
    return this.c.wells === 2;
  }
  constructor(w: World) {
    super(w);
    this.active = min(this.c.count, this.pair ? 1 : 4);
    for (const b of this.balls) {
      b.hidden = b.id >= this.active;
      b.size = min(this.c.radius, Math.sqrt(59000 / this.c.count));
      if (!b.hidden) this.feed(b);
    }
  }
  feed(b: Marble) {
    const w = this.w;
    b.x = (w.rng() - 0.5) * 118;
    b.y = -265;
    b.hidden = false;
    b.trail = [];
    const stages = max(1, Math.log2(this.c.count / (this.pair ? 1 : 4)));
    this.flights[b.id] = {
      age: 0,
      angle: Math.atan2(b.y, b.x),
      well: this.pair && w.rng() > 0.5 ? 1 : 0,
      turn: (w.rng() < 0.5 ? -1 : 1) * (0.55 + 0.97 * w.rng()),
      life:
        ((0.79 * this.c.duration) / stages) *
        (0.86 + 0.28 * w.rng()) *
        Math.sqrt(80 / this.c.pull),
    };
  }
  center(index: number) {
    const phase = this.a * 0.53 + (index * T) / 2;
    return this.pair
      ? { x: 92 * cos(phase), y: 92 * sin(phase) }
      : { x: 0, y: 0 };
  }
  step() {
    if (this.released !== undefined) return this.scatter();
    if (this.active === this.c.count) return this.release();
    const n = this.active,
      centers = [this.center(0), this.center(1)];
    for (let i = 0; i < n; i++) {
      const b = this.balls[i],
        f = this.flights[i],
        target = centers[f.well];
      // Guided inspiral. The capture radius moves with the well. Faster
      // angular travel near the core and deflection by each passing arm.
      const q = min(1, (f.age += dt) / f.life),
        u = q * q;
      const sweep = sin(this.c.arms * (f.angle - this.a * (f.well ? -1 : 1)));
      f.angle += dt * (f.turn * (1 + 3 * u) + 0.42 * sweep) * this.c.speed;
      const r = 266 * (1 - u);
      b.x = target.x * u + r * cos(f.angle);
      b.y = target.y * u + r * sin(f.angle);
      if (hypot(b.x - target.x, b.y - target.y) > 30) continue;
      this.w.emit("split", b);
      this.feed(b);
      this.feed(this.balls[this.active++]);
      if (this.active >= this.c.count) break;
    }
    this.label =
      this.active + " / " + this.c.count + "  •  " + this.w.score + " CAPTURES";
    if (this.active === this.c.count) this.release();
  }
  paint(g: Pen, p: string[]) {
    if (this.released !== undefined) return;
    ring(g, 0, 0, 283, "#e8dcca", 4);
    for (let j = 0; j < 36; j++) {
      const a = (T * j) / 36;
      line(
        g,
        277 * cos(a),
        277 * sin(a),
        289 * cos(a),
        289 * sin(a),
        "#e8dcca",
        2,
      );
    }
    g.fillStyle = "#1b2236";
    g.fillRect(-56, -292, 112, 48);
    line(g, -56, -244, 56, -244, "#ffcd86", 5);
    if (this.pair) {
      const b = this.center(0);
      line(g, b.x, b.y, -b.x, -b.y, "#c2efff", 4);
    }
    for (let j = 0; j < this.c.wells; j++) {
      const { x, y } = this.center(j),
        tint = p[j ? 2 : 0];
      const radius = this.pair ? 132 : 165;
      for (let i = 0; i < this.c.arms; i++) {
        const a = this.a * (j ? -1 : 1) + (T * i) / this.c.arms;
        let px = x,
          py = y;
        for (let k = 1; k <= 3; k++) {
          const angle = a - 0.14 * k * (j ? -1 : 1);
          const u = x + ((radius * k) / 3) * cos(angle),
            v = y + ((radius * k) / 3) * sin(angle);
          line(g, px, py, u, v, tint, 4);
          px = u;
          py = v;
        }
        disk(g, px, py, 6, "white");
      }
      ring(g, x, y, 43 + 3 * sin(this.t * 8), tint, 2);
      disk(g, x, y, 30, "#000");
      ring(g, x, y, 31, "white", 2);
    }
  }
}
