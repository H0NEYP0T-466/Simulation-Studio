import type { Point, World } from "../core";
import { Cascade } from "./orbits";
import {
  type Marble,
  type Pen,
  T,
  PI,
  cos,
  sin,
  dt,
  min,
  max,
  abs,
  hypot,
  disk,
  line,
  ring,
  text,
} from "./system";

type Sweep = {
  start: number;
  end: number;
  age: number;
  duration: number;
  inset: number;
};

// A polar flight stays inside the same cardioid used to draw the wall.
// Changing the angle curves the path while radial travel determines contact.
export class CausticBloom extends Cascade {
  sweeps: Sweep[] = [];
  get shower() {
    return false;
  }
  point(a: number, f: number) {
    const r = 218 * (1 + cos(a)) * f;
    return { x: r * sin(a), y: 155 - r * cos(a) };
  }
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.x = 0;
      b.y = 155;
      b.hidden = b.id !== 0;
    }
    this.aim(0, 0, true);
  }
  aim(id: number, from: number, first = false) {
    const arc = (this.w.rng() - 0.5) * 4.9;
    const turns = max(1, Math.log2(this.c.count));
    this.sweeps[id] = {
      start: from,
      end: arc,
      age: 0,
      duration:
        (((this.c.duration * 0.74) / turns) * (0.78 + 0.44 * this.w.rng())) /
        (0.85 + 0.1 * this.c.speed),
      inset: first ? 1 : 0.36 + 0.54 * this.w.rng(),
    };
  }
  step() {
    if (this.released !== undefined) {
      const d = dt / max(0.25, this.c.duration - this.released);
      for (const b of this.balls) {
        if (b.hidden) continue;
        b.x += d * b.vx;
        b.vy += d * 4920;
        b.y += d * b.vy;
        if (b.y < -480) {
          b.y = -480;
          b.vy = abs(b.vy) * 0.12;
        }
        if (b.y > 505) {
          b.y = 505;
          b.hidden = true;
        }
        if (abs(b.x) > 305) {
          b.x = Math.sign(b.x) * 305;
          b.vx *= -0.62;
        }
      }
      return;
    }
    const n = this.active;
    for (let i = 0; i < n && this.active < this.c.count; i++) {
      const b = this.balls[i],
        s = this.sweeps[i];
      const f = min(1, (s.age += dt) / s.duration);
      const arc = f + s.inset * this.c.bend * 0.08 * sin(T * f);
      const angle = s.start + (s.end - s.start) * arc;
      const depth =
        i === 0 && this.w.score === 0 ? f : 1 - s.inset * sin(PI * f);
      Object.assign(b, this.point(angle, depth));
      if (f < 1) continue;
      const child = this.balls[this.active++];
      child.x = b.x;
      child.y = b.y;
      child.hidden = false;
      child.trail = [];
      this.w.emit("split", b);
      this.aim(i, s.end);
      this.aim(child.id, s.end);
    }
    this.label = this.w.score + " SPLITS  •  " + this.active + " MARBLES";
    if (this.active === this.c.count) {
      this.release(this.label);
      for (const b of this.balls) {
        b.vx *= 0.5;
        b.vy = -970 - this.w.rng() * 570;
      }
    }
  }
  paint(g: Pen, p: string[]) {
    if (this.released === undefined) {
      for (const scale of [1, 0.53]) {
        let last = this.point(-PI, scale);
        for (let i = 1; i <= 144; i++) {
          const next = this.point(-PI + (T * i) / 144, scale);
          line(
            g,
            last.x,
            last.y,
            next.x,
            next.y,
            scale === 1 ? p[0] : "#ff904a99",
            scale === 1 ? 4 : 2,
          );
          last = next;
        }
      }
    } else {
      const age = this.t - this.released;
      if (age < 0.55) {
        for (let i = 0; i < 32; i++) {
          const a = (T * i) / 32;
          line(
            g,
            420 * age * cos(a),
            155 + 420 * age * sin(a),
            620 * age * cos(a),
            155 + 620 * age * sin(a),
            p[0] + "88",
            3,
          );
        }
      }
    }
    ring(g, 0, 155, 13, "#ffbf4d", 3);
    disk(g, 0, 155, 4, p[1]);
  }
}

