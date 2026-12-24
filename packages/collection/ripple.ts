import type { World, Point } from "../core";
import { Cascade } from "./orbits";
import {
  type Marble,
  type Pen,
  PI,
  dt,
  min,
  max,
  abs,
  sin,
  cos,
  hypot,
  disk,
  ring,
  line,
} from "./system";
type Crossing = {
  lane: number;
  side: number;
  turn: number;
  from: Point;
  span: number;
  time: number;
};
// Each flight sweeps half of an oval and continues through the gate at
// the other end. The outer and innermost lanes send traffic back inward.
export class RippleGates extends Cascade {
  routes: Crossing[] = [];
  slots: (Point & { lane: number })[][] = [];
  flashes: number[] = [];
  get shower() {
    return true;
  }
  get tracks() {
    return this.c.oval_layers;
  }
  get flying() {
    return min(48, this.c.count);
  }
  get initial() {
    return min(6, max(1, this.c.count - 1));
  }
  axis(i: number) {
    return {
      x: (302 * (i + 1)) / (this.tracks + 1),
      y: 175 + (175 * i) / this.tracks,
    };
  }
  lane(x: number, y: number) {
    for (let i = 0; i <= this.tracks; i++) {
      const a = this.axis(i);
      if (hypot(x / a.x, y / a.y) < 1) return i;
    }
    return -1;
  }
  constructor(w: World) {
    super(w);
    this.active = this.initial;
    const r = min(this.c.radius, Math.sqrt(75000 / this.c.count));
    this.slots = Array.from({ length: this.tracks + 1 }, () => []);
    for (let j = 0, y = -350 + r; y < 350; y += r * Math.sqrt(3), j++) {
      for (let x = -302 + r + (j % 2) * r; x < 302; x += r * 2) {
        const lane = this.lane(x, y);
        if (lane >= 0 && hypot(x / 302, y / 350) < 0.98)
          this.slots[lane].push({ x, y, lane });
      }
    }
    for (const bank of this.slots) {
      for (let i = bank.length - 1; i > 0; i--) {
        const j = Math.floor(w.rng() * (i + 1));
        [bank[i], bank[j]] = [bank[j], bank[i]];
      }
    }
    for (const b of this.balls) {
      b.hidden = b.id >= this.active;
      b.size = r;
      if (b.hidden) continue;
      b.x = (w.rng() - 0.5) * this.axis(0).x;
      b.y = (w.rng() - 0.5) * 164;
      this.aim(b, 0, b.id % 2 ? 1 : -1, true);
    }
  }
  aim(b: Marble, lane: number, side: number, first = false) {
    const rng = this.w.rng;
    const generations =
      Math.log2(this.flying / this.initial) +
      (this.c.count - this.flying) / this.flying;
    const span =
      (this.c.duration * 0.79 * (0.72 + 0.56 * rng())) /
      (max(1, generations) * (0.85 + this.c.speed * 0.1));
    b.tint = lane;
    this.routes[b.id] = {
      lane,
      side,
      turn: rng() > 0.5 ? 1 : -1,
      from: { x: b.x, y: b.y },
      span: first ? span * (0.3 + 0.6 * rng()) : span,
      time: 0,
    };
  }
  cross(b: Marble, i: number) {
    const route = this.routes[b.id];
    if (this.active >= this.c.count) return;
    if (
      i < 0 ||
      i >= this.tracks ||
      !(route.lane === i || route.lane === i + 1) ||
      abs(b.y) > this.c.gap * 0.5 ||
      abs(abs(b.x) - this.axis(i).x) > 0.01
    )
      return;
    const lane = route.lane === i ? i + 1 : i;
    const side = b.x > 0 ? 1 : -1;
    this.flashes[2 * i + (side > 0 ? 1 : 0)] = this.t;
    this.w.emit("split", b);
    this.aim(b, lane, -side);
    const child = this.balls[this.active++];
    child.hidden = false;
    child.trail = [];
    if (child.id < this.flying) {
      child.x = b.x;
      child.y = b.y;
      this.aim(child, lane, -side);
      this.routes[child.id].turn = -this.routes[b.id].turn;
    } else {
      const slot =
        this.slots[lane].pop() ??
        this.slots.findLast((bank) => bank.length)?.pop();
      if (!slot) throw Error("No free oval slot");
      child.x = slot.x;
      child.y = slot.y;
      child.tint = slot.lane;
    }
  }
  step() {
    if (this.released !== undefined) return this.scatter();
    const n = min(this.active, this.flying);
    for (let i = 0; i < n && this.active < this.c.count; i++) {
      const b = this.balls[i],
        s = this.routes[i];
      const f = min(1, (s.time += dt) / s.span);
      const k =
        s.lane === 0
          ? 0
          : s.lane === this.tracks
            ? this.tracks - 1
            : s.lane - (s.turn === 1 ? 0 : 1);
      const target = this.axis(k);
      const height =
        s.lane === 0
          ? 136
          : (this.axis(s.lane - 1).y + this.axis(s.lane).y) / 2;
      const u = 0.5 - 0.5 * cos(PI * f);
      b.x = s.from.x + (s.side * target.x - s.from.x) * u;
      b.y = s.from.y * (1 - u) + s.turn * height * sin(PI * f);
      if (f === 1) this.cross(b, k);
    }
    this.label = this.active + " / " + this.c.count + " MARBLES";
    if (this.active === this.c.count) this.release();
  }
  paint(g: Pen, p: string[]) {
    if (this.released !== undefined) return;
    for (let i = 0; i <= this.tracks; i++) {
      const a = this.axis(i),
        tint = p[i % p.length];
      const gap = i === this.tracks ? 0 : Math.asin((0.5 * this.c.gap) / a.y);
      for (const t of [0, PI]) {
        g.beginPath();
        g.ellipse(0, 0, a.x, a.y, 0, t + gap, t + PI - gap);
        g.strokeStyle = i === this.tracks ? "#edfaff" : tint;
        g.lineWidth = 3;
        g.stroke();
      }
      if (!gap) continue;
      for (const sign of [-1, 1]) {
        const x = sign * a.x * cos(gap),
          y = 0.5 * this.c.gap;
        for (let v = -y; v < y; v += 11) line(g, x, v, x, v + 4, tint, 2);
        disk(g, x, y, 5, tint);
        disk(g, x, -y, 5, tint);
        const age = this.t - (this.flashes[2 * i + (sign > 0 ? 1 : 0)] ?? -1);
        if (age < 0.2) ring(g, x, 0, 14 + age * 84, tint, 3);
      }
    }
  }
}
