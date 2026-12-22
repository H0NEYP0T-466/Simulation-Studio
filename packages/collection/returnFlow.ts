import type { World } from "../core";
import {
  System,
  type Pen,
  type Marble,
  T,
  dt,
  cos,
  sin,
  min,
  max,
  floor,
  line,
  disk,
  ring,
} from "./system";

const track = [
  [0, -345],
  [54, -298],
  [229, -123],
  [256, -83],
  [82, 93],
  [79, 136],
  [225, 284],
  [249, 309],
  [51, 393],
  [0, 393],
];

export class ReturnFlow extends System {
  cone = this.kind === "cone_fountain";
  initial = min(this.c.count, this.cone ? 12 : 6);
  active = this.initial;
  trips = 0;
  bins = [0, 0];
  eruption?: number;
  fullAt?: number;
  // Lanes 0, 1 and 2 are intake, return and reservoir respectively.
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.hidden = b.id >= this.active;
      b.lane = 0;
      b.ready = w.rng() * 0.93;
      b.tint = b.id;
      if (this.cone) b.vx = (b.id % 2 ? 1 : -1) * 134;
      this.lift(b, b.ready);
    }
  }
  get transit() {
    const gear = Math.sqrt((this.cone ? 3.7 : 1.65) / this.c.speed);
    return (
      (this.c.duration * 0.7 * gear) /
      max(
        1,
        this.cone
          ? Math.ceil(this.c.count / this.initial)
          : Math.ceil(Math.log2(this.c.count / this.initial)) + 1,
      )
    );
  }
  lift(b: Marble, q: number) {
    if (this.cone) {
      b.x = b.vx * (0.13 + 0.87 * q);
      b.y = 99 - 205 * q;
    } else {
      b.x = 30 * sin(this.a * 5 + b.id) * (1 - q ** 10);
      b.y = 393 - 738 * q;
    }
  }
  release(b: Marble, side: number) {
    b.lane = 1;
    b.ready = 0;
    b.vx = side;
    b.vy = this.w.rng();
    b.hidden = false;
    this.descend(b, 0);
  }
  descend(b: Marble, q: number) {
    if (this.cone) {
      // Ballistic flight over the lip with one rebound at the outer wall.
      const x = 134 + q * (178 + 104 * b.vy);
      b.x = b.vx * (x > 274 ? 548 - x : x);
      b.y =
        -106 +
        q * 492 -
        (1040 + 0.5 * this.c.gravity + 260 * b.vy) * q * (1 - q);
    } else {
      const f = q * (track.length - 1),
        i = min(track.length - 2, floor(f));
      const [x, y] = track[i],
        [u, v] = track[i + 1];
      b.x = b.vx * (x + (u - x) * (f - i) + 18 * (b.vy - 0.5));
      b.y = y + (v - y) * (f - i);
    }
  }
  store(b: Marble) {
    const side = b.vx > 0 ? 1 : 0;
    const n = this.bins[side]++;
    b.lane = 2;
    b.vx = side ? 1 : -1;
    const width = this.cone ? 6 : 5;
    let row = 0,
      col = n;
    while (col >= min(width, row + 1)) {
      col -= min(width, row + 1);
      row++;
    }
    b.vy = 382 - min(row, 18) * 37;
    b.level = (this.cone ? 265 : 244) - col * 35;
  }
  step() {
    if (this.eruption !== undefined) {
      this.burst();
      return;
    }
    const total = this.active;
    const delta = dt / this.transit;
    for (let i = 0; i < total; i++) {
      const b = this.balls[i];
      if (b.lane === 2) {
        const f = min(1, delta * 18);
        b.x += f * (b.vx * b.level! - b.x);
        b.y += f * (b.vy - b.y);
        b.size = min(18, (b.size ?? this.c.radius) + delta * 32);
        continue;
      }
      const q = (b.ready = min(
        1,
        b.ready! + delta / (b.lane === 0 ? 0.41 : 0.59),
      ));
      if (b.lane === 0) {
        if (this.cone) b.vx = (b.id % 2 ? 1 : -1) * 134;
        this.lift(b, q);
        if (q < 1) continue;
        this.trips++;
        const side = this.cone
          ? Math.sign(b.vx)
          : this.active === this.c.count
            ? this.trips % 2
              ? 1
              : -1
            : sin(this.a * this.c.arms) > 0
              ? 1
              : -1;
        this.release(b, side);
        if (this.active < this.c.count) {
          const child = this.balls[this.active++];
          child.trail = [];
          this.release(child, this.cone ? side : -side);
          this.w.emit("split", b);
        }
      } else {
        this.descend(b, q);
        if (q < 1) continue;
        if (this.active === this.c.count || (this.cone && i >= this.initial))
          this.store(b);
        else {
          b.lane = 0;
          b.ready = 0;
          b.trail = [];
        }
      }
    }
    const packed = this.bins[0] + this.bins[1];
    this.label =
      this.active +
      " MARBLES  •  " +
      this.w.score +
      (this.cone ? " CONE SPLITS" : " SPLITS");
    if (packed === this.c.count) this.fullAt ??= this.t;
    if (
      this.fullAt !== undefined &&
      this.t - this.fullAt >= 0.06 * this.c.duration
    ) {
      this.eruption = this.t;
      this.w.emit("burst", this.balls[0]);
      for (const b of this.balls) {
        if (this.cone) {
          b.vx = -b.x * 1.94 + 300 * (this.w.rng() - 0.5);
          b.vy = -1350 - 280 * this.w.rng();
        } else this.launch(b, 480 + 520 * this.w.rng());
      }
    }
  }
  burst() {
    const delta = dt / max(dt, this.c.duration - this.eruption!);
    const q =
      (this.t - this.eruption!) / max(dt, this.c.duration - this.eruption!);
    for (const b of this.balls) {
      if (b.hidden) continue;
      if (this.cone) {
        b.vy += delta * 3650;
        b.x += delta * b.vx;
        b.y += delta * b.vy;
        this.box(b, 284, 398);
      } else {
        b.x += delta * b.vx;
        b.y += delta * b.vy;
        if (Math.hypot(b.x, b.y) > 550) {
          const scale = 550 / Math.hypot(b.x, b.y);
          b.x *= scale;
          b.y *= scale;
          b.hidden = true;
          b.trail = [];
        }
      }
    }
    if (q > 0.5)
      this.w.finish(this.cone ? "FUNNEL ERUPTION" : "CABINET RUPTURE");
  }
  paint(g: Pen, p: string[]) {
    if (!this.cone && this.eruption !== undefined) return;
    for (const s of [-1, 1]) {
      const x = s * (this.cone ? 284 : 272);
      line(g, x, -400, x, 400, p[0], 8);
      line(g, x, 400, 0, 400, p[0], 6);
      if (this.cone) {
        line(g, 134 * s, -106, 20 * s, 100, "#c7efff", 7);
        line(g, x, 400, 65 * s, 163, "#92aec4", 8);
        line(g, 65 * s, 163, 0, 163, "#92aec4", 8);
        ring(g, 134 * s, -106, 11, p[1], 4);
      } else {
        line(g, x, -400, 0, -400, p[0], 6);
        line(g, s * 50, -300, s * 50, 390, p[1], 6);
        for (const i of [1, 3, 5, 7]) {
          const [a, b] = track[i],
            [u, v] = track[i + 1];
          line(g, s * a, b + 16, s * u, v + 16, p[0], 6);
        }
      }
    }
    if (!this.cone) {
      line(g, 0, -300, 0, 390, "#ad9277", 16);
      for (let i = 0; i < 24; i++) {
        const y = 388 - 29 * ((i + this.a * 5) % 24);
        line(g, -46, y - 9, 46, y + 9, "#cfdeec", 4);
      }
    }
    const y = this.cone ? 99 : -345;
    for (let i = 0; i < this.c.arms; i++) {
      const a = this.a + (T * i) / this.c.arms;
      line(g, 0, y, 54 * cos(a), y + 54 * sin(a), p[1], 7);
    }
    disk(g, 0, y, 14, "white");
  }
}
