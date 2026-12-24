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
  line,
  ring,
  disk,
} from "./system";

type Flight = {
  from: Point;
  via: Point;
  to: Point;
  time: number;
  span: number;
  sector: number;
};
const rotate = (sector: number, x: number, y: number) => {
  switch (sector % 4) {
    case 0:
      return { x, y };
    case 1:
      return { x: -y, y: x };
    case 2:
      return { x: -x, y: -y };
    default:
      return { x: y, y: -x };
  }
};

// Two intersecting ellipses. A diagonal portal runs from the inside
// of their overlap to the intersection, never across the entire lobe.
const major = 296,
  minor = 164,
  joint = 1 / Math.hypot(1 / major, 1 / minor);
export function crossed(from: Point, to: Point, inner: number) {
  for (let i = 0; i < 4; i++) {
    const a = rotate(4 - i, from.x, from.y),
      b = rotate(4 - i, to.x, to.y);
    const u = a.x - a.y,
      v = b.x - b.y;
    if (u === 0 || u * v > 0) continue;
    const x = a.x + ((b.x - a.x) * u) / (u - v);
    if (x >= inner && x <= joint) return i;
  }
  return -1;
}
export class Fanout extends Cascade {
  flights: Flight[] = [];
  slots: Point[] = [];
  flashes = [-1, -1, -1, -1];
  get diamond() {
    return this.kind === "corner_twins";
  }
  edge(t: number) {
    // Four inward curves meet at the cardinal tips.
    return 300 * (1 - t) * (1 - 0.55 * t);
  }
  corner(b: Point) {
    const d = max(abs(b.x), abs(b.y));
    if (d < 300 - this.c.gap || this.margin(b.x, b.y) > 0.001) return -1;
    return abs(b.x) > abs(b.y) ? (b.x > 0 ? 0 : 2) : b.y > 0 ? 1 : 3;
  }
  get portal() {
    return this.kind === "focus_gates";
  }
  get shower() {
    return true;
  }
  get inner() {
    return joint - this.c.gap * 0.75;
  }
  get limit() {
    return min(this.c.count, 64);
  }
  get startCount() {
    return max(1, min(this.c.count - 1, 6));
  }
  get height() {
    return this.c.stroke * 0.7;
  }
  // Positive for points inside the shell.
  margin(x: number, y: number) {
    if (this.diamond) return this.edge(abs(y) / 300) - abs(x);
    if (!this.portal) return 177 - hypot(x, max(0, abs(y) - this.height));
    return (
      minor *
      (1 - min(hypot(x / major, y / minor), hypot(x / minor, y / major)))
    );
  }
  constructor(w: World) {
    super(w);
    this.active = this.startCount;
    // Reserve enough hexagonal slots even for the shortest stadium.
    const area = this.diamond
      ? 119000
      : this.portal
        ? 190000
        : PI * 177 ** 2 + 4 * 177 * this.height;
    const radius = min(
      this.c.radius,
      Math.sqrt(min(46000, area * 0.24) / this.c.count),
    );
    const slots = [];
    for (let j = 0, y = -340; y < 340; j++, y += radius * Math.sqrt(3)) {
      for (let x = -300 + (j % 2) * radius; x < 300; x += 2 * radius) {
        const margin = this.margin(x, y);
        if (margin >= radius)
          slots.push({ x, y, rank: margin + w.rng() * radius * 2 });
      }
    }
    this.slots = slots.sort((a, b) => a.rank - b.rank);
    for (const b of this.balls) {
      b.size = radius;
      b.hidden = b.id >= this.active;
      if (b.hidden) continue;
      const a = (T * b.id) / this.active;
      b.x = this.portal ? 100 * cos(a) : (b.id - 2.5) * 30;
      b.y = this.portal ? 100 * sin(a) : b.x * 0.19;
      this.aim(b, Math.round(a / (PI / 2)));
      this.flights[b.id].span *= 0.27 + w.rng() * 0.76;
    }
  }
  aim(b: Marble, sector: number) {
    const rng = this.w.rng;
    const stages =
      Math.log2(this.limit / this.startCount) +
      (this.c.count - this.limit) / this.limit;
    const span =
      (this.c.duration * 0.8 * (0.72 + 0.56 * rng())) /
      (max(1, stages) * (0.85 + this.c.speed * 0.1));
    const from = { x: b.x, y: b.y };
    let via: Point, to: Point;
    if (this.diamond) {
      const y = this.c.gap * (rng() - 0.5) * 0.75;
      to =
        sector % 2 === 0
          ? rotate(sector, this.edge(abs(y) / 300), y)
          : {
              x: Math.sign(y) * this.edge(1 - abs(y) / 300),
              y: (sector === 1 ? 1 : -1) * (300 - abs(y)),
            };
      via = { x: 70 * (rng() - 0.5), y: 70 * (rng() - 0.5) };
    } else if (this.portal) {
      const angle = (rng() - 0.5) * 1.36;
      via = rotate(
        sector,
        major * cos(angle) * 0.95,
        minor * sin(angle) * 0.95,
      );
      const x = this.inner + (joint - this.inner) * (0.15 + 0.65 * rng());
      // The final leg passes the diagonal by a few pixels. Actual swept
      // intersection decides whether the body splits.
      to = rotate(sector, x - 3, x + 3);
    } else {
      const a = Math.atan2(b.y, b.x) + PI + (rng() - 0.5) * 2.5;
      const dx = cos(a),
        dy = sin(a);
      const side = 177 / max(0.0001, abs(dx)),
        h = this.height;
      const r =
        abs(side * dy) <= h
          ? side
          : h * abs(dy) + Math.sqrt(max(0, 177 ** 2 - (h * dx) ** 2));
      to = { x: r * dx, y: r * dy };
      via = { x: (to.x + b.x) / 2, y: (to.y + b.y) / 2 };
    }
    this.flights[b.id] = { from, via, to, time: 0, span, sector };
  }
  split(b: Marble, tint: number) {
    const next = this.diamond
      ? (tint + 1 + Math.floor(this.w.rng() * 3)) % 4
      : ((this.portal ? tint : this.flights[b.id].sector) + 1) % 4;
    this.w.emit("split", b);
    this.aim(b, next);
    const child = this.balls[this.active++];
    child.hidden = false;
    child.tint = tint;
    child.trail = [];
    const slot = this.slots[child.id - this.limit];
    child.x = slot?.x ?? b.x;
    child.y = slot?.y ?? b.y;
    if (!slot) this.aim(child, next);
  }
  step() {
    if (this.released !== undefined) return this.scatter();
    const n = min(this.active, this.limit);
    for (let i = 0; i < n && this.active < this.c.count; i++) {
      const b = this.balls[i],
        s = this.flights[i];
      const f = min(1, (s.time += dt) / s.span);
      const [a, z, u] =
        f < 0.5 ? [s.from, s.via, f * 2] : [s.via, s.to, f * 2 - 1];
      const prev = { x: b.x, y: b.y };
      b.x = a.x + (z.x - a.x) * u;
      b.y = a.y + (z.y - a.y) * u;
      if (this.diamond) {
        const hit = this.corner(b);
        if (f === 1 && hit >= 0) {
          this.flashes[hit] = this.t;
          this.split(b, hit);
        }
      } else if (this.portal) {
        const hit = crossed(prev, b, this.inner);
        if (hit >= 0) {
          this.flashes[hit] = this.t;
          this.split(b, hit);
        } else if (f === 1) this.aim(b, s.sector);
      } else if (this.margin(b.x, b.y) < 0.001)
        this.split(b, abs(b.y) > this.height ? 1 : 2);
    }
    this.label = this.active + " / " + this.c.count + " MARBLES";
    if (this.active === this.c.count) this.release();
  }
  paint(g: Pen, p: string[]) {
    if (this.released !== undefined) return;
    const hot = this.active >= this.c.count * 0.8;
    if (this.diamond) {
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          for (let j = 0; j < 60; j++) {
            const x = this.edge(j / 60);
            const index =
              x > 300 - this.c.gap
                ? sx > 0
                  ? 0
                  : 2
                : 5 * j > 300 - this.c.gap
                  ? sy > 0
                    ? 1
                    : 3
                  : -1;
            line(
              g,
              sx * x,
              sy * 5 * j,
              sx * this.edge((j + 1) / 60),
              sy * 5 * (j + 1),
              index === -1 ? "#e3f8ff" : p[index % p.length],
              index === -1 ? 3 : 7,
            );
          }
      for (const [i, t] of this.flashes.entries()) {
        const tip = rotate(i, 300, 0);
        disk(g, tip.x, tip.y, 11, p[i % p.length]);
        ring(g, tip.x, tip.y, 12, "white");
        if (this.t - t < 0.24)
          ring(g, tip.x, tip.y, 14 + 120 * (this.t - t), p[i % p.length]);
      }
      return;
    }
    if (!this.portal) {
      const h = this.height;
      for (const sign of [-1, 1]) {
        line(g, sign * 177, -h, sign * 177, h, p[0], 5);
        ring(
          g,
          0,
          sign * h,
          177,
          hot ? "#ff5869" : "#ffc346",
          4,
          sign > 0 ? 0 : PI,
          sign > 0 ? PI : T,
        );
      }
      return;
    }
    const end = Math.acos(joint / major);
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(0, 0, major, minor, (i * PI) / 2, -end, end);
      g.strokeStyle = hot ? "#ff5869" : "#ccf6ff";
      g.lineWidth = 4;
      g.stroke();
      const a = rotate(i, joint, joint),
        b = rotate(i, this.inner, this.inner),
        focus = rotate(i, Math.sqrt(major ** 2 - minor ** 2), 0);
      const color = p[i % p.length];
      line(g, a.x, a.y, b.x, b.y, color + "44", 15);
      line(g, a.x, a.y, b.x, b.y, color, 5);
      disk(g, a.x, a.y, 6, "white");
      ring(g, focus.x, focus.y, 13, color);
      const age = this.t - this.flashes[i];
      if (age < 0.18) ring(g, a.x, a.y, 10 + age * 130, color, 2);
    }
  }
}