type Route = {
  from: Point;
  via: Point;
  side: number;
  time: number;
  period: number;
};
export class CuspTriplets extends Cascade {
  routes: Route[] = [];
  rack: Point[] = [];
  flashes = [-1, -1];
  get shower() {
    return true;
  }
  get center() {
    return 110 + this.c.gap * 0.39;
  }
  get tip() {
    return this.halfWidth(0);
  }
  halfWidth(y: number) {
    return 220 * Math.sqrt(max(0, 1 - ((abs(y) - this.center) / 202) ** 2));
  }
  get flyers() {
    return min(this.c.count, 48);
  }
  get initial() {
    return min(
      this.c.count <= 6 ? (this.c.count % 2 ? 1 : 2) : this.c.count % 2 ? 5 : 6,
      this.c.count,
    );
  }
  constructor(w: World) {
    super(w);
    this.active = this.initial;
    const r = min(this.c.radius, Math.sqrt(56300 / this.c.count));
    const slots = [];
    for (
      let j = 0, y = -this.center - 202 + r;
      y < this.center + 202 - r;
      y += r * Math.sqrt(3), j++
    ) {
      const edge = this.halfWidth(y) - r;
      for (let x = -edge + (j % 2) * r; x <= edge; x += 2 * r) {
        slots.push({
          x,
          y,
          rank:
            min(edge - abs(x), this.center + 202 - abs(y)) + w.rng() * r * 1.7,
        });
      }
    }
    this.rack = slots.sort((a, b) => a.rank - b.rank);
    for (const b of this.balls) {
      b.hidden = b.id >= this.active;
      b.size = r;
      if (b.hidden) continue;
      b.x = (b.id % 2 ? 1 : -1) * (53 + w.rng() * 52);
      b.y = (Math.floor(b.id / 2) - 1) * 164 + w.rng() * 32;
      this.aim(b);
      this.routes[b.id].period *= 0.36 + 0.7 * w.rng();
    }
  }
  aim(b: Marble) {
    // One flight visits a seeded point of a lobe before it reaches a tip.
    const side = b.x < 0 ? 1 : -1,
      angle = (this.w.rng() - 0.5) * PI;
    const sign = this.w.rng() > 0.5 ? 1 : -1;
    const generations =
      Math.log(this.flyers / this.initial) / Math.log(3) +
      max(0, this.c.count - this.flyers) / (2 * this.flyers);
    this.routes[b.id] = {
      from: { x: b.x, y: b.y },
      side,
      via: { x: 206 * sin(angle), y: sign * (this.center + 190 * cos(angle)) },
      time: 0,
      period:
        (((this.c.duration * 0.81) / max(1, generations)) *
          (0.71 + 0.58 * this.w.rng())) /
        (0.86 + this.c.speed * 0.1),
    };
  }
  touch(b: Marble) {
    const side = b.x > 0 ? 1 : -1;
    if (hypot(b.x - side * this.tip, b.y) > 1 || this.active + 2 > this.c.count)
      return;
    this.flashes[side > 0 ? 1 : 0] = this.t;
    this.w.emit("split", b);
    this.aim(b);
    for (let j = 0; j < 2; j++) {
      const child = this.balls[this.active++];
      child.hidden = false;
      child.trail = [];
      child.tint = side > 0 ? 1 : 0;
      const parked = this.rack[child.id - this.flyers];
      if (parked) {
        child.x = parked.x;
        child.y = parked.y;
        child.lane = 1;
      } else {
        child.x = b.x;
        child.y = b.y;
        this.aim(child);
      }
    }
  }
  step() {
    if (this.released !== undefined) return this.scatter();
    const n = min(this.active, this.flyers);
    for (let i = 0; i < n && this.active < this.c.count; i++) {
      const route = this.routes[i],
        b = this.balls[i];
      const f = min(1, (route.time += dt) / route.period);
      const start = f < 0.5 ? route.from : route.via;
      const end = f < 0.5 ? route.via : { x: route.side * this.tip, y: 0 };
      const u = f < 0.5 ? 2 * f : 2 * f - 1;
      b.y = start.y + (end.y - start.y) * u;
      const limit = this.halfWidth(b.y);
      b.x = max(-limit, min(limit, start.x + (end.x - start.x) * u));
      if (f >= 1) this.touch(b);
    }
    this.label = this.active + " / " + this.c.count + " MARBLES";
    if (this.active === this.c.count) this.release();
  }
  paint(g: Pen, p: string[]) {
    if (this.released !== undefined) return;
    const h = this.center + 202;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 120; i++) {
        const y = h * (i / 60 - 1),
          v = h * ((i + 1) / 60 - 1);
        line(
          g,
          side * this.halfWidth(y),
          y,
          side * this.halfWidth(v),
          v,
          "#edf8ff",
          3,
        );
      }
      const tint = p[side > 0 ? 1 : 0],
        x = side * (this.tip + 50);
      disk(g, x, 0, 30, "#061727");
      ring(g, x, 0, 30, tint, 5);
      text(g, x, 7, "×3", "white", 20);
      const age = this.t - this.flashes[side > 0 ? 1 : 0];
      if (age < 0.22) ring(g, side * this.tip, 0, 12 + age * 125, tint, 3);
    }
  }
}
